import { connection, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * Production Readiness & Keep-Alive Health Check (GET /api/health).
 * Reports live status for Supabase Cloud Sync, Master ZET Auth, and Resend Email.
 */
export async function GET() {
  await connection();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  const masterZetConfigured = Boolean(
    process.env.MASTER_ZET_EMAIL?.trim() &&
      process.env.MASTER_ZET_INITIAL_PASSWORD?.trim()
  );
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

  const key = serviceKey || anonKey;
  if (!url || !key) {
    return NextResponse.json(
      {
        status: 'ok',
        mode: 'local_preview',
        services: {
          supabase_database: 'not_configured',
          cloud_sync_table: 'not_configured',
          master_zet_auth: masterZetConfigured ? 'configured' : 'not_configured',
          resend_email: resendConfigured ? 'configured' : 'not_configured',
        },
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  }

  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { error: sharedErr } = await supabase
      .from('portal_shared_state')
      .select('id', { count: 'exact', head: true })
      .limit(1);

    const cloudSyncStatus = sharedErr ? 'table_missing' : 'connected';

    return NextResponse.json(
      {
        status: 'ok',
        mode: cloudSyncStatus === 'connected' ? 'live_cloud_production' : 'supabase_connected_needs_table',
        services: {
          supabase_database: 'connected',
          cloud_sync_table: cloudSyncStatus,
          master_zet_auth: masterZetConfigured ? 'configured' : 'not_configured',
          resend_email: resendConfigured ? 'configured' : 'not_configured',
        },
        ...(sharedErr ? { notice: sharedErr.message } : {}),
        timestamp: new Date().toISOString(),
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        services: {
          supabase_database: 'unreachable',
          cloud_sync_table: 'unreachable',
          master_zet_auth: masterZetConfigured ? 'configured' : 'not_configured',
          resend_email: resendConfigured ? 'configured' : 'not_configured',
        },
        message: err instanceof Error ? err.message : 'Health check failed',
        timestamp: new Date().toISOString(),
      },
      {
        status: 503,
        headers: { 'Cache-Control': 'no-store, max-age=0' },
      }
    );
  }
}
