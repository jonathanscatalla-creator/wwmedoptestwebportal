import { NextResponse } from 'next/server';
import {
  appendPortalRegistrationsToFormsSheet,
  extractBearerToken,
  getSheetsConfig,
  hasFirebaseIdTokenInRequest,
  readGoogleFormsRegistrationsFromSheet,
  resolveVerifiedCaller,
  verifyPublicWeekendApplicationInFirestore,
} from '@/lib/google-sheets-server';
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
  const caller = await resolveVerifiedCaller(request);

  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }
  if (!caller.role || !FORMS_SYNC_ROLES.has(caller.role)) {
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
 * 1) WWME DOP Master Directory (Form responses 1) Google Sheet (22-column A:V)
 * 2) Couple_Registrations or Clergy_Registrations + SHA-256 Audit_Logs in WWME DOP Master Directory
 * Both spreadsheets are updated independently so an access issue on one never blocks the other.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    console.error('[POST /api/sheets/registrations] failed status=403 reason=invalid_origin');
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }

  const bearerToken = extractBearerToken(request);
  const explicitFirebaseToken = hasFirebaseIdTokenInRequest(request);
  const caller = await resolveVerifiedCaller(request);
  const isAuthorizedCoordinator = Boolean(caller?.role && FORMS_SYNC_ROLES.has(caller.role));

  if (!isAuthorizedCoordinator) {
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
      registrationProof?: string;
      weekendId?: string;
      changedBy?: string;
      rowValues?: string[];
      email?: string;
      husbandName?: string;
      wifeName?: string;
      scheduleYearMonth?: string | null;
      formsRowValues?: string[];
      recordSummary?: Record<string, unknown>;
      items?: RegistrationPushItem[];
    };

    if (explicitFirebaseToken && !body.registrationProof) {
      if (!caller) {
        return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
      }
      if (!caller.role || !FORMS_SYNC_ROLES.has(caller.role)) {
        return NextResponse.json(
          { ok: false, error: 'Only Pillar 1 Weekend Coordinators and ZET can sync registrations.' },
          { status: 403 }
        );
      }
    }

    const { isConfigured, spreadsheetId } = getSheetsConfig();
    const canCallSheets = isConfigured || Boolean(bearerToken);

    // Batch push mode (confirmed Pillar 1 / ZET sync from /weekend)
    if (Array.isArray(body.items)) {
      if (!caller) {
        return NextResponse.json(
          { ok: false, error: 'Authentication required for batch push. Please sign in and reconnect Google Sheets.' },
          { status: 401 }
        );
      }
      if (!caller.role || !FORMS_SYNC_ROLES.has(caller.role)) {
        return NextResponse.json(
          { ok: false, error: 'Only Pillar 1 Weekend Coordinators and ZET can batch-sync registrations.' },
          { status: 403 }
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

      // 1. Write to WWME DOP Master Directory (Form responses 1) FIRST & independently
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

      if (formsResult.accessDenied) {
        return NextResponse.json(
          {
            ok: false,
            needsReconnect: true,
            masterAccessDenied: false,
            formsAccessDenied: true,
            formsErrorDetail: formsResult.errorDetail,
            error: formsResult.errorDetail
              ? `Could not write to Form responses 1 (${formsResult.errorDetail}). Please reconnect Google Sheets with a Google account that has Editor access.`
              : 'Could not write to Form responses 1. Please reconnect Google Sheets with a Google account that has Editor access.',
          },
          { status: formsResult.httpStatus === 401 ? 401 : 403 }
        );
      }

      return NextResponse.json({
        ok: true,
        synced: formsResult.appendedCount > 0 || formsResult.skippedDuplicates > 0,
        syncedCount: formsResult.appendedCount,
        masterAccessDenied: false,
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

    // Single registration push mode (auto-push or confirmed push from /apply)
    if (!body.applicantType || !body.registrationId || !Array.isArray(body.rowValues)) {
      return NextResponse.json({ ok: false, error: 'Invalid registration payload.' }, { status: 400 });
    }

    if (!isAuthorizedCoordinator) {
      const submittedEmail =
        typeof body.email === 'string' && body.email.trim()
          ? body.email.trim()
          : String(body.rowValues[16] || body.rowValues[26] || '').trim();
      const verification = await verifyPublicWeekendApplicationInFirestore({
        registrationId: body.registrationId,
        registrationProof: body.registrationProof,
        email: submittedEmail,
        husbandName: body.husbandName || String(body.rowValues[11] || '').trim(),
        request,
      });
      if (!verification.ok) {
        console.error(
          `[POST /api/sheets/registrations] failed status=${verification.httpStatus} reason=${verification.reasonCode || 'verification_failed'}`
        );
        return NextResponse.json(
          { ok: false, error: verification.error || 'Could not verify Weekend registration.' },
          { status: verification.httpStatus }
        );
      }
    }

    if (!canCallSheets) {
      console.error('[POST /api/sheets/registrations] failed status=401 reason=sheets_not_configured');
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

    // Append exclusively to WWME DOP Master Directory → "Form responses 1" (22-column A:V)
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
        const reason = err instanceof Error ? err.name : 'unexpected_error';
        console.error(`[POST /api/sheets/registrations] failed status=500 reason=sheets_append_exception:${reason}`);
        formsResult = {
          appendedCount: 0,
          skippedDuplicates: 0,
          accessDenied: true,
          errorDetail: err instanceof Error ? err.message : 'Unexpected Forms Sheet error',
          spreadsheetId: '',
        };
      }
    }

    if (formsResult.accessDenied) {
      const httpStatus = formsResult.httpStatus === 401 ? 401 : 403;
      console.error(
        `[POST /api/sheets/registrations] failed status=${httpStatus} reason=sheets_access_denied`
      );
      return NextResponse.json(
        {
          ok: false,
          needsReconnect: true,
          masterAccessDenied: false,
          formsAccessDenied: true,
          formsErrorDetail: formsResult.errorDetail,
          error: formsResult.errorDetail
            ? `Could not write to Form responses 1 (${formsResult.errorDetail}). Please reconnect Google Sheets with a Google account that has Editor access.`
            : 'Could not write to Form responses 1. Please reconnect Google Sheets with a Google account that has Editor access.',
        },
        { status: httpStatus }
      );
    }

    return NextResponse.json({
      ok: true,
      synced: formsResult.appendedCount > 0 || formsResult.skippedDuplicates > 0,
      tabName: formsResult.firstTabTitle || 'Form responses 1',
      spreadsheetId,
      masterAccessDenied: false,
      formsSyncedCount: formsResult.appendedCount,
      formsSkippedCount: formsResult.skippedDuplicates,
      formsAccessDenied: formsResult.accessDenied,
      formsErrorDetail: formsResult.errorDetail,
      formsUpdatedRange: formsResult.updatedRange,
      formsSpreadsheetId: formsResult.spreadsheetId,
      needsReconnect: formsResult.httpStatus === 401,
      auditRecord: null,
    });
  } catch (err) {
    console.error('[POST /api/sheets/registrations] Unhandled error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to sync registration to Google Sheets.' },
      { status: 500 }
    );
  }
}
