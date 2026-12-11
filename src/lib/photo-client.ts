'use client';

import { auth } from '@/lib/firebase';
import type { FinanceReceiptAttachment } from '@/types/communio';

async function getOptionalFirebaseAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {};
  try {
    const currentUser = auth.currentUser;
    if (currentUser) {
      const idToken = await currentUser.getIdToken();
      if (idToken) {
        headers['x-firebase-id-token'] = idToken;
      }
    }
  } catch {
    // Fall back gracefully to portal cookie session
  }
  return headers;
}

/**
 * Shrinks a phone photo in the browser before upload and re-encodes it as a
 * clean JPEG. Re-drawing on a canvas removes ALL hidden metadata (EXIF),
 * including GPS location, camera details and timestamps.
 */
export async function compressAndStripImage(
  file: File,
  opts: { maxDimension?: number; quality?: number } = {}
): Promise<Blob> {
  const maxDimension = opts.maxDimension ?? 1600;
  const quality = opts.quality ?? 0.82;

  if (
    !/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) &&
    !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)
  ) {
    throw new Error('Please choose a JPG, PNG, or WebP photo.');
  }

  let bitmap: ImageBitmap;
  try {
    // 'from-image' keeps phone photos upright before metadata is discarded
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('This photo format could not be read. Please choose a JPG or PNG photo.');
  }

  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Your browser could not process this photo.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', quality)
  );
  if (!blob) throw new Error('Your browser could not process this photo.');
  return blob;
}

export async function uploadPortalPhoto(
  file: File,
  kind: 'profile' | 'event',
  profileId?: string
): Promise<string> {
  const blob = await compressAndStripImage(file, kind === 'profile' ? { maxDimension: 800 } : {});
  const form = new FormData();
  form.append('file', blob, 'photo.jpg');
  form.append('kind', kind);
  if (profileId) form.append('profileId', profileId);
  const authHeaders = await getOptionalFirebaseAuthHeaders();
  const res = await fetch('/api/photos/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: authHeaders,
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    path?: string;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.path) {
    throw new Error(data.error ?? 'Upload failed. Please try again.');
  }
  return data.path;
}

export type FinancialAttachmentUploadKind =
  | 'finance_receipt'
  | 'anonymous_gift_proof'
  | 'named_gift_proof';

/**
 * Uploads a receipt photo, GCash/bank transfer screenshot, or PDF receipt
 * via the portal's existing server-side `/api/photos/upload` route.
 * Images are EXIF-stripped (GPS & camera metadata removed) at crisp 1800px resolution
 * so reference numbers stay readable; PDFs are uploaded directly (max 6 MB).
 */
export async function uploadFinanceReceipt(
  file: File,
  kind: FinancialAttachmentUploadKind,
  uploadedByName: string,
  caption?: string
): Promise<FinanceReceiptAttachment> {
  const isPdf =
    file.type === 'application/pdf' || /\.pdf$/i.test(file.name);

  let uploadBlob: Blob;
  let uploadName: string;
  let expectedMime: FinanceReceiptAttachment['mimeType'];

  if (isPdf) {
    if (file.size > 6 * 1024 * 1024) {
      throw new Error('PDF receipt is too large (max 6 MB).');
    }
    uploadBlob = file;
    uploadName = file.name || 'receipt.pdf';
    expectedMime = 'application/pdf';
  } else {
    // Strip EXIF/GPS metadata while preserving crisp legibility for GCash/bank Ref #s
    uploadBlob = await compressAndStripImage(file, { maxDimension: 1800, quality: 0.86 });
    uploadName = file.name || 'receipt.jpg';
    expectedMime = 'image/jpeg';
  }

  const form = new FormData();
  form.append('file', uploadBlob, isPdf ? 'receipt.pdf' : 'receipt.jpg');
  form.append('kind', kind);

  const authHeaders = await getOptionalFirebaseAuthHeaders();
  const res = await fetch('/api/photos/upload', {
    method: 'POST',
    credentials: 'same-origin',
    headers: authHeaders,
    body: form,
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    path?: string;
    mimeType?: FinanceReceiptAttachment['mimeType'];
    sizeBytes?: number;
    error?: string;
  };
  if (!res.ok || !data.ok || !data.path) {
    throw new Error(data.error ?? 'Unable to upload receipt. Please try again.');
  }

  return {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    path: data.path,
    fileName: uploadName.slice(0, 120),
    mimeType: data.mimeType ?? expectedMime,
    sizeBytes: data.sizeBytes ?? uploadBlob.size,
    uploadedAt: new Date().toISOString(),
    uploadedByName: uploadedByName.trim() || 'Finance Couple',
    caption: caption?.trim() || undefined,
  };
}

/**
 * Fetches a protected receipt/screenshot via `/api/photos/view` with Firebase ID token
 * or portal session credentials (never putting tokens in URL query parameters).
 * Caller must revoke the returned `objectUrl` via `URL.revokeObjectURL` on unmount.
 */
export async function fetchProtectedReceiptBlobUrl(
  path: string
): Promise<{ objectUrl: string; mimeType: string }> {
  const authHeaders = await getOptionalFirebaseAuthHeaders();
  const res = await fetch(`/api/photos/view?path=${encodeURIComponent(path)}`, {
    method: 'GET',
    credentials: 'same-origin',
    headers: authHeaders,
  });
  if (res.status === 401) {
    throw new Error('Please sign in again to view this protected receipt.');
  }
  if (res.status === 403) {
    throw new Error('Access restricted: only authorized stewards can view this file.');
  }
  if (!res.ok) {
    throw new Error('Unable to load receipt image.');
  }
  const blob = await res.blob();
  return {
    objectUrl: URL.createObjectURL(blob),
    mimeType: res.headers.get('Content-Type') || blob.type || 'image/jpeg',
  };
}

export async function deletePortalPhoto(path: string): Promise<void> {
  const authHeaders = await getOptionalFirebaseAuthHeaders();
  const res = await fetch('/api/photos/delete', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    body: JSON.stringify({ path }),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok || !data.ok) throw new Error(data.error ?? 'Unable to delete file.');
}
