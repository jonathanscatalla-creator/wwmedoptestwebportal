import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/server/portal-session';

/** POST /api/auth/logout — clears the HttpOnly session cookie. */
export async function POST() {
  return clearSessionCookie(NextResponse.json({ ok: true }));
}
