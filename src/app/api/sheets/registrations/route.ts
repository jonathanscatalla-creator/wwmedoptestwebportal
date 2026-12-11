import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  appendClergyRegistrationToSheet,
  appendCoupleRegistrationToSheet,
  appendPortalRegistrationsToFormsSheet,
  ensureRequiredSheetTabs,
  extractBearerToken,
  getSheetsConfig,
  readGoogleFormsRegistrationsFromSheet,
  verifyFirebaseIdTokenFromRequest,
} from '@/lib/google-sheets-server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';

const FORMS_SYNC_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'weekend_admin',
]);

/**
 * GET /api/sheets/registrations?source=google_forms
 * Pulls live Weekend registration rows from the 2026-2028 WWME DOP Weekend Registration Form
 * (Responses) Google Sheet using either the user's Google OAuth Bearer token or Service Account.
 */
export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  const firebaseCaller = session ? null : await verifyFirebaseIdTokenFromRequest(request);

  if (!session && !firebaseCaller) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }
  if (session && !FORMS_SYNC_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only Pillar 1 Weekend Coordinators and ZET can pull Google Forms registrations.' },
      { status: 403 }
    );
  }

  const bearerToken = extractBearerToken(request);
  const pulled = await readGoogleFormsRegistrationsFromSheet(bearerToken);
  if (pulled.accessDenied) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        needsReconnect: true,
        error:
          'Google Sheets denied access. Please click "Connect Google Sheets" with a Google account that has access to the WWME DOP Forms Responses spreadsheet.',
      },
      { status: 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    configured: pulled.configured,
    spreadsheetId: pulled.spreadsheetId,
    count: pulled.rows.length,
    rows: pulled.rows,
  });
}

interface RegistrationPushItem {
  applicantType: 'couple' | 'clergy_religious';
  registrationId: string;
  weekendId?: string;
  changedBy?: string;
  rowValues: string[];
  recordSummary?: Record<string, unknown>;
  husbandName?: string;
  wifeName?: string;
  scheduleYearMonth?: string | null;
  formsRowValues?: string[];
}

