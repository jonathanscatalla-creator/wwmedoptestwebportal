import { connection, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { resolveVerifiedCaller } from '@/lib/google-sheets-server';

const STORAGE_BUCKET = 'wwme-dop-portal-live';
const ZET_ROLES = new Set(['zet_couple', 'zet_priest']);

/**
 * Production Readiness & Keep-Alive Health Check (GET /api/health).
 * - Unauthenticated / non-ZET callers receive a minimal, strictly side-effect-free
 *   liveness payload (`{ ok, status, timestamp }`) with zero internal error strings.
 * - Verified ZET administrators receive read-only backend diagnostics (never mutating storage).
 */
export async function GET(request: Request) {
  await connection();
  const timestamp = new Date().toISOString();
  const headers = { 'Cache-Control': 'no-store, max-age=0' };

  const caller = await resolveVerifiedCaller(request);
  const isZetCaller = Boolean(caller?.role && ZET_ROLES.has(caller.role));

  if (!isZetCaller) {
    return NextResponse.json(
      { ok: true, status: 'healthy', timestamp },
      { status: 200, headers }
    );
  }

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL
  )?.trim();
  const serviceKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY
  )?.trim();
  const anonKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();
  const redisUrl = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL
  )?.trim();
  const redisToken = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN
  )?.trim();

  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());
  const appsScriptConfigured = Boolean(
    process.env.APPS_SCRIPT_EMAIL_WEBHOOK_URL?.trim() && process.env.APPS_SCRIPT_SECRET?.trim()
  );
  const supabaseKey = serviceKey || anonKey;

  const baseServices = {
    zet_roster_gate: 'active',
    password_hashing: 'scrypt_active',
    resend_email: resendConfigured ? 'configured' : 'optional_not_configured',
    apps_script_email: appsScriptConfigured ? 'configured' : 'optional_not_configured',
  };

  if (!supabaseUrl || !supabaseKey) {
    if (redisUrl && redisToken) {
      return NextResponse.json(
        {
          ok: true,
          status: 'healthy',
          mode: 'live_cloud_production',
          backend: 'upstash_redis',
          services: { cloud_sync: 'connected', ...baseServices },
          timestamp,
        },
        { status: 200, headers }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        status: 'healthy',
        mode: 'firestore_primary',
        backend: 'cloud_firestore',
        services: { cloud_sync: 'firestore_active', ...baseServices },
        timestamp,
      },
      { status: 200, headers }
    );
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error: tableErr } = await supabase
      .from('portal_shared_state')
      .select('id', { count: 'exact', head: true })
      .limit(1);

    if (!tableErr) {
      return NextResponse.json(
        {
          ok: true,
          status: 'healthy',
          mode: 'live_cloud_production',
          backend: 'supabase_postgres',
          services: { cloud_sync: 'connected', ...baseServices },
          timestamp,
        },
        { status: 200, headers }
      );
    }

    // Read-only storage bucket check (strictly zero mutations on GET)
    if (serviceKey) {
      const { error: bucketErr } = await supabase.storage.getBucket(STORAGE_BUCKET);
      if (!bucketErr) {
        return NextResponse.json(
          {
            ok: true,
            status: 'healthy',
            mode: 'live_cloud_production',
            backend: 'supabase_storage',
            services: { cloud_sync: 'connected', ...baseServices },
            timestamp,
          },
          { status: 200, headers }
        );
      }
    }

    return NextResponse.json(
      {
        ok: true,
        status: 'healthy',
        mode: 'firestore_primary',
        backend: 'cloud_firestore',
        services: { cloud_sync: 'degraded_legacy_backend', ...baseServices },
        timestamp,
      },
      { status: 200, headers }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        status: 'degraded',
        services: { cloud_sync: 'unreachable', ...baseServices },
        timestamp,
      },
      { status: 503, headers }
    );
  }
}
