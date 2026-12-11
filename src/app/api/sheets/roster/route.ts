import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  deleteCommunityProfileFromSheet,
  getSheetsConfig,
  readCommunityProfilesFromSheet,
  redactRosterProfileForExport,
  upsertCommunityProfileInSheet,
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
 *   in the connected Master Directory Google Sheet (two-way sync, RA 10173 minimized).
 * - default: reports live Google Sheets sync configuration status and optionally provides
 *   an RA 10173 minimized roster export (excluding homeAddress and phones by default).
 */
export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }
  const { isConfigured, spreadsheetId } = getSheetsConfig();
  const url = new URL(request.url);
  const source = url.searchParams.get('source');

  if (source === 'sheet') {
    if (!ROSTER_SYNC_ROLES.has(session.role)) {
      return NextResponse.json(
        { ok: false, error: 'Only ZET, Secretariat, or Pillar 3 Community can pull from the Master Sheet.' },
        { status: 403 }
      );
    }
    const pulled = await readCommunityProfilesFromSheet();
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
    requestOptedInPhones && OPERATIONAL_PHONE_EXPORT_ROLES.has(session.role);

  let records: Array<Record<string, unknown>> | undefined;
  if (includeRecords && ROSTER_SYNC_ROLES.has(session.role)) {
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
    configured: isConfigured,
    spreadsheetId: ROSTER_SYNC_ROLES.has(session.role) ? spreadsheetId : undefined,
    privacyPolicy: 'RA10173_MINIMIZED',
    excludedColumnsByDefault: ['homeAddress', 'husbandPhone', 'wifePhone', 'clergyPhone'],
    ...(records ? { records } : {}),
  });
}

/**
 * POST /api/sheets/roster
 * Syncs Community Roster CREATE, UPDATE, and DELETE operations directly to
 * `Couples Directory` or `Priests & Religious` and logs to `Audit_Logs`.
 * Strips `homeAddress` and phone columns by default unless explicitly opted-in
 * for authorized ZET / Weekend Admin operational exports.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action?: AuditAction;
      record_id?: string;
      entityType?: 'couple' | 'clergy_religious';
      changed_by?: string;
      includeOptedInPhones?: boolean;
      profile?: Record<string, unknown>;
      old_data?: Record<string, unknown> | null;
      new_data?: Record<string, unknown> | null;
    };

    const isSelfUpdate = body.action === 'UPDATE' && body.record_id === session.profileId;
    if (!ROSTER_SYNC_ROLES.has(session.role) && !isSelfUpdate) {
      return NextResponse.json(
        { ok: false, error: 'Only ZET or Continuity Pillar can sync other members to the Master Sheet.' },
        { status: 403 }
      );
    }

    const { isConfigured, spreadsheetId } = getSheetsConfig();
    if (!isConfigured) {
      return NextResponse.json({
        ok: true,
        synced: false,
        spreadsheetId,
        mode: 'local_pwa_chain',
      });
    }

    if (!body.action || !body.record_id) {
      return NextResponse.json({ ok: false, error: 'Missing action or record_id.' }, { status: 400 });
    }

    const allowOptedInPhones =
      body.includeOptedInPhones === true && OPERATIONAL_PHONE_EXPORT_ROLES.has(session.role);
    const entityType =
      body.entityType ?? (body.profile?.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple');
    const tabName = entityType === 'clergy_religious' ? 'Priests & Religious' : 'Couples Directory';

    if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.profile) {
      await upsertCommunityProfileInSheet(body.profile, {
        includeOptedInPhones: allowOptedInPhones,
        includeOptedInAddress: false,
      });
    } else if (body.action === 'DELETE') {
      await deleteCommunityProfileFromSheet(body.record_id, entityType);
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

    const auditRecord = await appendAuditLogToSheet({
      tab_name: tabName,
      record_id: body.record_id,
      parent_record_id: null,
      action: body.action,
      changed_by: session.email,
      old_data: sanitizedOldData,
      new_data: sanitizedNewData,
    });

    return NextResponse.json({
      ok: true,
      synced: Boolean(auditRecord),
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
