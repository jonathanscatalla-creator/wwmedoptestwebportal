import { createHash } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import type { PortalSession } from '@/lib/server/portal-session';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { ensureBucket, getSupabaseAdmin } from '@/lib/server/portal-state-store';
import { verifyFirebaseIdTokenFromRequest } from '@/lib/google-sheets-server';
import { canUploadEventPhotos, isZetRole } from '@/lib/profile-privacy';
import firebaseConfig from '../../../firebase-applet-config.json';

/** Private (never public) Supabase Storage bucket for member, event & finance files. */
export const PHOTO_BUCKET = 'wwme-dop-member-photos';
export const MAX_PHOTO_BYTES = 6 * 1024 * 1024;

export type PhotoUploadKind =
  | 'profile'
  | 'event'
  | 'finance_receipt'
  | 'anonymous_gift_proof'
  | 'named_gift_proof';

export interface PhotoCaller {
  email: string;
  role: string;
  profileId: string;
  uid?: string;
}

const FINANCE_ROLES = new Set([
  'pillar_structure_finance',
  'pillar_structure',
  'zet_couple',
  'zet_priest',
]);

const BOOTSTRAPPED_ZET_EMAILS = new Set([
  'jonathan.s.catalla@gmail.com',
  'jonathanedenwwmedop@gmail.com',
]);

const SAFE_PATH =
  /^(profiles|events|finance_receipts|zet_anon_gifts|named_gifts)\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\.(jpg|png|webp|pdf)$/;

const IMAGE_ONLY_PREFIXES = new Set(['profiles', 'events']);

export function isFinanceOrZetRole(role: string): boolean {
  return FINANCE_ROLES.has(role);
}

export function isSafePhotoPath(filePath: string): boolean {
  if (!SAFE_PATH.test(filePath) || filePath.includes('..') || filePath.includes('\\')) {
    return false;
  }
  const [prefix] = filePath.split('/');
  if (IMAGE_ONLY_PREFIXES.has(prefix) && filePath.endsWith('.pdf')) {
    return false;
  }
  return true;
}

export function isConfidentialFinancialPath(filePath: string): boolean {
  return (
    filePath.startsWith('finance_receipts/') ||
    filePath.startsWith('zet_anon_gifts/') ||
    filePath.startsWith('named_gifts/')
  );
}

export function uploaderKey(email: string): string {
  return createHash('sha256')
    .update(`wwme-photo|${email.trim().toLowerCase()}`)
    .digest('hex')
    .slice(0, 16);
}

export function safeSegment(raw: string): string {
  return raw.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 64) || 'x';
}

/** Detects the real image/PDF type from magic bytes (never trusts client MIME or extension). */
export function sniffImageType(
  bytes: Uint8Array,
  allowPdf = false
): { ext: 'jpg' | 'png' | 'webp' | 'pdf'; mime: string } | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    bytes.length > 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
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
  if (
    allowPdf &&
    bytes.length > 5 &&
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d // -
  ) {
    return { ext: 'pdf', mime: 'application/pdf' };
  }
  return null;
}

export function mimeForPath(filePath: string): string {
  if (filePath.endsWith('.png')) return 'image/png';
  if (filePath.endsWith('.webp')) return 'image/webp';
  if (filePath.endsWith('.pdf')) return 'application/pdf';
  return 'image/jpeg';
}

/**
 * Resolves the authenticated caller from either:
 *  1. Verified HTTP-only portal cookie session, OR
 *  2. Verified Firebase ID token (`x-firebase-id-token` header), looking up the
 *     authoritative role from Firestore `/portalUsers/{uid}` with the caller's own token.
 * Never trusts client-supplied role headers.
 */
export async function resolvePhotoCaller(request: Request): Promise<PhotoCaller | null> {
  const session: PortalSession | null = getSessionFromRequest(request);
  if (session) {
    return {
      email: session.email.toLowerCase(),
      role: session.role,
      profileId: session.profileId,
    };
  }

  const firebaseUser = await verifyFirebaseIdTokenFromRequest(request);
  if (!firebaseUser) return null;

  const emailLower = firebaseUser.email.toLowerCase();
  if (BOOTSTRAPPED_ZET_EMAILS.has(emailLower)) {
    return {
      email: emailLower,
      role: 'zet_couple',
      profileId: 'cp-master-zet',
      uid: firebaseUser.uid,
    };
  }

  // Look up authoritative role from Firestore `/portalUsers/{uid}` using caller's own ID token
  const idToken = request.headers.get('x-firebase-id-token')?.trim() ?? '';
  const projectId = (firebaseConfig as { projectId?: string }).projectId;
  const databaseId =
    (firebaseConfig as { firestoreDatabaseId?: string }).firestoreDatabaseId || '(default)';

  let role = 'encountered_member';
  let profileId = firebaseUser.uid;

  if (projectId && idToken) {
    try {
      const safeUid = safeSegment(firebaseUser.uid);
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/${encodeURIComponent(databaseId)}/documents/portalUsers/${encodeURIComponent(
        safeUid
      )}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: { Authorization: `Bearer ${idToken}` },
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const doc = (await res.json()) as {
          fields?: {
            role?: { stringValue?: string };
            status?: { stringValue?: string };
            profileId?: { stringValue?: string };
          };
        };
        const status = doc.fields?.status?.stringValue;
        const storedRole = doc.fields?.role?.stringValue;
        const storedProfileId = doc.fields?.profileId?.stringValue;
        if (status === 'active' && storedRole) {
          role = storedRole;
        }
        if (storedProfileId) {
          profileId = storedProfileId;
        }
      }
    } catch {
      // Fail closed to encountered_member if Firestore lookup is unreachable
    }
  }

  return {
    email: emailLower,
    role,
    profileId,
    uid: firebaseUser.uid,
  };
}

