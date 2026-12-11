import { randomUUID } from 'node:crypto';
import { connection, NextResponse } from 'next/server';
import {
  isFinanceOrZetRole,
  MAX_PHOTO_BYTES,
  resolvePhotoCaller,
  safeSegment,
  sniffImageType,
  storePrivatePhoto,
  uploaderKey,
} from '@/lib/server/photo-storage';
import { canUploadEventPhotos, isZetRole } from '@/lib/profile-privacy';
import { verifySameOrigin } from '@/lib/server/security-guards';

/**
 * POST /api/photos/upload
 * Multipart form: file, kind = profile | event | finance_receipt | anonymous_gift_proof | named_gift_proof, profileId?
 *
 * Security & RA 10173 Guardrails:
 * - Same-origin verified; caller authenticated via portal session OR Firebase ID token.
 * - `finance_receipt`: strictly Pillar 4 Finance & ZET only (never exposed to Pillars 1–3 or members).
 * - `anonymous_gift_proof`: stored in `zet_anon_gifts/` — strictly ZET & authoring donor only (never viewable by Finance).
 * - `named_gift_proof`: stored in `named_gifts/` — strictly Finance, ZET, & authoring donor only.
 * - Magic-byte verified (JPG, PNG, WebP; plus PDF for financial receipts & gift proofs).
 */
export async function POST(request: Request) {
  await connection();
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin photo uploads are not allowed.' },
      { status: 403 }
    );
  }

  const caller = await resolvePhotoCaller(request);
  if (!caller) {
    return NextResponse.json(
      { ok: false, error: 'Please sign in again to upload files.' },
      { status: 401 }
    );
  }

  try {
    const form = await request.formData();
    const file = form.get('file');
    const kind = String(form.get('kind') ?? '');
    const targetProfileId = String(form.get('profileId') ?? caller.profileId);

    if (!(file instanceof Blob)) {
      return NextResponse.json({ ok: false, error: 'No file was attached.' }, { status: 400 });
    }
    if (file.size === 0) {
      return NextResponse.json({ ok: false, error: 'Attached file is empty.' }, { status: 400 });
    }
    if (file.size > MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'File is too large (max 6 MB).' },
        { status: 413 }
      );
    }

    let folder: string;
    let allowPdf = false;

    if (kind === 'profile') {
      if (targetProfileId !== caller.profileId && !isZetRole(caller.role)) {
        return NextResponse.json(
          { ok: false, error: 'You can only change your own profile picture.' },
          { status: 403 }
        );
      }
      folder = `profiles/${safeSegment(targetProfileId)}`;
    } else if (kind === 'event') {
      if (!canUploadEventPhotos(caller.role)) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Only ZET, Zone Board / Pillars, and Event Teams can upload event photos.',
          },
          { status: 403 }
        );
      }
      folder = `events/${uploaderKey(caller.email)}`;
    } else if (kind === 'finance_receipt') {
      if (!isFinanceOrZetRole(caller.role)) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Only Pillar 4 (Finance) and ZET are authorized to upload financial receipts or transfer screenshots.',
          },
          { status: 403 }
        );
      }
      folder = `finance_receipts/${uploaderKey(caller.email)}`;
      allowPdf = true;
    } else if (kind === 'anonymous_gift_proof') {
      // Any verified signed-in donor may attach proof of an anonymous gift;
      // stored strictly under `zet_anon_gifts/` so Finance can NEVER read it.
      folder = `zet_anon_gifts/${uploaderKey(caller.email)}`;
      allowPdf = true;
    } else if (kind === 'named_gift_proof') {
      folder = `named_gifts/${uploaderKey(caller.email)}`;
      allowPdf = true;
    } else {
      return NextResponse.json({ ok: false, error: 'Unknown upload type.' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniffImageType(bytes, allowPdf);
    if (!type) {
      return NextResponse.json(
        {
          ok: false,
          error: allowPdf
            ? 'Only JPG, PNG, WebP images or PDF receipts are allowed.'
            : 'Only JPG, PNG, or WebP images are allowed.',
        },
        { status: 415 }
      );
    }

    const path = `${folder}/${randomUUID().replace(/-/g, '')}.${type.ext}`;
    const stored = await storePrivatePhoto(path, bytes, type.mime);
    if (!stored.ok) {
      return NextResponse.json(
        { ok: false, error: stored.error || 'Unable to store private file.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      path,
      mimeType: type.mime,
      sizeBytes: bytes.byteLength,
      storage: stored.storage,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Upload failed.' },
      { status: 500 }
    );
  }
}
