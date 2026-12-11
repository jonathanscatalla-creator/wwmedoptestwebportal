import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  deleteCommunityProfileFromSheet,
  ensureRequiredSheetTabs,
  extractBearerToken,
  getSheetsConfig,
  readCommunityProfilesFromSheet,
  redactRosterProfileForExport,
  upsertCommunityProfileInSheet,
  verifyFirebaseIdTokenFromRequest,
} from '@/lib/google-sheets-server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import {
  getFullProfilesForSession,
  isPortalStorageConfigured,
  readPortalState,
} from '@/lib/server/portal-state-store';
import { verifySameOrigin } from '@/lib/server/security-guards';
import type { AuditAction } from '@/lib/audit-chain';

const ROSTER_SYNC_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_community',
  'pillar_structure',
  'pillar_structure_secretariat',
]);
const OPERATIONAL_PHONE_EXPORT_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'weekend_admin',
]);

/**
 * GET /api/sheets/roster
 * - `?source=sheet`: pulls live rows from `Couples Directory` and `Priests & Religious`
 *   in the connected Master Directory Google Sheet using the user's OAuth Bearer token or Service Account.
 * - default: reports live Google Sheets sync configuration status.
 */
export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  const firebaseCaller = session ? null : await verifyFirebaseIdTokenFromRequest(request);
  if (!session && !firebaseCaller) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  const bearerToken = extractBearerToken(request);
  const { isConfigured, spreadsheetId } = getSheetsConfig();
  const url = new URL(request.url);
  const source = url.searchParams.get('source');

  if (source === 'sheet') {
    if (session && !ROSTER_SYNC_ROLES.has(session.role)) {
      return NextResponse.json(
        { ok: false, error: 'Only ZET, Secretariat, or Pillar 3 Community can pull from the Master Sheet.' },
        { status: 403 }
      );
    }
    const pulled = await readCommunityProfilesFromSheet(bearerToken);
    if (pulled.accessDenied) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          needsReconnect: true,
          error:
            'Google Sheets denied access. Please click "Connect Google Sheets" using a Google account that has access to the WWME DOP Master Directory Sheet.',
        },
        { status: 403 }
      );
    }
    return NextResponse.json({
      ok: true,
      configured: pulled.configured,
      source: 'sheet',
      spreadsheetId,
      privacyPolicy: 'RA10173_MINIMIZED',
      count: pulled.profiles.length,
      profiles: pulled.profiles,
    });
  }

  const includeRecords = url.searchParams.get('includeRecords') === 'true';
  const requestOptedInPhones = url.searchParams.get('includeOptedInPhones') === 'true';
  const allowOptedInPhones =
    requestOptedInPhones && Boolean(session && OPERATIONAL_PHONE_EXPORT_ROLES.has(session.role));

  let records: Array<Record<string, unknown>> | undefined;
  if (includeRecords && session && ROSTER_SYNC_ROLES.has(session.role)) {
    const state = isPortalStorageConfigured() ? (await readPortalState()).envelope?.state ?? null : null;
    records = getFullProfilesForSession(state, session).map((p) =>
      redactRosterProfileForExport(p as unknown as Record<string, unknown>, {
        includeOptedInPhones: allowOptedInPhones,
        includeOptedInAddress: false,
      })
    );
  }

  return NextResponse.json({
    ok: true,
    configured: isConfigured || Boolean(bearerToken),
    spreadsheetId: !session || ROSTER_SYNC_ROLES.has(session.role) ? spreadsheetId : undefined,
    privacyPolicy: 'RA10173_MINIMIZED',
    excludedColumnsByDefault: ['homeAddress', 'husbandPhone', 'wifePhone', 'clergyPhone'],
    ...(records ? { records } : {}),
  });
}

