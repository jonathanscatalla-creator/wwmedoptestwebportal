import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Server-side authentication endpoint (POST /api/auth/login).
 * Reads MASTER_ZET_EMAIL and MASTER_ZET_INITIAL_PASSWORD strictly from
 * server-side process.env.* (never exposed to browser bundles).
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (!password) {
      return NextResponse.json(
        { ok: false, error: 'Please enter your password.' },
        { status: 400 }
      );
    }

    // 1. Check server-side Master ZET credentials from environment variables
    const masterZetEmail = (process.env.MASTER_ZET_EMAIL ?? '').trim().toLowerCase();
    const masterZetPassword = process.env.MASTER_ZET_INITIAL_PASSWORD ?? '';

    if (masterZetEmail && email === masterZetEmail) {
      if (masterZetPassword && safeStringEqual(password, masterZetPassword)) {
        return NextResponse.json({
          ok: true,
          isMasterZet: true,
          isNewAccount: false,
          role: 'zet_couple',
          email: masterZetEmail,
          profileId: 'cp-master-zet',
        });
      }

      // If Supabase Auth is configured, also allow updated Supabase password for Master ZET
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (supabaseUrl && supabaseAnon) {
        const supabase = createClient(supabaseUrl, supabaseAnon, {
          auth: { persistSession: false, autoRefreshToken: false },
        });
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data.user) {
          return NextResponse.json({
            ok: true,
            isMasterZet: true,
            isNewAccount: false,
            role: 'zet_couple',
            email,
            profileId: 'cp-master-zet',
          });
        }
      }

      return NextResponse.json(
        { ok: false, error: 'Incorrect password for the Master ZET super-admin account.' },
        { status: 401 }
      );
    }

    // 2. If Supabase Auth is configured, verify existing community accounts
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnon) {
      const supabase = createClient(supabaseUrl, supabaseAnon, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (!error && data.user) {
        const metaRole =
          (data.user.user_metadata?.role as string | undefined) ?? 'encountered_member';
        return NextResponse.json({
          ok: true,
          isMasterZet: metaRole === 'zet_couple' || metaRole === 'zet_priest',
          isNewAccount: false,
          role: metaRole,
          email,
          profileId: data.user.id,
        });
      }
    }

    // 3. Direct portal access without forcing a profile registration wizard.
    //    If MASTER_ZET_EMAIL is not yet configured in Vercel env vars, allow
    //    initial super-admin preview access; otherwise grant standard member role.
    const isPreviewUnconfigured = !masterZetEmail;
    return NextResponse.json({
      ok: true,
      isMasterZet: isPreviewUnconfigured,
      isNewAccount: false,
      role: isPreviewUnconfigured ? 'zet_couple' : 'encountered_member',
      email,
      profileId: isPreviewUnconfigured ? 'cp-master-zet' : `member-${email}`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid authentication request.' },
      { status: 400 }
    );
  }
}
