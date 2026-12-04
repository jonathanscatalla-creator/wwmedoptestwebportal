import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { getSupabaseAdmin } from '@/lib/server/portal-state-store';
import { isSafePhotoPath, mimeForPath, PHOTO_BUCKET } from '@/lib/server/photo-storage';

/**
 * GET /api/photos/view?path=...
 * Streams a private photo ONLY to signed-in members. A copied link opened by
 * someone who is not signed in simply returns 401.
 */
export async function GET(request: Request) {
  await connection();
  const session = getSessionFromRequest(request);
  if (!session) {
    return new NextResponse('Sign in required', { status: 401 });
  }

  const path = new URL(request.url).searchParams.get('path') ?? '';
  if (!isSafePhotoPath(path)) {
    return new NextResponse('Invalid photo', { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) return new NextResponse('Photo storage not connected', { status: 503 });

  const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(path);
  if (error || !data) return new NextResponse('Not found', { status: 404 });

  return new NextResponse(await data.arrayBuffer(), {
    status: 200,
    headers: {
      'Content-Type': mimeForPath(path),
      // Cached only in this member's own browser, never by shared caches / CDN
      'Cache-Control': 'private, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    },
  });
}
