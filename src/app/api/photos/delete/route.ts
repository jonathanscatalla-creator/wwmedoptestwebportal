import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { getSupabaseAdmin } from '@/lib/server/portal-state-store';
import { canDeletePhoto, isSafePhotoPath, PHOTO_BUCKET } from '@/lib/server/photo-storage';
import { verifySameOrigin } from '@/lib/server/security-guards';

/** POST /api/photos/delete { path } — owner/uploader or ZET only. */
export async function POST(request: Request) {
  await connection();
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin photo deletions are not allowed.' },
      { status: 403 }
    );
  }
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Please sign in again.' }, { status: 401 });
  }
  try {
    const { path } = (await request.json()) as { path?: string };
    if (!path || !isSafePhotoPath(path)) {
      return NextResponse.json({ ok: false, error: 'Invalid photo.' }, { status: 400 });
    }
    if (!canDeletePhoto(session, path)) {
      return NextResponse.json(
        { ok: false, error: 'You do not have permission to delete this photo.' },
        { status: 403 }
      );
    }
    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return NextResponse.json({ ok: false, error: 'Photo storage not connected.' }, { status: 503 });
    }
    const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }
}