/**
 * POST /api/sheets/roster
 * Syncs Community Roster CREATE, UPDATE, DELETE, or confirmed BATCH_UPSERT operations directly to
 * `Couples Directory` or `Priests & Religious` and logs to `Audit_Logs`.
 * Strips `homeAddress` and phone columns by default under RA 10173 Data Minimization.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const session = getSessionFromRequest(request);
  const firebaseCaller = session ? null : await verifyFirebaseIdTokenFromRequest(request);
  if (!session && !firebaseCaller) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  const bearerToken = extractBearerToken(request);
  const actorEmail = session?.email || firebaseCaller?.email || 'portal_steward';

  try {
    const body = (await request.json()) as {
      action?: AuditAction | 'BATCH_UPSERT';
      record_id?: string;
      entityType?: 'couple' | 'clergy_religious';
      changed_by?: string;
      includeOptedInPhones?: boolean;
      profile?: Record<string, unknown>;
      profiles?: Array<Record<string, unknown>>;
      old_data?: Record<string, unknown> | null;
      new_data?: Record<string, unknown> | null;
    };

    const isSelfUpdate = Boolean(session && body.action === 'UPDATE' && body.record_id === session.profileId);
    if (session && !ROSTER_SYNC_ROLES.has(session.role) && !isSelfUpdate) {
      return NextResponse.json(
        { ok: false, error: 'Only ZET or Continuity Pillar can sync other members to the Master Sheet.' },
        { status: 403 }
      );
    }

    const { isConfigured, spreadsheetId } = getSheetsConfig();
    if (!isConfigured && !bearerToken) {
      return NextResponse.json({
        ok: true,
        synced: false,
        spreadsheetId,
        mode: 'local_pwa_chain',
      });
    }

    // Confirmed batch upsert from Roster page
    if (body.action === 'BATCH_UPSERT' && Array.isArray(body.profiles)) {
      const tabsCheck = await ensureRequiredSheetTabs(bearerToken);
      if (!tabsCheck.synced) {
        return NextResponse.json(
          {
            ok: false,
            needsReconnect: true,
            error:
              'Could not write to the WWME DOP Master Directory Sheet. Please reconnect Google Sheets with an account that has Editor access.',
          },
          { status: 403 }
        );
      }

      let syncedCount = 0;
      for (const rawProf of body.profiles.slice(0, 150)) {
        const ok = await upsertCommunityProfileInSheet(
          rawProf,
          { includeOptedInPhones: false, includeOptedInAddress: false },
          bearerToken
        );
        if (ok) syncedCount += 1;
      }

      if (syncedCount > 0) {
        await appendAuditLogToSheet(
          {
            tab_name: 'Couples Directory',
            record_id: `batch-roster-${Date.now()}`,
            parent_record_id: null,
            action: 'UPDATE',
            changed_by: actorEmail,
            old_data: null,
            new_data: { syncedCount, totalRequested: body.profiles.length },
          },
          bearerToken
        );
      }

      return NextResponse.json({
        ok: true,
        synced: syncedCount > 0,
        syncedCount,
        totalRequested: body.profiles.length,
        spreadsheetId,
      });
    }

    if (!body.action || !body.record_id) {
      return NextResponse.json({ ok: false, error: 'Missing action or record_id.' }, { status: 400 });
    }

    const allowOptedInPhones =
      body.includeOptedInPhones === true &&
      Boolean(session && OPERATIONAL_PHONE_EXPORT_ROLES.has(session.role));
    const entityType =
      body.entityType ?? (body.profile?.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple');
    const tabName = entityType === 'clergy_religious' ? 'Priests & Religious' : 'Couples Directory';

    let mutated = false;
    if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.profile) {
      mutated = await upsertCommunityProfileInSheet(
        body.profile,
        {
          includeOptedInPhones: allowOptedInPhones,
          includeOptedInAddress: false,
        },
        bearerToken
      );
    } else if (body.action === 'DELETE') {
      mutated = await deleteCommunityProfileFromSheet(body.record_id, entityType, bearerToken);
    }

    const sanitizedOldData = body.old_data
      ? redactRosterProfileForExport(body.old_data, {
          includeOptedInPhones: false,
          includeOptedInAddress: false,
        })
      : null;
    const sanitizedNewData = body.new_data
      ? redactRosterProfileForExport(body.new_data, {
          includeOptedInPhones: false,
          includeOptedInAddress: false,
        })
      : null;

    const auditRecord = mutated
      ? await appendAuditLogToSheet(
          {
            tab_name: tabName,
            record_id: body.record_id,
            parent_record_id: null,
            action: body.action as AuditAction,
            changed_by: actorEmail,
            old_data: sanitizedOldData,
            new_data: sanitizedNewData,
          },
          bearerToken
        )
      : null;

    return NextResponse.json({
      ok: true,
      synced: mutated,
      spreadsheetId,
      auditRecord,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to sync Community Roster operation to Google Sheets.' },
      { status: 500 }
    );
  }
}