/**
 * POST /api/sheets/registrations
 * Appends/updates Weekend Registration row(s) in Couple_Registrations or Clergy_Registrations
 * in the WWME DOP Master Directory Google Sheet and writes a SHA-256 hash-chained Audit_Logs entry.
 * Supports single public/admin submission or confirmed batch push from Pillar 1 / ZET.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }

  const bearerToken = extractBearerToken(request);
  const session = getSessionFromRequest(request);
  const firebaseCaller = session ? null : await verifyFirebaseIdTokenFromRequest(request);

  if (!session && !firebaseCaller) {
    const ip = getClientIp(request);
    const limit = checkRateLimit('sheet-registration', ip, 6, 15 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { ok: false, error: 'Too many registration submissions. Please wait a few minutes.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }
  }

  try {
    const body = (await request.json()) as {
      applicantType?: 'couple' | 'clergy_religious';
      registrationId?: string;
      weekendId?: string;
      changedBy?: string;
      rowValues?: string[];
      husbandName?: string;
      wifeName?: string;
      scheduleYearMonth?: string | null;
      formsRowValues?: string[];
      recordSummary?: Record<string, unknown>;
      items?: RegistrationPushItem[];
    };

    const { isConfigured, spreadsheetId } = getSheetsConfig();
    const canCallSheets = isConfigured || Boolean(bearerToken);

    // Batch push mode (confirmed Pillar 1 / ZET sync from /weekend)
    if (Array.isArray(body.items)) {
      if (!session && !firebaseCaller) {
        return NextResponse.json({ ok: false, error: 'Authentication required for batch push.' }, { status: 401 });
      }
      if (!canCallSheets) {
        return NextResponse.json({
          ok: true,
          synced: false,
          spreadsheetId,
          mode: 'not_connected',
        });
      }

      const tabsCheck = await ensureRequiredSheetTabs(bearerToken);
      let syncedCount = 0;
      const actorEmail = session?.email || firebaseCaller?.email || 'pillar_coordinator';
      if (tabsCheck.synced) {
        for (const item of body.items.slice(0, 100)) {
          if (!item.registrationId || !Array.isArray(item.rowValues)) continue;
          const tabName =
            item.applicantType === 'couple' ? 'Couple_Registrations' : 'Clergy_Registrations';
          const ok =
            item.applicantType === 'couple'
              ? await appendCoupleRegistrationToSheet(item.rowValues, bearerToken)
              : await appendClergyRegistrationToSheet(item.rowValues, bearerToken);
          if (ok) {
            syncedCount += 1;
            await appendAuditLogToSheet(
              {
                tab_name: tabName,
                record_id: item.registrationId,
                parent_record_id: item.weekendId ?? null,
                action: 'CREATE',
                changed_by: item.changedBy || actorEmail,
                old_data: null,
                new_data: item.recordSummary ?? { registration_id: item.registrationId },
              },
              bearerToken
            );
          }
        }
      }

      const formsItems = body.items
        .slice(0, 100)
        .filter((item) => Array.isArray(item.formsRowValues) && item.formsRowValues.length > 0 && Boolean(item.husbandName))
        .map((item) => ({
          husbandName: item.husbandName as string,
          wifeName: item.wifeName,
          scheduleYearMonth: item.scheduleYearMonth,
          formsRowValues: item.formsRowValues as string[],
        }));

      const formsResult =
        formsItems.length > 0
          ? await appendPortalRegistrationsToFormsSheet(formsItems, bearerToken)
          : { appendedCount: 0, skippedDuplicates: 0, accessDenied: false, spreadsheetId: '' };

      if (!tabsCheck.synced && formsResult.accessDenied) {
        return NextResponse.json(
          {
            ok: false,
            needsReconnect: true,
            error:
              'Could not write to Google Sheets. Please reconnect Google Sheets with a Google account that has Editor access.',
          },
          { status: 403 }
        );
      }

      return NextResponse.json({
        ok: true,
        synced: syncedCount > 0 || formsResult.appendedCount > 0 || formsResult.skippedDuplicates > 0,
        syncedCount,
        formsSyncedCount: formsResult.appendedCount,
        formsSkippedCount: formsResult.skippedDuplicates,
        formsAccessDenied: formsResult.accessDenied,
        totalRequested: body.items.length,
        spreadsheetId,
      });
    }

    // Single registration push mode (triggered directly by /apply)
    if (!body.applicantType || !body.registrationId || !Array.isArray(body.rowValues)) {
      return NextResponse.json({ ok: false, error: 'Invalid registration payload.' }, { status: 400 });
    }

    if (!canCallSheets) {
      return NextResponse.json({
        ok: true,
        synced: false,
        spreadsheetId,
        mode: 'local_pwa_chain',
      });
    }

    const tabsCheck = await ensureRequiredSheetTabs(bearerToken);

    const tabName =
      body.applicantType === 'couple' ? 'Couple_Registrations' : 'Clergy_Registrations';
    const appended = tabsCheck.synced
      ? body.applicantType === 'couple'
        ? await appendCoupleRegistrationToSheet(body.rowValues, bearerToken)
        : await appendClergyRegistrationToSheet(body.rowValues, bearerToken)
      : false;

    const auditRecord = appended
      ? await appendAuditLogToSheet(
          {
            tab_name: tabName,
            record_id: body.registrationId,
            parent_record_id: body.weekendId ?? null,
            action: 'CREATE',
            changed_by: body.changedBy || session?.email || firebaseCaller?.email || 'public_applicant',
            old_data: null,
            new_data: body.recordSummary ?? { registration_id: body.registrationId },
          },
          bearerToken
        )
      : null;

    // Also append directly to the 2026-2028 WWME DOP Weekend Registration Form (Responses) Sheet
    const formsResult =
      Array.isArray(body.formsRowValues) && body.formsRowValues.length > 0 && body.husbandName
        ? await appendPortalRegistrationsToFormsSheet(
            [
              {
                husbandName: body.husbandName,
                wifeName: body.wifeName,
                scheduleYearMonth: body.scheduleYearMonth,
                formsRowValues: body.formsRowValues,
              },
            ],
            bearerToken
          )
        : { appendedCount: 0, skippedDuplicates: 0, accessDenied: false, spreadsheetId: '' };

    return NextResponse.json({
      ok: true,
      synced: Boolean(appended) || formsResult.appendedCount > 0,
      tabName,
      spreadsheetId,
      formsSyncedCount: formsResult.appendedCount,
      formsSkippedCount: formsResult.skippedDuplicates,
      formsAccessDenied: formsResult.accessDenied,
      auditRecord,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to sync registration to WWME DOP Master Directory.' },
      { status: 500 }
    );
  }
}
