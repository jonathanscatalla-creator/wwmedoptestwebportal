import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';

/** POST /api/auth/logout — clears the HttpOnly session cookie. */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  return clearSessionCookie(NextResponse.json({ ok: true }), request);
}
