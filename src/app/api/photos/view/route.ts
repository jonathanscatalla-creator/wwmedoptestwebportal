import { connection, NextResponse } from 'next/server';
import {
  canViewPhoto,
  isConfidentialFinancialPath,
  isSafePhotoPath,
  mimeForPath,
  readPrivatePhoto,
  resolvePhotoCaller,
} from '@/lib/server/photo-storage';

/**
 * GET /api/photos/view?path=...
 * Streams a private photo or receipt ONLY to authenticated and role-authorized callers.
 * - `finance_receipts/*`: Strictly Pillar 4 Finance & ZET only (HTTP 403 for Pillars 1–3 & members).
 * - `zet_anon_gifts/*`: Strictly ZET & authoring donor only (HTTP 403 for Finance & Pillars 1–3).
 * - `named_gifts/*`: Finance, ZET, & authoring donor only.
 */
export async function GET(request: Request) {
  await connection();
  const caller = await resolvePhotoCaller(request);
  if (!caller) {
    return new NextResponse('Sign in required', { status: 401 });
  }

  const path = new URL(request.url).searchParams.get('path') ?? '';
  if (!isSafePhotoPath(path)) {
    return new NextResponse('Invalid file path', { status: 400 });
  }

  if (!canViewPhoto(caller, path)) {
    return new NextResponse('Access restricted under WWME privacy & RA 10173 guardrails', {
      status: 403,
    });
  }

  const bytes = await readPrivatePhoto(path);
  if (!bytes) {
    return new NextResponse('Not found', { status: 404 });
  }

  const contentType = mimeForPath(path);
  const isConfidential = isConfidentialFinancialPath(path);
  const headers: Record<string, string> = {
    'Content-Type': contentType,
    'Cache-Control': isConfidential ? 'private, no-store, max-age=0' : 'private, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  };

  if (contentType === 'application/pdf') {
    headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
  }

  return new NextResponse(Buffer.from(bytes), {
    status: 200,
    headers,
  });
}
