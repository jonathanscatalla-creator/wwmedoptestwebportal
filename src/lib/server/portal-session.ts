import { createHmac, timingSafeEqual } from 'node:crypto';
import type { NextResponse } from 'next/server';
import { getRuntimeFallbackSecret } from '@/lib/server/security-guards';

/**
 * Tamper-proof, server-signed login session cookie ("Security Pass").
 * HttpOnly (cannot be read by page scripts), Secure on HTTPS.
 * The server uses it to decide who may read member data or view / upload photos.
 */
export const PORTAL_SESSION_COOKIE = 'wwme_portal_session';
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 14; // 14 days

export interface PortalSession {
  email: string;
  role: string;
  profileId: string;
  exp: number;
}

const MIN_SESSION_SECRET_BYTES = 32;

function getSessionSecret(): string {
  const envSecret = process.env.PORTAL_SESSION_SECRET?.trim() ?? '';
  if (process.env.NODE_ENV === 'production') {
    if (!envSecret || Buffer.byteLength(envSecret, 'utf8') < MIN_SESSION_SECRET_BYTES) {
      throw new Error(
        'PORTAL_SESSION_SECRET must be configured with at least 32 bytes in production.'
      );
    }
    return `wwme-dop-session-v1|${envSecret}`;
  }

  const devSecret =
    Buffer.byteLength(envSecret, 'utf8') >= MIN_SESSION_SECRET_BYTES
      ? envSecret
      : getRuntimeFallbackSecret('session');
  return `wwme-dop-session-v1|${devSecret}`;
}

function sign(payload: string): string {
  return createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
}

export function createSessionToken(input: Omit<PortalSession, 'exp'>): string {
  const session: PortalSession = {
    ...input,
    email: input.email.trim().toLowerCase(),
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  };
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined | null): PortalSession | null {
  if (!token) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as PortalSession;
    if (!session.email || !session.role || typeof session.exp !== 'number') return null;
    if (session.exp < Math.floor(Date.now() / 1000)) return null;
    return session;
  } catch {
    return null;
  }
}

function readCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

export function getSessionFromRequest(request: Request): PortalSession | null {
  return verifySessionToken(readCookie(request.headers.get('cookie'), PORTAL_SESSION_COOKIE));
}

function isSecureContext(request?: Request): boolean {
  if (request) {
    const origin = request.headers.get('origin') || request.headers.get('referer') || '';
    if (origin.startsWith('https://')) return true;
    const proto = request.headers.get('x-forwarded-proto');
    if (proto && proto.split(',')[0]?.trim().toLowerCase() === 'https') return true;
    if (request.url.startsWith('https://')) return true;
    if (request.url.startsWith('http://localhost') || request.url.startsWith('http://127.0.0.1')) {
      return false;
    }
  }
  return process.env.NODE_ENV === 'production';
}

export function attachSessionCookie(
  response: NextResponse,
  input: Omit<PortalSession, 'exp'>,
  request?: Request
): NextResponse {
  const secure = isSecureContext(request);
  response.cookies.set(PORTAL_SESSION_COOKIE, createSessionToken(input), {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return response;
}

export function clearSessionCookie(response: NextResponse, request?: Request): NextResponse {
  const secure = isSecureContext(request);
  response.cookies.set(PORTAL_SESSION_COOKIE, '', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    partitioned: secure,
    path: '/',
    maxAge: 0,
  });
  return response;
}
