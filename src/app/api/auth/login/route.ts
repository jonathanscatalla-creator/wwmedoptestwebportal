import { NextResponse } from 'next/server';
import { authenticateMember } from '@/lib/server/member-auth';

/**
 * Server-side authentication endpoint (POST /api/auth/login).
 * Reads MASTER_ZET_EMAIL and MASTER_ZET_INITIAL_PASSWORD strictly from
 * server-side process.env.* (never exposed to browser bundles), verifies
 * portal accounts against the server copy of password hashes, and issues an
 * HttpOnly session cookie on success.
 */
export async function POST(request: Request) {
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

    return await authenticateMember({
      email: email.includes('@') ? email : undefined,
      profileId: profileId || undefined,
      password: body.password ?? '',
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid authentication request.' },
      { status: 400 }
    );
  }
}
