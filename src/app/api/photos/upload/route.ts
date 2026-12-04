import { randomUUID } from 'node:crypto';
import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { ensureBucket, getSupabaseAdmin } from '@/lib/server/portal-state-store';
import {
  MAX_PHOTO_BYTES,
  PHOTO_BUCKET,
  safeSegment,
  sniffImageType,
  uploaderKey,
} from '@/lib/server/photo-storage';
import { canUploadEventPhotos, isZetRole } from '@/lib/profile-privacy';
import { verifySameOrigin } from '@/lib/server/security-guards';

/**
 * POST /api/photos/upload (multipart form: file, kind = profile | event, profileId?)
 * - Must be signed in.
 * - Profile photos: your own profile (ZET may set anyone's).
 * - Event photos: ZET, Zone Board / Pillars, and Presenting / Event Teams only.
 * Files are stored in a PRIVATE bucket and can only be viewed via /api/photos/view.
 */
export async function POST(request: Request) {
  await connection();
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin photo uploads are not allowed.' },
      { status: 403 }
    );
  }
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: 'Please sign in again to upload photos.' },
      { status: 401 }
    );
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: 'Photo storage is not connected yet (Supabase).' },
      { status: 503 }
    );
  }

  try {
    const form = await request.formData();
    const file = form.get('file');
    const kind = String(form.get('kind') ?? '');
    const targetProfileId = String(form.get('profileId') ?? session.profileId);

    if (!(file instanceof Blob)) {
      return NextResponse.json({ ok: false, error: 'No photo was attached.' }, { status: 400 });
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Photo is too large (max 6 MB).' },
        { status: 413 }
      );
    }

    let folder: string;
    if (kind === 'profile') {
      if (targetProfileId !== session.profileId && !isZetRole(session.role)) {
        return NextResponse.json(
          { ok: false, error: 'You can only change your own profile picture.' },
          { status: 403 }
        );
      }
      folder = `profiles/${safeSegment(targetProfileId)}`;
    } else if (kind === 'event') {
      if (!canUploadEventPhotos(session.role)) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Only ZET, Zone Board / Pillars, and Event Teams can upload event photos.',
          },
          { status: 403 }
        );
      }
      folder = `events/${uploaderKey(session.email)}`;
    } else {
      return NextResponse.json({ ok: false, error: 'Unknown photo type.' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffImageType(bytes);
    if (!type) {
      return NextResponse.json(
        { ok: false, error: 'Only JPG, PNG, or WebP images are allowed.' },
        { status: 415 }
      );
    }

    if (!(await ensureBucket(supabase, PHOTO_BUCKET))) {
      return NextResponse.json(
        { ok: false, error: 'Unable to prepare private photo storage.' },
        { status: 500 }
      );
    }

    const path = `${folder}/${randomUUID().replace(/-/g, '')}.${type.ext}`;
    const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, bytes, {
      contentType: type.mime,
      upsert: false,
      cacheControl: '3600',
    });
    if (error) {
      return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, path });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500 }
    );
  }
}
