import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  appendClergyRegistrationToSheet,
  appendCoupleRegistrationToSheet,
  getSheetsConfig,
  readGoogleFormsRegistrationsFromSheet,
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
 * (Responses) Google Sheet so Pillar 1 & ZET can merge Google Forms sign-ups into the portal
 * without overlap or duplicate entries.
 */
export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }
  if (!FORMS_SYNC_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only Pillar 1 Weekend Coordinators and ZET can pull Google Forms registrations.' },
      { status: 403 }
    );
  }

  const pulled = await readGoogleFormsRegistrationsFromSheet();
  return NextResponse.json({
    ok: true,
    configured: pulled.configured,
    spreadsheetId: pulled.spreadsheetId,
    count: pulled.rows.length,
    rows: pulled.rows,
  });
}

/**
 * POST /api/sheets/registrations
 * Appends a public Weekend Registration row into Couple_Registrations or Clergy_Registrations
 * in the WWME DOP Master Directory Google Sheet and writes a SHA-256 hash-chained Audit_Logs entry.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const ip = getClientIp(request);
  const limit = checkRateLimit('sheet-registration', ip, 6, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many registration submissions. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as {
      applicantType?: 'couple' | 'clergy_religious';
      registrationId?: string;
      weekendId?: string;
      changedBy?: string;
      rowValues?: string[];
      recordSummary?: Record<string, unknown>;
    };

    const { isConfigured, spreadsheetId } = getSheetsConfig();
    if (!body.applicantType || !body.registrationId || !Array.isArray(body.rowValues)) {
      return NextResponse.json({ ok: false, error: 'Invalid registration payload.' }, { status: 400 });
    }

    if (!isConfigured) {
      return NextResponse.json({
        ok: true,
        synced: false,
        spreadsheetId,
        mode: 'local_pwa_chain',
      });
    }

    const tabName =
      body.applicantType === 'couple' ? 'Couple_Registrations' : 'Clergy_Registrations';
    const appended =
      body.applicantType === 'couple'
        ? await appendCoupleRegistrationToSheet(body.rowValues)
        : await appendClergyRegistrationToSheet(body.rowValues);

    const auditRecord = await appendAuditLogToSheet({
      tab_name: tabName,
      record_id: body.registrationId,
      parent_record_id: body.weekendId ?? null,
      action: 'CREATE',
      changed_by: body.changedBy || 'public_applicant',
      old_data: null,
      new_data: body.recordSummary ?? { registration_id: body.registrationId },
    });

    return NextResponse.json({
      ok: true,
      synced: Boolean(appended),
      tabName,
      spreadsheetId,
      auditRecord,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to sync registration to WWME DOP Master Directory.' },
      { status: 500 }
    );
  }
}
