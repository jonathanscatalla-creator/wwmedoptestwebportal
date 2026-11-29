import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  verifyAuditChain,
  type AuditLogEntry,
} from '@/lib/audit-chain';

function nodeSha256(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

/**
 * POST /api/audit/verify
 * Recomputes the entire SHA-256 cryptographic hash chain on the server using node:crypto.
 * Flags the exact sequence_num if any historical record was tampered with or deleted.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      logs?: AuditLogEntry[];
      preferSupabase?: boolean;
    };

    let logsToVerify: AuditLogEntry[] = Array.isArray(body.logs) ? body.logs : [];
    let source: 'supabase' | 'client_chain' = 'client_chain';

    if (body.preferSupabase && logsToVerify.length === 0) {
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
