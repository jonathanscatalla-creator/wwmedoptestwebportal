import { NextResponse } from 'next/server';
import {
  resolveVerifiedCaller,
  syncWeekendAdminReportToSheet,
} from '@/lib/google-sheets-server';
import { verifySameOrigin } from '@/lib/server/security-guards';
import {
  computePostWeekendLockState,
  type OfficialWeekendAdminReport,
} from '@/lib/weekend-admin-report-schema';

export const runtime = 'nodejs';

const ALLOWED_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'presenting_team',
]);

const ZET_ROLES = new Set(['zet_couple', 'zet_priest']);

/**
 * POST /api/sheets/weekend-admin-report
 * Syncs a saved or submitted Official WWME Philippines Weekend Admin Report
 * to the WWME DOP Master Directory (`Weekend_Admin_Reports` and `PreTeam_Candidates`).
 *
 * Security:
 * - C-2: Enforces verifySameOrigin(request) (fails closed without Origin/Referer)
 * - C-1: Enforces resolveVerifiedCaller(request) + ALLOWED_ROLES RBAC
 * - Post-Weekend Lock: Server-side check of `now >= weekendEnd` (Asia/Manila) on `submit`;
 *   only ZET may override-unlock with an explicit reason (logged in /auditLogs).
 * - Zero PII logged in server diagnostics.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    console.error('[POST /api/sheets/weekend-admin-report] status=403 reason=invalid_origin');
    return NextResponse.json(
      { ok: false, reason: 'invalid_origin', error: 'Forbidden origin.' },
      { status: 403 }
    );
  }

  const caller = await resolveVerifiedCaller(request);
  if (!caller) {
    console.error('[POST /api/sheets/weekend-admin-report] status=401 reason=unauthenticated');
    return NextResponse.json(
      { ok: false, reason: 'unauthenticated', error: 'Authentication required.' },
      { status: 401 }
    );
  }

  if (!caller.role || !ALLOWED_ROLES.has(caller.role)) {
    console.error('[POST /api/sheets/weekend-admin-report] status=403 reason=forbidden_role');
    return NextResponse.json(
      { ok: false, reason: 'forbidden_role', error: 'Insufficient permissions.' },
      { status: 403 }
    );
  }

  let body: {
    action?: 'draft' | 'submit';
    report?: OfficialWeekendAdminReport;
    googleAccessToken?: string | null;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { ok: false, reason: 'invalid_json', error: 'Invalid request payload.' },
      { status: 400 }
    );
  }

  const report = body?.report;
  const action = body?.action === 'submit' ? 'submit' : 'draft';
  if (!report || typeof report.weekendId !== 'string' || !report.weekendId.trim()) {
    return NextResponse.json(
      { ok: false, reason: 'missing_weekend_id', error: 'Valid report weekendId is required.' },
      { status: 400 }
    );
  }

  const safeWeekendId = report.weekendId.trim().slice(0, 80);

  // Server-side Post-Weekend Lock enforcement on final submission
  if (action === 'submit') {
    const lockState = computePostWeekendLockState(report.endDate, report.endTime);
    if (lockState.isLocked) {
      const isZetOverride =
        ZET_ROLES.has(caller.role) &&
        Boolean(report.zetOverrideUnlock) &&
        Boolean(report.zetOverrideReason?.trim());

      if (!isZetOverride) {
        console.error(
          `[POST /api/sheets/weekend-admin-report] status=423 reason=post_weekend_locked weekendId=${safeWeekendId}`
        );
        return NextResponse.json(
          {
            ok: false,
            reason: 'post_weekend_locked',
            unlockAtIso: lockState.unlockAtIso,
            error: `Post-Weekend submission is locked until ${lockState.formattedUnlockLabel}.`,
          },
          { status: 423 }
        );
      }
    }
  }

  const headerToken = request.headers.get('x-google-access-token');
  const accessToken = headerToken || body.googleAccessToken || null;

  try {
    const result = await syncWeekendAdminReportToSheet(
      {
        ...report,
        status: action === 'submit' ? 'submitted' : report.status || 'draft',
        updatedBy: report.updatedBy || caller.email || caller.role || 'portal-user',
      },
      accessToken
    );

    if (!result.ok) {
      console.error(
        `[POST /api/sheets/weekend-admin-report] status=502 reason=${result.reason || 'sheets_sync_failed'} weekendId=${safeWeekendId}`
      );
      return NextResponse.json(
        {
          ok: false,
          reason: result.reason || 'sheets_sync_failed',
          error: 'Could not sync Weekend Admin Report to Google Sheets.',
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      weekendId: safeWeekendId,
      reportTab: 'Weekend_Admin_Reports',
      preTeamTab: 'PreTeam_Candidates',
      syncedPreTeamRows: result.syncedPreTeamRows,
      syncedAt: new Date().toISOString(),
    });
  } catch {
    console.error(
      `[POST /api/sheets/weekend-admin-report] status=500 reason=unexpected_error weekendId=${safeWeekendId}`
    );
    return NextResponse.json(
      {
        ok: false,
        reason: 'unexpected_error',
        error: 'Unexpected error syncing Weekend Admin Report.',
      },
      { status: 500 }
    );
  }
}
