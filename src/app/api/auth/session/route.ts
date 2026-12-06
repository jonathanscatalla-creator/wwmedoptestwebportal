import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };

/**
 * GET /api/auth/session
 * Verifies the signed HttpOnly portal session cookie without making any
 * external network calls so reloads and preview iframes restore sessions
 * instantaneously.
 */
export async function GET(request: Request) {
  await connection();

  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: true, authenticated: false, session: null },
      { headers: NO_STORE }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      authenticated: true,
      session: {
        email: session.email,
        role: session.role,
        profileId: session.profileId || null,
      },
    },
    { headers: NO_STORE }
  );
}
