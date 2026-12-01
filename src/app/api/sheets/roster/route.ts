import { NextResponse } from 'next/server';
import {
  appendAuditLogToSheet,
  deleteCommunityProfileFromSheet,
  getSheetsConfig,
  upsertCommunityProfileInSheet,
} from '@/lib/google-sheets-server';
import type { AuditAction } from '@/lib/audit-chain';

/**
 * GET /api/sheets/roster
 * Reports live Google Sheets sync configuration status.
 */
export async function GET() {
  const { isConfigured, spreadsheetId } = getSheetsConfig();
  return NextResponse.json({
    ok: true,
    configured: isConfigured,
    spreadsheetId,
  });
}

/**
 * POST /api/sheets/roster
 * Syncs Community Roster CREATE, UPDATE, and DELETE operations directly to
 * `Couples Directory` or `Priests & Religious` and logs to `Audit_Logs`.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      action?: AuditAction;
      record_id?: string;
      entityType?: 'couple' | 'clergy_religious';
      changed_by?: string;
      profile?: Record<string, unknown>;
      old_data?: Record<string, unknown> | null;
      new_data?: Record<string, unknown> | null;
    };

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

    const entityType =
      body.entityType ?? (body.profile?.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple');
    const tabName = entityType === 'clergy_religious' ? 'Priests & Religious' : 'Couples Directory';

    if ((body.action === 'CREATE' || body.action === 'UPDATE') && body.profile) {
      await upsertCommunityProfileInSheet(body.profile);
    } else if (body.action === 'DELETE') {
      await deleteCommunityProfileFromSheet(body.record_id, entityType);
    }

    const auditRecord = await appendAuditLogToSheet({
      tab_name: tabName,
      record_id: body.record_id,
      parent_record_id: null,
      action: body.action,
      changed_by: body.changed_by || 'portal_user',
      old_data: body.old_data ?? null,
      new_data: body.new_data ?? null,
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