/**
 * STRICT RA 10173 & ANONYMOUS GIFT ACCESS MATRIX (VIEW):
 * - `finance_receipts/*`: STRICTLY Pillar 4 Finance (`pillar_structure_finance`, `pillar_structure`) & ZET ONLY.
 *   Pillars 1, 2, 3, Presenting Teams, and general members are denied (403).
 * - `zet_anon_gifts/*`: STRICTLY ZET (`zet_couple`, `zet_priest`) or the uploading donor ONLY.
 *   Pillar 4 Finance and Pillars 1–3 are explicitly DENIED (403).
 * - `named_gifts/*`: Finance, ZET, or the uploading donor ONLY.
 * - `profiles/*` & `events/*`: Any authenticated member.
 */
export function canViewPhoto(caller: PhotoCaller, filePath: string): boolean {
  const [kind, owner] = filePath.split('/');
  if (kind === 'finance_receipts') {
    return isFinanceOrZetRole(caller.role);
  }
  if (kind === 'zet_anon_gifts') {
    // STRICT ZET-ONLY RULE: Finance can NEVER view anonymous gift transfer screenshots!
    return isZetRole(caller.role) || owner === uploaderKey(caller.email);
  }
  if (kind === 'named_gifts') {
    return isFinanceOrZetRole(caller.role) || owner === uploaderKey(caller.email);
  }
  if (kind === 'profiles' || kind === 'events') {
    return true;
  }
  return false;
}

/**
 * STRICT ACCESS MATRIX (DELETE):
 * - `finance_receipts/*`: Pillar 4 Finance & ZET ONLY.
 * - `zet_anon_gifts/*`: ZET or uploading donor ONLY (never Finance).
 * - `named_gifts/*`: Finance, ZET, or uploading donor ONLY.
 * - `profiles/*`: owner or ZET.
 * - `events/*`: uploader (with event upload rights) or ZET.
 */
export function canDeletePhoto(caller: PhotoCaller, filePath: string): boolean {
  const [kind, owner] = filePath.split('/');
  if (kind === 'finance_receipts') {
    return isFinanceOrZetRole(caller.role);
  }
  if (kind === 'zet_anon_gifts') {
    return isZetRole(caller.role) || owner === uploaderKey(caller.email);
  }
  if (kind === 'named_gifts') {
    return isFinanceOrZetRole(caller.role) || owner === uploaderKey(caller.email);
  }
  if (isZetRole(caller.role)) return true;
  if (kind === 'profiles') return owner === safeSegment(caller.profileId);
  if (kind === 'events') {
    return owner === uploaderKey(caller.email) && canUploadEventPhotos(caller.role);
  }
  return false;
}

/* ────────── Private Storage Layer (Supabase Private Bucket + Confined Local Vault Fallback) ────────── */

const PRIVATE_VAULT_BASE_DIR = resolve(join(tmpdir(), 'wwme-dop-private-vault'));

function resolveConfinedVaultPath(relativePath: string): string {
  if (!isSafePhotoPath(relativePath)) {
    throw new Error('Invalid storage path.');
  }
  const resolved = resolve(PRIVATE_VAULT_BASE_DIR, relativePath);
  if (!resolved.startsWith(PRIVATE_VAULT_BASE_DIR + sep)) {
    throw new Error('Path escapes private vault boundary.');
  }
  return resolved;
}

export async function storePrivatePhoto(
  relativePath: string,
  bytes: Uint8Array,
  contentType: string
): Promise<{ ok: boolean; storage: 'supabase' | 'local_vault'; error?: string }> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      if (await ensureBucket(supabase, PHOTO_BUCKET)) {
        const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(relativePath, bytes, {
          contentType,
          upsert: false,
          cacheControl: '3600',
        });
        if (!error) {
          return { ok: true, storage: 'supabase' };
        }
      }
    } catch {
      // Fall through to confined server vault when Supabase Storage is unreachable
    }
  }

  try {
    const diskPath = resolveConfinedVaultPath(relativePath);
    await mkdir(dirname(diskPath), { recursive: true });
    await writeFile(diskPath, bytes, { mode: 0o600 });
    return { ok: true, storage: 'local_vault' };
  } catch (err) {
    return {
      ok: false,
      storage: 'local_vault',
      error: err instanceof Error ? err.message : 'Unable to save private file.',
    };
  }
}

export async function readPrivatePhoto(relativePath: string): Promise<Uint8Array | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { data, error } = await supabase.storage.from(PHOTO_BUCKET).download(relativePath);
      if (!error && data) {
        return new Uint8Array(await data.arrayBuffer());
      }
    } catch {
      // Fall through to local vault
    }
  }

  try {
    const diskPath = resolveConfinedVaultPath(relativePath);
    const buf = await readFile(diskPath);
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

export async function removePrivatePhoto(
  relativePath: string
): Promise<{ ok: boolean; error?: string }> {
  let removedRemote = false;
  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { error } = await supabase.storage.from(PHOTO_BUCKET).remove([relativePath]);
      if (!error) removedRemote = true;
    } catch {
      // Ignore and attempt local removal
    }
  }

  try {
    const diskPath = resolveConfinedVaultPath(relativePath);
    await unlink(diskPath);
    return { ok: true };
  } catch {
    // If file existed only on Supabase or was already cleaned up, succeed cleanly
    return { ok: true, error: removedRemote ? undefined : undefined };
  }
}
