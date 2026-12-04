import { NextResponse } from 'next/server';
import { authenticateMember } from '@/lib/server/member-auth';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';

/**
 * Server-side authentication endpoint (POST /api/auth/login).
 * Reads MASTER_ZET_EMAIL and MASTER_ZET_INITIAL_PASSWORD strictly from
 * server-side process.env.* (never exposed to browser bundles), verifies
 * portal accounts against the server copy of password hashes, enforces
 * brute-force rate limits, and issues an HttpOnly session cookie on success.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin authentication requests are not allowed.' },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      email?: string;
      profileId?: string;
      password?: string;
    };
    const email = (body.email ?? '').trim().toLowerCase();
    const profileId = (body.profileId ?? '').trim();

    if (!profileId && (!email || !email.includes('@'))) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const ipLimit = checkRateLimit('login-ip', ip, 30, 15 * 60_000);
    const acctLimit = checkRateLimit(
      'login-acct',
      `${ip}:${email || profileId}`,
      10,
      15 * 60_000
    );
    const blocked = !ipLimit.allowed ? ipLimit : !acctLimit.allowed ? acctLimit : null;
    if (blocked) {
      return NextResponse.json(
        {
          ok: false,
          error: `Too many sign-in attempts. Please wait ${Math.ceil(blocked.retryAfterSeconds / 60)} minute(s) and try again.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(blocked.retryAfterSeconds) },
        }
      );
    }

    return await authenticateMember({
      email: email.includes('@') ? email : undefined,
      profileId: profileId || undefined,
      password: body.password ?? '',
      request,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid authentication request.' },
      { status: 400 }
    );
  }
}
