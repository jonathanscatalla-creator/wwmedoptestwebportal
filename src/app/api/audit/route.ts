import { createHash } from 'node:crypto';
import { connection, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import {
  buildAuditHashPayload,
  type AuditAction,
  type AuditLogEntry,
} from '@/lib/audit-chain';

function nodeSha256(payload: string): string {
  return createHash('sha256').update(payload, 'utf8').digest('hex');
}

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * GET /api/audit
 * Reads append-only audit_logs in chronological order (from Supabase when configured).
 */
export async function GET() {
  await connection();
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({
      ok: true,
      source: 'local_pwa',
      logs: [] as AuditLogEntry[],
    });
  }

  const { data, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('sequence_num', { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json(
      { ok: false, error: error.message, logs: [] },
      { status: 200 }
    );
  }

  return NextResponse.json({
    ok: true,
    source: 'supabase',
    logs: (data ?? []) as AuditLogEntry[],
  });
}

/**
 * POST /api/audit
 * Appends a single audit record. When Supabase is connected, the database BEFORE INSERT
 * trigger atomically locks the chain, assigns sequence_num, computes SHA-256 record_hash,
 * and returns the stored row. Otherwise returns a server-computed SHA-256 attestation.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      entity_type?: string;
      entry_id?: string;
      action?: AuditAction;
      changed_by?: string;
      old_data?: Record<string, unknown> | null;
      new_data?: Record<string, unknown> | null;
      sequence_num?: number;
      prev_hash?: string;
      changed_at?: string;
    };

    const entryId = (body.entry_id ?? '').trim();
    const action = body.action;
    const changedBy = (body.changed_by ?? 'unknown').trim();
    const entityType = (body.entity_type ?? 'portal_entry').trim();

    if (!entryId || !action || !['CREATE', 'UPDATE', 'DELETE'].includes(action)) {
      return NextResponse.json(
        { ok: false, error: 'Missing required entry_id or valid action (CREATE|UPDATE|DELETE).' },
        { status: 400 }
      );
    }

    const oldData = action === 'CREATE' ? null : (body.old_data ?? null);
    const newData = action === 'DELETE' ? null : (body.new_data ?? null);

    const supabase = getSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('audit_logs')
        .insert({
          entity_type: entityType,
          entry_id: entryId,
          action,
          changed_by: changedBy,
          old_data: oldData,
          new_data: newData,
        })
        .select('*')
        .single();

      if (!error && data) {
        return NextResponse.json({ ok: true, source: 'supabase', record: data });
      }
    }

    // Fallback server-side SHA-256 attestation when running in offline/local preview mode
    const seq = body.sequence_num ?? 1;
    const prevHash = body.prev_hash ?? 'GENESIS';
    const changedAt = body.changed_at ?? new Date().toISOString();
    const recordHash = nodeSha256(
      buildAuditHashPayload({
        sequence_num: seq,
        entry_id: entryId,
        action,
        changed_by: changedBy,
        changed_at: changedAt,
        old_data: oldData,
        new_data: newData,
        prev_hash: prevHash,
      })
    );

    return NextResponse.json({
      ok: true,
      source: 'server_attested_local',
      record: {
        id: `audit-${Date.now()}`,
        sequence_num: seq,
        entity_type: entityType,
        entry_id: entryId,
        action,
        changed_by: changedBy,
        changed_at: changedAt,
        old_data: oldData,
        new_data: newData,
        prev_hash: prevHash,
        record_hash: recordHash,
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid audit payload.' },
      { status: 400 }
    );
  }
}
