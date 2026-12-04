import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  deleteRowByIdInTab,
  ensureRequiredSheetTabs,
  getSheetsConfig,
  updateWeekendModeInSheet,
  upsertWeekendRosterRowInSheet,
  upsertWeekendRowInSheet,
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
 * to the connected Google Sheet and appends a SHA-256 hash-chained row to Audit_Logs.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const session = getSessionFromRequest(request);
  if (!session || !WEEKEND_SYNC_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only ZET, Weekend/Teams Pillars, or Weekend Admins can sync Weekends.' },
      { status: session ? 403 : 401 }
    );
  }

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

    if (body.operation === 'ensure_tabs') {
      const result = isConfigured
        ? await ensureRequiredSheetTabs()
        : { synced: false, createdTabs: [] };
      return NextResponse.json({
        ok: true,
        spreadsheetId,
        configured: isConfigured,
        ...result,
      });
    }

    if (!isConfigured) {
      return NextResponse.json({
        ok: true,
        synced: false,
        spreadsheetId,
        mode: 'local_pwa_chain',
      });
    }

    if (body.operation === 'weekend_mutation' && body.action && body.record_id) {
      if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.weekendRow) {
        if (body.weekendRow.title || body.weekendRow.start_date) {
          await upsertWeekendRowInSheet(body.weekendRow);
        } else if (body.weekendRow.conducted_mode) {
          await updateWeekendModeInSheet(body.record_id, body.weekendRow.conducted_mode);
        }
      } else if (body.action === 'DELETE') {
        await deleteRowByIdInTab('Weekends', body.record_id);
      }

      const auditRecord = await appendAuditLogToSheet({
        tab_name: 'Weekends',
        record_id: body.record_id,
        parent_record_id: null,
        action: body.action,
        changed_by: session.email,
        old_data: body.old_data ?? null,
        new_data: body.new_data ?? null,
      });
      return NextResponse.json({
        ok: true,
        synced: Boolean(auditRecord),
        spreadsheetId,
        auditRecord,
      });
    }

    if (body.operation === 'roster_mutation' && body.action && body.record_id) {
      if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.rosterRow) {
        await upsertWeekendRosterRowInSheet(body.rosterRow);
      } else if (body.action === 'DELETE') {
        await deleteRowByIdInTab('Weekend_Rosters', body.record_id);
      }

      const auditRecord = await appendAuditLogToSheet({
        tab_name: 'Weekend_Rosters',
        record_id: body.record_id,
        parent_record_id: body.parent_record_id ?? body.rosterRow?.weekend_id ?? null,
        action: body.action,
        changed_by: session.email,
        old_data: body.old_data ?? null,
        new_data: body.new_data ?? null,
      });
      return NextResponse.json({
        ok: true,
        synced: Boolean(auditRecord),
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
