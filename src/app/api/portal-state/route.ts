import { connection, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const ROW_ID = 'wwme-dop-live';

// Never persist per-browser session fields into shared multi-user cloud state
const SESSION_ONLY_KEYS = new Set([
  'isAuthenticated',
  'authEmail',
  'activeRole',
  'authenticatedRole',
  'claimedProfileId',
  'isProfileCompleted',
  'assignedWeekendIdForTeam',
]);

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function stripSessionKeys(
  raw: Record<string, unknown>
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (SESSION_ONLY_KEYS.has(k)) continue;
    if (typeof v === 'function') continue;
    clean[k] = v;
  }
  return clean;
}

export async function GET() {
  await connection();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { ok: true, configured: false, hasData: false },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }

  try {
    const { data, error } = await supabase
      .from('portal_shared_state')
      .select('state, version, updated_at, updated_by')
      .eq('id', ROW_ID)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        {
          ok: false,
          configured: true,
          tableMissing: true,
          error: error.message,
        },
        { status: 200, headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    const stateObj =
      data?.state && typeof data.state === 'object'
        ? (data.state as Record<string, unknown>)
        : {};
    const hasData = Object.keys(stateObj).length > 0 && (data?.version ?? 0) > 0;

    return NextResponse.json(
      {
        ok: true,
        configured: true,
        hasData,
        version: Number(data?.version ?? 0),
        updatedAt: data?.updated_at ?? null,
        updatedBy: data?.updated_by ?? null,
        state: hasData ? stripSessionKeys(stateObj) : null,
      },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'Unable to read cloud state.',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  await connection();
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: true, configured: false });
  }

  try {
    const body = (await request.json()) as {
      state?: Record<string, unknown>;
      updatedBy?: string;
    };

    if (!body.state || typeof body.state !== 'object') {
      return NextResponse.json(
        { ok: false, error: 'Missing state payload.' },
        { status: 400 }
      );
    }

    const cleanState = stripSessionKeys(body.state);

    const { data: current } = await supabase
      .from('portal_shared_state')
      .select('version')
      .eq('id', ROW_ID)
      .maybeSingle();

    const nextVersion = Number(current?.version ?? 0) + 1;
    const nowIso = new Date().toISOString();

    const { error } = await supabase.from('portal_shared_state').upsert(
      {
        id: ROW_ID,
        state: cleanState,
        version: nextVersion,
        updated_by: body.updatedBy || 'portal_user',
        updated_at: nowIso,
      },
      { onConflict: 'id' }
    );

    if (error) {
      return NextResponse.json(
        { ok: false, configured: true, error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      version: nextVersion,
      updatedAt: nowIso,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'Unable to save cloud state.',
      },
      { status: 500 }
    );
  }
}
