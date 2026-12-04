import { createHash } from 'node:crypto';
import type { PortalSession } from '@/lib/server/portal-session';
import { canUploadEventPhotos, isZetRole } from '@/lib/profile-privacy';

/** Private (never public) Supabase Storage bucket for member & event photos. */
export const PHOTO_BUCKET = 'wwme-dop-member-photos';
export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;

const SAFE_PATH = /^(profiles|events)\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.(jpg|png|webp)$/;

export function isSafePhotoPath(path: string): boolean {
  return SAFE_PATH.test(path) && !path.includes('..');
}

export function uploaderKey(email: string): string {
  return createHash('sha256').update(`wwme-photo|${email.trim().toLowerCase()}`).digest('hex').slice(0, 16);
}

export function safeSegment(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64) || 'x';
}

/** Detects the real image type from the file's first bytes (ignores the claimed type). */
export function sniffImageType(bytes: Uint8Array): { ext: 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    bytes.length > 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    bytes.length > 12 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === 'RIFF' &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

export function mimeForPath(path: string): string {
  if (path.endsWith('.png')) return 'image/png';
  if (path.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

/** Profile photos: owner or ZET. Event photos: uploader or ZET. */
export function canDeletePhoto(session: PortalSession, path: string): boolean {
  if (isZetRole(session.role)) return true;
  const [kind, owner] = path.split('/');
  if (kind === 'profiles') return owner === safeSegment(session.profileId);
  if (kind === 'events') return owner === uploaderKey(session.email) && canUploadEventPhotos(session.role);
  return false;
}
