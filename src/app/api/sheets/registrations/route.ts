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
        errorDetail: pulled.errorDetail,
        error: pulled.errorDetail
          ? `Google Sheets denied access (${pulled.errorDetail}). Please click "Connect Google Sheets" with a Google account that has access to the WWME DOP Forms Responses spreadsheet.`
          : 'Google Sheets denied access. Please click "Connect Google Sheets" with a Google account that has access to the WWME DOP Forms Responses spreadsheet.',
      },
      { status: pulled.httpStatus === 401 ? 401 : 403 }
    );
  }

  return NextResponse.json({
    ok: true,
    configured: pulled.configured,
    spreadsheetId: pulled.spreadsheetId,
    firstTabTitle: pulled.firstTabTitle,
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
 * Appends/updates Weekend Registration row(s) into:
 * 1) 2026-2028 WWME DOP Weekend Registration Form (Responses) Google Sheet (22-column A:V)
 * 2) Couple_Registrations or Clergy_Registrations + SHA-256 Audit_Logs in WWME DOP Master Directory
 * Both spreadsheets are updated independently so an access issue on one never blocks the other.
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
    const limit = checkRateLimit('sheet-registration', ip, 12, 15 * 60_000);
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
        return NextResponse.json(
          { ok: false, error: 'Authentication required for batch push. Please sign in and reconnect Google Sheets.' },
          { status: 401 }
        );
      }
      if (!canCallSheets) {
        return NextResponse.json(
          {
            ok: false,
            synced: false,
            needsReconnect: true,
            spreadsheetId,
            mode: 'not_connected',
            error: 'Google Sheets is not connected yet. Please click "Connect Google Sheets" first.',
          },
          { status: 401 }
        );
      }

      // 1. Write to 2026-2028 WWME DOP Weekend Registration Form (Responses) FIRST & independently
      const formsItems = body.items
        .slice(0, 100)
        .filter(
          (item) =>
            Array.isArray(item.formsRowValues) &&
            item.formsRowValues.length > 0 &&
            Boolean(item.husbandName)
        )
        .map((item) => ({
          husbandName: item.husbandName as string,
          wifeName: item.wifeName,
          scheduleYearMonth: item.scheduleYearMonth,
          formsRowValues: item.formsRowValues as string[],
        }));

      let formsResult: Awaited<ReturnType<typeof appendPortalRegistrationsToFormsSheet>> = {
        appendedCount: 0,
        skippedDuplicates: 0,
        accessDenied: false,
        spreadsheetId: '',
      };
      if (formsItems.length > 0) {
        try {
          formsResult = await appendPortalRegistrationsToFormsSheet(formsItems, bearerToken);
        } catch (err) {
          console.error('[POST /api/sheets/registrations] Forms Sheet batch error:', err);
          formsResult = {
            appendedCount: 0,
            skippedDuplicates: 0,
            accessDenied: true,
            errorDetail: err instanceof Error ? err.message : 'Unexpected Forms Sheet error',
            spreadsheetId: '',
          };
        }
      }

      // 2. Write to WWME DOP Master Directory independently (never blocks Forms Sheet above)
      let masterSynced = false;
      let syncedCount = 0;
      const actorEmail = session?.email || firebaseCaller?.email || 'pillar_coordinator';
      try {
        const tabsCheck = await ensureRequiredSheetTabs(bearerToken);
        masterSynced = tabsCheck.synced;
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
      } catch (err) {
        console.error('[POST /api/sheets/registrations] Master Directory batch error:', err);
        masterSynced = false;
      }

      if (!masterSynced && formsResult.accessDenied) {
        return NextResponse.json(
          {
            ok: false,
            needsReconnect: true,
            masterAccessDenied: true,
            formsAccessDenied: true,
            formsErrorDetail: formsResult.errorDetail,
            error: formsResult.errorDetail
              ? `Could not write to Google Sheets (${formsResult.errorDetail}). Please reconnect Google Sheets with a Google account that has Editor access.`
              : 'Could not write to Google Sheets. Please reconnect Google Sheets with a Google account that has Editor access.',
          },
          { status: formsResult.httpStatus === 401 ? 401 : 403 }
        );
      }

      return NextResponse.json({
        ok: true,
        synced: syncedCount > 0 || formsResult.appendedCount > 0 || formsResult.skippedDuplicates > 0,
        syncedCount,
        masterAccessDenied: !masterSynced,
        formsSyncedCount: formsResult.appendedCount,
        formsSkippedCount: formsResult.skippedDuplicates,
        formsAccessDenied: formsResult.accessDenied,
        formsErrorDetail: formsResult.errorDetail,
        formsUpdatedRange: formsResult.updatedRange,
        formsSpreadsheetId: formsResult.spreadsheetId,
        needsReconnect: formsResult.httpStatus === 401,
        totalRequested: body.items.length,
        spreadsheetId,
      });
    }

    // Single registration push mode (confirmed push from /apply)
    if (!body.applicantType || !body.registrationId || !Array.isArray(body.rowValues)) {
      return NextResponse.json({ ok: false, error: 'Invalid registration payload.' }, { status: 400 });
    }

    if (!canCallSheets) {
      return NextResponse.json(
        {
          ok: false,
          synced: false,
          needsReconnect: true,
          spreadsheetId,
          mode: 'not_connected',
          error:
            'Google Sheets is not connected yet. Click "Connect Google Sheets" with a Google account that has Editor access to push this registration.',
        },
        { status: 401 }
      );
    }

    // 1. Append directly to 2026-2028 WWME DOP Weekend Registration Form (Responses) FIRST
    let formsResult: Awaited<ReturnType<typeof appendPortalRegistrationsToFormsSheet>> = {
      appendedCount: 0,
      skippedDuplicates: 0,
      accessDenied: false,
      spreadsheetId: '',
    };
    if (Array.isArray(body.formsRowValues) && body.formsRowValues.length > 0 && body.husbandName) {
      try {
        formsResult = await appendPortalRegistrationsToFormsSheet(
          [
            {
              husbandName: body.husbandName,
              wifeName: body.wifeName,
              scheduleYearMonth: body.scheduleYearMonth,
              formsRowValues: body.formsRowValues,
            },
          ],
          bearerToken
        );
      } catch (err) {
        console.error('[POST /api/sheets/registrations] Forms Sheet single error:', err);
        formsResult = {
          appendedCount: 0,
          skippedDuplicates: 0,
          accessDenied: true,
          errorDetail: err instanceof Error ? err.message : 'Unexpected Forms Sheet error',
          spreadsheetId: '',
        };
      }
    }

    // 2. Append to WWME DOP Master Directory independently
    const tabName =
      body.applicantType === 'couple' ? 'Couple_Registrations' : 'Clergy_Registrations';
    let masterSynced = false;
    let appended = false;
    let auditRecord = null;
    try {
      const tabsCheck = await ensureRequiredSheetTabs(bearerToken);
      masterSynced = tabsCheck.synced;
      appended = tabsCheck.synced
        ? body.applicantType === 'couple'
          ? await appendCoupleRegistrationToSheet(body.rowValues, bearerToken)
          : await appendClergyRegistrationToSheet(body.rowValues, bearerToken)
        : false;

      if (appended) {
        auditRecord = await appendAuditLogToSheet(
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
        );
      }
    } catch (err) {
      console.error('[POST /api/sheets/registrations] Master Directory single error:', err);
      masterSynced = false;
    }

    if (!masterSynced && formsResult.accessDenied) {
      return NextResponse.json(
        {
          ok: false,
          needsReconnect: true,
          masterAccessDenied: true,
          formsAccessDenied: true,
          formsErrorDetail: formsResult.errorDetail,
          error: formsResult.errorDetail
            ? `Could not write to Google Sheets (${formsResult.errorDetail}). Please reconnect Google Sheets with a Google account that has Editor access.`
            : 'Could not write to Google Sheets. Please reconnect Google Sheets with a Google account that has Editor access.',
        },
        { status: formsResult.httpStatus === 401 ? 401 : 403 }
      );
    }

    return NextResponse.json({
      ok: true,
      synced:
        Boolean(appended) || formsResult.appendedCount > 0 || formsResult.skippedDuplicates > 0,
      tabName,
      spreadsheetId,
      masterAccessDenied: !masterSynced,
      formsSyncedCount: formsResult.appendedCount,
      formsSkippedCount: formsResult.skippedDuplicates,
      formsAccessDenied: formsResult.accessDenied,
      formsErrorDetail: formsResult.errorDetail,
      formsUpdatedRange: formsResult.updatedRange,
      formsSpreadsheetId: formsResult.spreadsheetId,
      needsReconnect: formsResult.httpStatus === 401,
      auditRecord,
    });
  } catch (err) {
    console.error('[POST /api/sheets/registrations] Unhandled error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to sync registration to Google Sheets.' },
      { status: 500 }
    );
  }
}
