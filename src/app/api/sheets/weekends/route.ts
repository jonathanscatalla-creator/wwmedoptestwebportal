import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  deleteRowByIdInTab,
  ensureRequiredSheetTabs,
  extractBearerToken,
  getSheetsConfig,
  updateWeekendModeInSheet,
  upsertWeekendRosterRowInSheet,
  upsertWeekendRowInSheet,
  verifyFirebaseIdTokenFromRequest,
} from '@/lib/google-sheets-server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';
import type { AuditAction } from '@/lib/audit-chain';

const WEEKEND_SYNC_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_teams',
  'weekend_admin',
]);

/**
 * POST /api/sheets/weekends
 * Syncs Weekends & Weekend_Rosters CREATE, UPDATE, and DELETE operations
 * to the connected Google Sheet using the user's OAuth Bearer token or Service Account.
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
  if (session && !WEEKEND_SYNC_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only ZET, Weekend/Teams Pillars, or Weekend Admins can sync Weekends.' },
      { status: 403 }
    );
  }

  const bearerToken = extractBearerToken(request);
  const actorEmail = session?.email || firebaseCaller?.email || 'pillar_coordinator';

  try {
    const body = (await request.json()) as {
      operation?: 'ensure_tabs' | 'weekend_mutation' | 'roster_mutation';
      action?: AuditAction;
      record_id?: string;
      parent_record_id?: string | null;
      changed_by?: string;
      old_data?: Record<string, unknown> | null;
      new_data?: Record<string, unknown> | null;
      weekendRow?: {
        weekend_id: string;
        weekend_code: string;
        title: string;
        format: string;
        start_date: string;
        end_date: string;
        venue_name: string;
        venue_address: string;
        status: string;
        notes: string;
        created_at: string;
        conducted_mode?: string;
      };
      rosterRow?: {
        roster_id: string;
        weekend_id: string;
        participant_type: string;
        participant_id: string;
        role: string;
        attendance_status: string;
        updated_at: string;
      };
    };

    const { isConfigured, spreadsheetId } = getSheetsConfig();
    const canCallSheets = isConfigured || Boolean(bearerToken);

    if (body.operation === 'ensure_tabs') {
      const result = canCallSheets
        ? await ensureRequiredSheetTabs(bearerToken)
        : { synced: false, createdTabs: [] };
      return NextResponse.json({
        ok: true,
        spreadsheetId,
        configured: canCallSheets,
        ...result,
      });
    }

    if (!canCallSheets) {
      return NextResponse.json({
        ok: true,
        synced: false,
        spreadsheetId,
        mode: 'local_pwa_chain',
      });
    }

    if (body.operation === 'weekend_mutation' && body.action && body.record_id) {
      let mutated = false;
      if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.weekendRow) {
        if (body.weekendRow.title || body.weekendRow.start_date) {
          mutated = await upsertWeekendRowInSheet(body.weekendRow, bearerToken);
        } else if (body.weekendRow.conducted_mode) {
          mutated = await updateWeekendModeInSheet(
            body.record_id,
            body.weekendRow.conducted_mode,
            bearerToken
          );
        }
      } else if (body.action === 'DELETE') {
        mutated = await deleteRowByIdInTab('Weekends', body.record_id, bearerToken);
      }

      const auditRecord = mutated
        ? await appendAuditLogToSheet(
            {
              tab_name: 'Weekends',
              record_id: body.record_id,
              parent_record_id: null,
              action: body.action,
              changed_by: actorEmail,
              old_data: body.old_data ?? null,
              new_data: body.new_data ?? null,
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
    }

    if (body.operation === 'roster_mutation' && body.action && body.record_id) {
      let mutated = false;
      if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.rosterRow) {
        mutated = await upsertWeekendRosterRowInSheet(body.rosterRow, bearerToken);
      } else if (body.action === 'DELETE') {
        mutated = await deleteRowByIdInTab('Weekend_Rosters', body.record_id, bearerToken);
      }

      const auditRecord = mutated
        ? await appendAuditLogToSheet(
            {
              tab_name: 'Weekend_Rosters',
              record_id: body.record_id,
              parent_record_id: body.parent_record_id ?? body.rosterRow?.weekend_id ?? null,
              action: body.action,
              changed_by: actorEmail,
              old_data: body.old_data ?? null,
              new_data: body.new_data ?? null,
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
    }

    return NextResponse.json({ ok: false, error: 'Invalid operation payload.' }, { status: 400 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to sync Weekends operation to Google Sheets.' },
      { status: 500 }
    );
  }
}
