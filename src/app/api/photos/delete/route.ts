import { connection, NextResponse } from 'next/server';
import {
  canDeletePhoto,
  isSafePhotoPath,
  removePrivatePhoto,
  resolvePhotoCaller,
} from '@/lib/server/photo-storage';
import { verifySameOrigin } from '@/lib/server/security-guards';

/**
 * POST /api/photos/delete { path }
 * Strictly verifies same-origin, authentication, and path-prefix RBAC:
 * - `finance_receipts/*`: Pillar 4 Finance & ZET only
 * - `zet_anon_gifts/*`: ZET or uploading donor only (never Finance)
 * - `named_gifts/*`: Finance, ZET, or uploading donor only
 * - `profiles/*` & `events/*`: owner/uploader or ZET
 */
export async function POST(request: Request) {
  await connection();
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin file deletions are not allowed.' },
      { status: 403 }
    );
  }
  const caller = await resolvePhotoCaller(request);
  if (!caller) {
    return NextResponse.json({ ok: false, error: 'Please sign in again.' }, { status: 401 });
  }
  try {
    const { path } = (await request.json()) as { path?: string };
    if (!path || !isSafePhotoPath(path)) {
      return NextResponse.json({ ok: false, error: 'Invalid file path.' }, { status: 400 });
    }
    if (!canDeletePhoto(caller, path)) {
      return NextResponse.json(
        { ok: false, error: 'You do not have permission to delete this file.' },
        { status: 403 }
      );
    }
    const res = await removePrivatePhoto(path);
    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: res.error || 'Unable to delete file.' },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request.' }, { status: 400 });
  }
}
