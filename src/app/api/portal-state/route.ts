import { connection, NextResponse } from 'next/server';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const ROW_ID = 'wwme-dop-live';
const STORAGE_BUCKET = 'wwme-dop-portal-live';
const STORAGE_OBJECT = 'portal-state.json';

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

interface StoredStateEnvelope {
  state: Record<string, unknown>;
  version: number;
  updatedAt: string;
  updatedBy: string;
}

function getSupabaseConfig() {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY
  )?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

function getSupabaseAdmin(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getRedisConfig() {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL
  )?.trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN
  )?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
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

async function ensureStorageBucket(supabase: SupabaseClient): Promise<boolean> {
  const { error } = await supabase.storage.getBucket(STORAGE_BUCKET);
  if (!error) return true;
  const { error: createErr } = await supabase.storage.createBucket(
    STORAGE_BUCKET,
    { public: false }
  );
  if (!createErr) return true;
  // Bucket may already exist if two requests raced
  const { error: retryErr } = await supabase.storage.getBucket(STORAGE_BUCKET);
  return !retryErr;
}

async function readFromSupabaseStorage(
  supabase: SupabaseClient
): Promise<StoredStateEnvelope | null> {
  const ready = await ensureStorageBucket(supabase);
  if (!ready) return null;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .download(STORAGE_OBJECT);
  if (error || !data) return null;

  try {
    const text = await data.text();
    const parsed = JSON.parse(text) as Partial<StoredStateEnvelope>;
    if (!parsed || typeof parsed.state !== 'object' || !parsed.state) {
      return null;
    }
    return {
      state: parsed.state as Record<string, unknown>,
      version: Number(parsed.version ?? 1),
      updatedAt: String(parsed.updatedAt ?? new Date().toISOString()),
      updatedBy: String(parsed.updatedBy ?? 'portal_user'),
    };
  } catch {
    return null;
  }
}

