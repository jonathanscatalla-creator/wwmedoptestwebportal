'use client';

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

  if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type) && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name)) {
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
  const res = await fetch('/api/photos/upload', { method: 'POST', body: form });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; path?: string; error?: string };
  if (!res.ok || !data.ok || !data.path) {
    throw new Error(data.error ?? 'Upload failed. Please try again.');
  }
  return data.path;
}

export async function deletePortalPhoto(path: string): Promise<void> {
  const res = await fetch('/api/photos/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path }),
  });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
  if (!res.ok || !data.ok) throw new Error(data.error ?? 'Unable to delete photo.');
}
