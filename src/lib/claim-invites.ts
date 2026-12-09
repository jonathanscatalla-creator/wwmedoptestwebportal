'use client';

import type { User } from 'firebase/auth';
import {
  Timestamp,
  doc,
  getDoc,
  runTransaction,
  serverTimestamp,
  setDoc,
  type DocumentData,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  clampString,
  db,
  handleFirestoreError,
  sanitizeFirestoreId,
} from '@/lib/firebase';
import { ensurePortalUserRecord } from '@/lib/firebase-sync';
import type {
  ClaimInviteAdminMeta,
  ClaimInviteStatus,
  CommunityProfile,
} from '@/types/communio';

export const CLAIM_INVITE_TTL_DAYS = 7;
const RAW_CLAIM_TOKEN_REGEX = /^[a-f0-9]{64}$/;

export function isValidRawClaimToken(rawToken: string): boolean {
  return RAW_CLAIM_TOKEN_REGEX.test(rawToken.trim().toLowerCase());
}

export function generateRawClaimToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function sha256Hex(rawToken: string): Promise<string> {
  const normalized = rawToken.trim().toLowerCase();
  const data = new TextEncoder().encode(normalized);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'object' && val !== null && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function toOptionalIsoString(val: unknown): string | undefined {
  if (!val) return undefined;
  return toIsoString(val);
}

/**
 * Ensures the non-PII placeholder document exists in `/communityProfiles/{profileId}`
 * before leadership generates a 1-to-1 claim invite targeting it.
 */
export async function ensureUnclaimedPlaceholderInFirestore(
  profile: CommunityProfile
): Promise<string> {
  const safeProfileId = sanitizeFirestoreId(profile.id, 'cp');
  const publicPath = `communityProfiles/${safeProfileId}`;
  const publicRef = doc(db, 'communityProfiles', safeProfileId);

  let snap;
  try {
    snap = await getDoc(publicRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  if (snap.exists()) {
    return safeProfileId;
  }

  const approvalStatus =
    profile.approvalStatus === 'pending_review' || profile.approvalStatus === 'rejected'
      ? profile.approvalStatus
      : 'approved';

  const payload: Record<string, unknown> = {
    id: safeProfileId,
    ownerUid: '',
    entityType: profile.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple',
    displayName: clampString(profile.displayName || 'WWME Member', BLUEPRINT_LIMITS.profileDisplayName),
    homeParish: clampString(profile.homeParish || '', BLUEPRINT_LIMITS.homeParish),
    memberStatus: clampString(profile.memberStatus || 'active', BLUEPRINT_LIMITS.memberStatus),
    approvalStatus,
    isClaimed: false,
    claimedByUid: null,
    claimedAt: null,
    directoryOptIn: profile.directoryOptIn !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (typeof profile.batchNumber === 'number' && Number.isFinite(profile.batchNumber)) {
    payload.batchNumber = Math.max(0, Math.min(9999, Math.round(profile.batchNumber)));
  }
  if (profile.loveCircleId) {
    payload.loveCircleId = clampString(profile.loveCircleId, BLUEPRINT_LIMITS.id);
  }

  try {
    await setDoc(publicRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, publicPath);
  }

  return safeProfileId;
}

/**
 * Loads leadership-only claim invite status from `/communityProfiles/{profileId}/adminMeta/claimInvite`.
 */
export async function getClaimInviteAdminMeta(
  profileId: string
): Promise<ClaimInviteAdminMeta | null> {
  const safeProfileId = sanitizeFirestoreId(profileId, 'cp');
  const path = `communityProfiles/${safeProfileId}/adminMeta/claimInvite`;
  const ref = doc(db, 'communityProfiles', safeProfileId, 'adminMeta', 'claimInvite');

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    const data = snap.data() as DocumentData;
    return {
      profileId: String(data.profileId ?? safeProfileId),
      activeInviteId: String(data.activeInviteId ?? ''),
      status: (data.status as ClaimInviteStatus) ?? 'pending',
      expiresAt: toIsoString(data.expiresAt),
      issuedByUid: String(data.issuedByUid ?? ''),
      issuedByName: String(data.issuedByName ?? 'WWME Leadership'),
      issuedAt: toIsoString(data.issuedAt),
      revokedByUid: data.revokedByUid ? String(data.revokedByUid) : undefined,
      revokedAt: toOptionalIsoString(data.revokedAt),
      updatedAt: toIsoString(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export interface CreateClaimInviteResult {
  inviteUrl: string;
  rawToken: string;
  inviteId: string;
  expiresAt: string;
  adminMeta: ClaimInviteAdminMeta;
}

/**
 * Generates a 1-to-1, single-use, 7-day expiring claim link for an unclaimed placeholder.
 * Automatically revokes any prior pending invite stored in `adminMeta/claimInvite`.
 * Only permitted in Firestore rules for ZET and Structure Secretariat.
 */
export async function createProfileClaimInvite(params: {
  profile: CommunityProfile;
  issuedByUid: string;
  issuedByName: string;
  origin?: string;
}): Promise<CreateClaimInviteResult> {
  const safeProfileId = await ensureUnclaimedPlaceholderInFirestore(params.profile);
  const safeIssuerUid = sanitizeFirestoreId(params.issuedByUid, 'usr');
  const safeIssuerName = clampString(
    params.issuedByName || 'WWME DOP Leadership',
    BLUEPRINT_LIMITS.displayName
  );

  const rawToken = generateRawClaimToken();
  const tokenHash = await sha256Hex(rawToken);

  // Keep a 5-minute buffer inside the 7-day server cap so minor client clock skew never fails `<= request.time + 7d`.
  const expiresAtDate = new Date(
    Date.now() + (CLAIM_INVITE_TTL_DAYS * 24 * 60 - 5) * 60 * 1000
  );
  const expiresAtTs = Timestamp.fromDate(expiresAtDate);

  const profileRef = doc(db, 'communityProfiles', safeProfileId);
  const adminMetaRef = doc(db, 'communityProfiles', safeProfileId, 'adminMeta', 'claimInvite');
  const newInviteRef = doc(db, 'profileClaimInvites', tokenHash);

  try {
    await runTransaction(db, async (tx) => {
      const profileSnap = await tx.get(profileRef);
      if (!profileSnap.exists()) {
        throw new Error('Target directory profile does not exist in Firestore.');
      }
      const pData = profileSnap.data() as DocumentData;
      if (pData.isClaimed === true || (typeof pData.claimedByUid === 'string' && pData.claimedByUid.length > 0)) {
        throw new Error('This profile has already been claimed.');
      }

      const metaSnap = await tx.get(adminMetaRef);
      if (metaSnap.exists()) {
        const metaData = metaSnap.data() as DocumentData;
        const oldInviteId = typeof metaData.activeInviteId === 'string' ? metaData.activeInviteId : '';
        if (metaData.status === 'pending' && isValidRawClaimToken(oldInviteId)) {
          const oldInviteRef = doc(db, 'profileClaimInvites', oldInviteId);
          const oldInviteSnap = await tx.get(oldInviteRef);
          if (oldInviteSnap.exists() && oldInviteSnap.data()?.status === 'pending') {
            tx.update(oldInviteRef, {
              status: 'revoked',
              revokedByUid: safeIssuerUid,
              revokedAt: serverTimestamp(),
            });
          }
        }
      }

      tx.set(newInviteRef, {
        id: tokenHash,
        targetProfileId: safeProfileId,
        tokenHash,
        status: 'pending',
        expiresAt: expiresAtTs,
        issuedByUid: safeIssuerUid,
        issuedByName: safeIssuerName,
        issuedAt: serverTimestamp(),
      });

      tx.set(adminMetaRef, {
        profileId: safeProfileId,
        activeInviteId: tokenHash,
        status: 'pending',
        expiresAt: expiresAtTs,
        issuedByUid: safeIssuerUid,
        issuedByName: safeIssuerName,
        issuedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `profileClaimInvites/${tokenHash}`);
  }

  const origin =
    params.origin || (typeof window !== 'undefined' ? window.location.origin : '');
  const inviteUrl = `${origin}/claim?token=${encodeURIComponent(rawToken)}`;
  const nowIso = new Date().toISOString();

  return {
    inviteUrl,
    rawToken,
    inviteId: tokenHash,
    expiresAt: expiresAtDate.toISOString(),
    adminMeta: {
      profileId: safeProfileId,
      activeInviteId: tokenHash,
      status: 'pending',
      expiresAt: expiresAtDate.toISOString(),
      issuedByUid: safeIssuerUid,
      issuedByName: safeIssuerName,
      issuedAt: nowIso,
      updatedAt: nowIso,
    },
  };
}

/**
 * Revokes the active pending claim invite for a profile without issuing a replacement.
 */
export async function revokeProfileClaimInvite(params: {
  profileId: string;
  revokedByUid: string;
}): Promise<ClaimInviteAdminMeta | null> {
  const safeProfileId = sanitizeFirestoreId(params.profileId, 'cp');
  const safeRevokerUid = sanitizeFirestoreId(params.revokedByUid, 'usr');
  const adminMetaRef = doc(db, 'communityProfiles', safeProfileId, 'adminMeta', 'claimInvite');

  let updatedMeta: ClaimInviteAdminMeta | null = null;

  try {
    await runTransaction(db, async (tx) => {
      const metaSnap = await tx.get(adminMetaRef);
      if (!metaSnap.exists()) {
        return;
      }
      const metaData = metaSnap.data() as DocumentData;
      const activeInviteId =
        typeof metaData.activeInviteId === 'string' ? metaData.activeInviteId : '';

      if (isValidRawClaimToken(activeInviteId)) {
        const inviteRef = doc(db, 'profileClaimInvites', activeInviteId);
        const inviteSnap = await tx.get(inviteRef);
        if (inviteSnap.exists() && inviteSnap.data()?.status === 'pending') {
          tx.update(inviteRef, {
            status: 'revoked',
            revokedByUid: safeRevokerUid,
            revokedAt: serverTimestamp(),
          });
        }
      }

      tx.update(adminMetaRef, {
        status: 'revoked',
        revokedByUid: safeRevokerUid,
        revokedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      updatedMeta = {
        profileId: safeProfileId,
        activeInviteId,
        status: 'revoked',
        expiresAt: toIsoString(metaData.expiresAt),
        issuedByUid: String(metaData.issuedByUid ?? ''),
        issuedByName: String(metaData.issuedByName ?? 'WWME Leadership'),
        issuedAt: toIsoString(metaData.issuedAt),
        revokedByUid: safeRevokerUid,
        revokedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `communityProfiles/${safeProfileId}/adminMeta/claimInvite`
    );
  }

  return updatedMeta;
}

export interface ClaimInviteTargetProfileSummary {
  id: string;
  displayName: string;
  homeParish: string;
  weekendDate?: string;
  batchNumber?: number;
  entityType: 'couple' | 'clergy_religious';
}

export type VerifyClaimTokenResult =
  | { status: 'invalid_format' }
  | { status: 'not_found' }
  | {
      status:
        | 'valid'
        | 'claimed'
        | 'claimed_by_self'
        | 'revoked'
        | 'expired'
        | 'profile_already_claimed'
        | 'user_already_has_profile';
      inviteId: string;
      targetProfileId: string;
      issuedByName: string;
      expiresAt: string;
      targetProfile: ClaimInviteTargetProfileSummary | null;
    };

/**
 * Verifies a raw `?token=...` URL parameter for an authenticated Firebase Auth user.
 */
export async function verifyClaimInviteToken(
  rawToken: string,
  callerUid: string
): Promise<VerifyClaimTokenResult> {
  const normalizedToken = rawToken.trim().toLowerCase();
  if (!isValidRawClaimToken(normalizedToken)) {
    return { status: 'invalid_format' };
  }

  const tokenHash = await sha256Hex(normalizedToken);
  const inviteRef = doc(db, 'profileClaimInvites', tokenHash);

  let inviteSnap;
  try {
    inviteSnap = await getDoc(inviteRef);
  } catch {
    return { status: 'not_found' };
  }

  if (!inviteSnap.exists()) {
    return { status: 'not_found' };
  }

  const inv = inviteSnap.data() as DocumentData;
  const targetProfileId = String(inv.targetProfileId ?? '');
  const inviteStatus = String(inv.status ?? 'pending') as ClaimInviteStatus;
  const expiresAtIso = toIsoString(inv.expiresAt);
  const issuedByName = String(inv.issuedByName ?? 'WWME DOP Leadership');

  let targetProfile: ClaimInviteTargetProfileSummary | null = null;
  let profileAlreadyClaimed = false;

  if (targetProfileId) {
    try {
      const profileSnap = await getDoc(doc(db, 'communityProfiles', targetProfileId));
      if (profileSnap.exists()) {
        const p = profileSnap.data() as DocumentData;
        profileAlreadyClaimed =
          p.isClaimed === true || (typeof p.claimedByUid === 'string' && p.claimedByUid.length > 0);
        targetProfile = {
          id: profileSnap.id,
          displayName: String(p.displayName ?? 'WWME Member'),
          homeParish: String(p.homeParish ?? 'Diocese of Parañaque'),
          batchNumber: typeof p.batchNumber === 'number' ? p.batchNumber : undefined,
          entityType: p.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple',
        };
      }
    } catch {
      targetProfile = null;
    }
  }

  if (inviteStatus === 'claimed') {
    return {
      status: inv.claimedByUid === callerUid ? 'claimed_by_self' : 'claimed',
      inviteId: tokenHash,
      targetProfileId,
      issuedByName,
      expiresAt: expiresAtIso,
      targetProfile,
    };
  }

  if (inviteStatus === 'revoked') {
    return {
      status: 'revoked',
      inviteId: tokenHash,
      targetProfileId,
      issuedByName,
      expiresAt: expiresAtIso,
      targetProfile,
    };
  }

  if (new Date(expiresAtIso).getTime() <= Date.now()) {
    return {
      status: 'expired',
      inviteId: tokenHash,
      targetProfileId,
      issuedByName,
      expiresAt: expiresAtIso,
      targetProfile,
    };
  }

  if (profileAlreadyClaimed) {
    return {
      status: 'profile_already_claimed',
      inviteId: tokenHash,
      targetProfileId,
      issuedByName,
      expiresAt: expiresAtIso,
      targetProfile,
    };
  }

  try {
    const safeUid = sanitizeFirestoreId(callerUid, 'usr');
    const userSnap = await getDoc(doc(db, 'portalUsers', safeUid));
    if (userSnap.exists()) {
      const existingProfileId = String(userSnap.data()?.profileId ?? '');
      if (existingProfileId.length > 0) {
        return {
          status: 'user_already_has_profile',
          inviteId: tokenHash,
          targetProfileId,
          issuedByName,
          expiresAt: expiresAtIso,
          targetProfile,
        };
      }
    }
  } catch {
    // Ignore read check failure; transaction will still enforce strictly
  }

  return {
    status: 'valid',
    inviteId: tokenHash,
    targetProfileId,
    issuedByName,
    expiresAt: expiresAtIso,
    targetProfile,
  };
}

export interface RedeemClaimInviteResult {
  targetProfileId: string;
  inviteId: string;
  displayName: string;
  entityType: 'couple' | 'clergy_religious';
}

/**
 * Atomically redeems a valid 7-day single-use invite link across:
 * 1. `/profileClaimInvites/{tokenHash}` (`status: 'claimed'`)
 * 2. `/communityProfiles/{targetProfileId}` (`claimedByUid`, `claimedAt`, `ownerUid`, `isClaimed: true`)
 * 3. `/portalUsers/{uid}` (`profileId: targetProfileId`)
 */
export async function redeemProfileClaimInvite(
  rawToken: string,
  user: User
): Promise<RedeemClaimInviteResult> {
  const normalizedToken = rawToken.trim().toLowerCase();
  if (!isValidRawClaimToken(normalizedToken)) {
    throw new Error('This claim link is invalid or incomplete.');
  }
  if (!user.emailVerified) {
    throw new Error('Please sign in with a verified Google account before claiming.');
  }

  await ensurePortalUserRecord(user);

  const safeUid = sanitizeFirestoreId(user.uid, 'usr');
  const tokenHash = await sha256Hex(normalizedToken);
  const inviteRef = doc(db, 'profileClaimInvites', tokenHash);
  const portalUserRef = doc(db, 'portalUsers', safeUid);

  let redeemedProfileId = '';
  let redeemedDisplayName = 'WWME Member';
  let redeemedEntityType: 'couple' | 'clergy_religious' = 'couple';

  try {
    await runTransaction(db, async (tx) => {
      const inviteSnap = await tx.get(inviteRef);
      if (!inviteSnap.exists()) {
        throw new Error('This invite link could not be found.');
      }
      const inv = inviteSnap.data() as DocumentData;
      if (inv.status === 'claimed') {
        throw new Error('This claim link has already been used.');
      }
      if (inv.status === 'revoked') {
        throw new Error('This claim link has been revoked. Please request a fresh link from ZET or Structure Secretariat.');
      }
      const expiresAtIso = toIsoString(inv.expiresAt);
      if (new Date(expiresAtIso).getTime() <= Date.now()) {
        throw new Error('This 7-day claim link has expired. Please request a new link from ZET or Structure Secretariat.');
      }

      const targetProfileId = sanitizeFirestoreId(String(inv.targetProfileId ?? ''), 'cp');
      const profileRef = doc(db, 'communityProfiles', targetProfileId);

      const portalUserSnap = await tx.get(portalUserRef);
      const profileSnap = await tx.get(profileRef);

      if (!portalUserSnap.exists()) {
        throw new Error('Your portal account record is still initializing. Please try again.');
      }
      const existingUserProfileId = String(portalUserSnap.data()?.profileId ?? '');
      if (existingUserProfileId.length > 0) {
        throw new Error('Your Google account is already linked to a WWME community profile.');
      }

      if (!profileSnap.exists()) {
        throw new Error('The invited community profile could not be found.');
      }
      const pData = profileSnap.data() as DocumentData;
      if (pData.isClaimed === true || (typeof pData.claimedByUid === 'string' && pData.claimedByUid.length > 0)) {
        throw new Error('This community profile has already been claimed.');
      }

      redeemedProfileId = targetProfileId;
      redeemedDisplayName = String(pData.displayName ?? 'WWME Member');
      redeemedEntityType =
        pData.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple';

      tx.update(inviteRef, {
        status: 'claimed',
        claimedByUid: safeUid,
        claimedAt: serverTimestamp(),
      });

      tx.update(profileRef, {
        ownerUid: safeUid,
        claimedByUid: safeUid,
        claimedAt: serverTimestamp(),
        redeemedInviteId: tokenHash,
        isClaimed: true,
        updatedAt: serverTimestamp(),
      });

      tx.update(portalUserRef, {
        profileId: targetProfileId,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('permission-denied')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `profileClaimInvites/${tokenHash}`);
  }

  return {
    targetProfileId: redeemedProfileId,
    inviteId: tokenHash,
    displayName: redeemedDisplayName,
    entityType: redeemedEntityType,
  };
}