async function writeToSupabaseStorage(
  supabase: SupabaseClient,
  envelope: StoredStateEnvelope
): Promise<{ ok: boolean; error?: string }> {
  const ready = await ensureStorageBucket(supabase);
  if (!ready) {
    return { ok: false, error: 'Unable to initialize Supabase Storage bucket.' };
  }

  const bytes = Buffer.from(JSON.stringify(envelope), 'utf8');
  const { error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(STORAGE_OBJECT, bytes, {
      contentType: 'application/json',
      upsert: true,
      cacheControl: '0',
    });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

async function readFromRedis(): Promise<StoredStateEnvelope | null> {
  const redis = getRedisConfig();
  if (!redis) return null;
  try {
    const res = await fetch(redis.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['GET', ROW_ID]),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: string | null };
    if (!json.result) return null;
    const parsed = JSON.parse(json.result) as Partial<StoredStateEnvelope>;
    if (!parsed || typeof parsed.state !== 'object' || !parsed.state) {
      return null;
    }
    return {
      state: parsed.state as Record<string, unknown>,
      version: Number(parsed.version ?? 1),
      updatedAt: String(parsed.updatedAt ?? new Date().toISOString()),
      updatedBy: String(parsed.updatedBy ?? 'portal_user'),
    };
  } catch {
    return null;
  }
}

async function writeToRedis(
  envelope: StoredStateEnvelope
): Promise<{ ok: boolean; error?: string }> {
  const redis = getRedisConfig();
  if (!redis) return { ok: false, error: 'Redis not configured.' };
  try {
    const res = await fetch(redis.url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redis.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['SET', ROW_ID, JSON.stringify(envelope)]),
    });
    if (!res.ok) {
      return { ok: false, error: `Redis error ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to write to Redis.',
    };
  }
}

export async function GET() {
  await connection();
  const supabase = getSupabaseAdmin();
  const redis = getRedisConfig();

  if (!supabase && !redis) {
    return NextResponse.json(
      { ok: true, configured: false, hasData: false },
      { headers: { 'Cache-Control': 'no-store, max-age=0' } }
    );
  }

  try {
    if (supabase) {
      const { data, error } = await supabase
        .from('portal_shared_state')
        .select('state, version, updated_at, updated_by')
        .eq('id', ROW_ID)
        .maybeSingle();

      if (!error) {
        const stateObj =
          data?.state && typeof data.state === 'object'
            ? (data.state as Record<string, unknown>)
            : {};
        const hasData =
          Object.keys(stateObj).length > 0 && Number(data?.version ?? 0) > 0;

        return NextResponse.json(
          {
            ok: true,
            configured: true,
            backend: 'supabase_postgres',
            hasData,
            version: Number(data?.version ?? 0),
            updatedAt: data?.updated_at ?? null,
            updatedBy: data?.updated_by ?? null,
            state: hasData ? stripSessionKeys(stateObj) : null,
          },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );
      }

      // Zero-SQL automatic fallback: use private Supabase Storage JSON object
      const stored = await readFromSupabaseStorage(supabase);
      if (stored && Object.keys(stored.state).length > 0) {
        return NextResponse.json(
          {
            ok: true,
            configured: true,
            backend: 'supabase_storage',
            hasData: true,
            version: stored.version,
            updatedAt: stored.updatedAt,
            updatedBy: stored.updatedBy,
            state: stripSessionKeys(stored.state),
          },
          { headers: { 'Cache-Control': 'no-store, max-age=0' } }
        );
      }

      const bucketReady = await ensureStorageBucket(supabase);
      return NextResponse.json(
        {
          ok: true,
          configured: bucketReady,
          backend: 'supabase_storage',
          hasData: false,
          version: 0,
          updatedAt: null,
          updatedBy: null,
          state: null,
        },
        { headers: { 'Cache-Control': 'no-store, max-age=0' } }
      );
    }

    // Upstash Redis fallback when connected via Vercel Storage
    const stored = await readFromRedis();
    const hasData = Boolean(stored && Object.keys(stored.state).length > 0);
    return NextResponse.json(
      {
        ok: true,
        configured: true,
        backend: 'upstash_redis',
        hasData,
        version: stored?.version ?? 0,
        updatedAt: stored?.updatedAt ?? null,
        updatedBy: stored?.updatedBy ?? null,
        state: hasData && stored ? stripSessionKeys(stored.state) : null,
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
  const redis = getRedisConfig();

  if (!supabase && !redis) {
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
    const nowIso = new Date().toISOString();
    const updatedBy = body.updatedBy || 'portal_user';

    if (supabase) {
      const { data: current, error: readErr } = await supabase
        .from('portal_shared_state')
        .select('version')
        .eq('id', ROW_ID)
        .maybeSingle();

      if (!readErr) {
        const nextVersion = Number(current?.version ?? 0) + 1;
        const { error: upsertErr } = await supabase
          .from('portal_shared_state')
          .upsert(
            {
              id: ROW_ID,
              state: cleanState,
              version: nextVersion,
              updated_by: updatedBy,
              updated_at: nowIso,
            },
            { onConflict: 'id' }
          );

        if (!upsertErr) {
          return NextResponse.json({
            ok: true,
            configured: true,
            backend: 'supabase_postgres',
            version: nextVersion,
            updatedAt: nowIso,
          });
        }
      }

      // Zero-SQL automatic fallback: persist versioned JSON to private Supabase Storage
      const existing = await readFromSupabaseStorage(supabase);
      const nextVersion = Number(existing?.version ?? 0) + 1;
      const writeRes = await writeToSupabaseStorage(supabase, {
        state: cleanState,
        version: nextVersion,
        updatedAt: nowIso,
        updatedBy,
      });

      if (!writeRes.ok) {
        return NextResponse.json(
          { ok: false, configured: true, error: writeRes.error },
          { status: 500 }
        );
      }

      return NextResponse.json({
        ok: true,
        configured: true,
        backend: 'supabase_storage',
        version: nextVersion,
        updatedAt: nowIso,
      });
    }

    // Upstash Redis fallback
    const existing = await readFromRedis();
    const nextVersion = Number(existing?.version ?? 0) + 1;
    const writeRes = await writeToRedis({
      state: cleanState,
      version: nextVersion,
      updatedAt: nowIso,
      updatedBy,
    });

    if (!writeRes.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: writeRes.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      backend: 'upstash_redis',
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
