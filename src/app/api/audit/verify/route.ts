import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyAuditChain, type AuditLogEntry } from '@/lib/audit-chain';
import {
  getSheetsConfig,
  readAuditLogsFromSheet,
  verifyFirebaseIdTokenFromRequest,
} from '@/lib/google-sheets-server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';

const AUDIT_VERIFY_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
  'pillar_structure_secretariat',
  'pillar_structure_finance',
  'pillar_structure_governance',
]);

function nodeSha256(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

/**
 * POST /api/audit/verify
 * Recalculates the entire SHA-256 hash chain on the server using node:crypto.
 * Reads directly from Google Sheets Audit_Logs when configured (or verifies submitted chain),
 * confirming whether all records are intact or highlighting the exact tampered sequence_num.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const session = getSessionFromRequest(request);
  const firebaseCaller = session ? null : await verifyFirebaseIdTokenFromRequest(request);

  if (session && !AUDIT_VERIFY_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only ZET and Pillar Coordinators can verify the audit log.' },
      { status: 403 }
    );
  }
  if (!session && !firebaseCaller) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required to verify the audit log.' },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      logs?: AuditLogEntry[];
      preferSheet?: boolean;
      preferSupabase?: boolean;
    };

    let logsToVerify: AuditLogEntry[] = Array.isArray(body.logs)
      ? body.logs.slice(0, 2000)
      : [];
    let source: 'google_sheets' | 'supabase' | 'client_chain' = 'client_chain';

    const { isConfigured } = getSheetsConfig();
    if ((body.preferSheet || logsToVerify.length === 0) && isConfigured) {
      const sheetLogs = await readAuditLogsFromSheet();
      if (sheetLogs && sheetLogs.length > 0) {
        logsToVerify = sheetLogs;
        source = 'google_sheets';
      }
    }

    if (source === 'client_chain' && body.preferSupabase && logsToVerify.length === 0) {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key =
        process.env.SUPABASE_SERVICE_ROLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && key) {
        const supabase = createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await supabase
          .from('audit_logs')
          .select('*')
          .order('sequence_num', { ascending: true });
        if (!error && data) {
          logsToVerify = data as AuditLogEntry[];
          source = 'supabase';
        }
      }
    }

    const result = verifyAuditChain(logsToVerify, nodeSha256);

    return NextResponse.json({
      ok: true,
      source,
      ...result,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to verify audit log integrity.' },
      { status: 400 }
    );
  }
}
