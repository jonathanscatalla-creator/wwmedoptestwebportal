import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { verifyPillarInviteToken } from '@/lib/pillar-invite-token';
import { attachSessionCookie } from '@/lib/server/portal-session';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/**
 * POST /api/invites/pillar/accept
 * Verifies the Pillar invitation token, creates a new Supabase Auth account
 * (or upgrades an existing account) with the assigned Canonical Pillar role,
 * and marks the invitation as accepted.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const ip = getClientIp(request);
  const limit = checkRateLimit('pillar-invite-accept', ip, 10, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many acceptance attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as {
      token?: string;
      mode?: 'new_account' | 'existing_account';
      email?: string;
      password?: string;
      displayName?: string;
      homeParish?: string;
      phone?: string;
      acceptedTerms?: boolean;
    };

    const token = (body.token ?? '').trim();
    const mode = body.mode === 'existing_account' ? 'existing_account' : 'new_account';
    const password = body.password ?? '';

    if (!token) {
      return NextResponse.json(
        { ok: false, error: 'Missing invitation token.' },
        { status: 400 }
      );
    }

    const verified = verifyPillarInviteToken(token);
    if (!verified.valid) {
      return NextResponse.json({ ok: false, error: verified.reason }, { status: 400 });
    }

    if (!body.acceptedTerms) {
      return NextResponse.json(
        { ok: false, error: 'Please confirm acceptance of the Pillar assignment and access rights.' },
        { status: 400 }
      );
    }

    const email = (body.email ?? verified.payload.email).trim().toLowerCase();
    const allowedInviteEmails = [
      verified.payload.email.trim().toLowerCase(),
      verified.payload.secondaryEmail?.trim().toLowerCase(),
    ].filter((e): e is string => Boolean(e));
    if (!allowedInviteEmails.includes(email)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Please use the exact email address that received this Pillar invitation.',
        },
        { status: 403 }
      );
    }
    const displayName = (body.displayName ?? verified.payload.inviteeName).trim();
    const homeParish = (body.homeParish ?? verified.payload.homeParish).trim();
    const assignedRole = verified.payload.assignedRole;
    const entityType = verified.payload.entityType;

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { ok: false, error: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    if (mode === 'new_account' && password.length < 8) {
      return NextResponse.json(
        { ok: false, error: 'Please create a password with at least 8 characters.' },
        { status: 400 }
      );
    }

    if (mode === 'existing_account' && !password) {
      return NextResponse.json(
        { ok: false, error: 'Please enter your existing account password.' },
        { status: 400 }
      );
    }

    let resolvedUserId = `pillar-${verified.payload.id.slice(0, 8)}`;

    // Sync with Supabase Auth & pillar_invitations table if configured
    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: existingInvite } = await supabase
        .from('pillar_invitations')
        .select('status')
        .eq('token', token)
        .maybeSingle();

      if (existingInvite?.status === 'revoked') {
        return NextResponse.json(
          { ok: false, error: 'This Pillar invitation has been revoked by the ZET.' },
          { status: 410 }
        );
      }

      if (mode === 'new_account') {
        const { data: created, error: createError } = await supabase.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            role: assignedRole,
            display_name: displayName,
            home_parish: homeParish,
            entity_type: entityType,
            phone: body.phone?.trim() || '',
          },
        });
        if (!createError && created.user) {
          resolvedUserId = created.user.id;
        }
      } else {
        // Verify existing user credentials via anon client if available, then upgrade role metadata
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
        if (supabaseUrl && supabaseAnon) {
          const anonClient = createClient(supabaseUrl, supabaseAnon, {
            auth: { persistSession: false, autoRefreshToken: false },
          });
          const { data: signInData } = await anonClient.auth.signInWithPassword({
            email,
            password,
          });
          if (signInData.user) {
            resolvedUserId = signInData.user.id;
            await supabase.auth.admin.updateUserById(signInData.user.id, {
              user_metadata: {
                ...signInData.user.user_metadata,
                role: assignedRole,
                display_name: displayName,
                home_parish: homeParish,
                entity_type: entityType,
              },
            });
          }
        }
      }

      await supabase
        .from('pillar_invitations')
        .update({
          status: 'accepted',
          accepted_at: new Date().toISOString(),
          accepted_user_id: resolvedUserId.match(
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
          )
            ? resolvedUserId
            : null,
        })
        .eq('token', token);
    }

    const res = NextResponse.json({
      ok: true,
      assignedRole,
      email,
      displayName,
      homeParish,
      entityType,
      profileId: resolvedUserId,
      acceptedAt: new Date().toISOString(),
    });
    return attachSessionCookie(
      res,
      {
        email,
        role: assignedRole,
        profileId: resolvedUserId,
      },
      request
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to complete Pillar invitation acceptance.' },
      { status: 400 }
    );
  }
}
