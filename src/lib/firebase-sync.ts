'use client';

import type { User } from 'firebase/auth';
import {
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  clampString,
  db,
  handleFirestoreError,
  isBootstrappedMasterZetEmail,
  sanitizeFirestoreId,
} from '@/lib/firebase';
import {
  clampDqJourneyDay,
  isValidDqMode,
  isValidEntryMode,
  type DefaultEntryMode,
  type DqMode,
} from '@/lib/entry-mode';
import { sanitizeGoogleMapsUrl } from '@/lib/venues';
import type {
  CommunityEvent,
  CommunityProfile,
  EventRsvp,
  LoveCircle,
  PrayerVigilSlot,
  SafeguardingIncident,
  UserRole,
  WeekendBatch,
  WeekendFinancialReport,
  WeekendLedgerEntry,
} from '@/types/communio';

export interface PortalUserRecord {
  uid: string;
  email: string;
  displayName: string;
  profileId: string;
  role: UserRole;
  status: 'active' | 'pending_verification' | 'suspended';
  defaultEntryMode?: DefaultEntryMode;
  dqMode?: DqMode;
  dqJourneyDay?: number;
}

const VALID_ROLES = new Set<UserRole>([
  'encountered_member',
  'presenting_team',
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
  'pillar_structure_secretariat',
  'pillar_structure_finance',
  'pillar_structure_governance',
  'zet_couple',
  'zet_priest',
]);

const inFlightPortalUserRecords = new Map<string, Promise<PortalUserRecord>>();

/**
 * Loads or creates `/portalUsers/{uid}` upon verified sign-in.
 * Non-admin users always start with `role: 'encountered_member'` and `status: 'active'`.
 * Concurrent calls for the same `uid` share the in-flight promise to avoid racing reads/writes.
 */
export function ensurePortalUserRecord(user: User): Promise<PortalUserRecord> {
  const uid = sanitizeFirestoreId(user.uid, 'usr');
  const existingPromise = inFlightPortalUserRecords.get(uid);
  if (existingPromise) {
    return existingPromise;
  }

  const task = loadOrCreatePortalUserRecord(user, uid).finally(() => {
    if (inFlightPortalUserRecords.get(uid) === task) {
      inFlightPortalUserRecords.delete(uid);
    }
  });
  inFlightPortalUserRecords.set(uid, task);
  return task;
}

async function loadOrCreatePortalUserRecord(
  user: User,
  uid: string
): Promise<PortalUserRecord> {
  const path = `portalUsers/${uid}`;
  const ref = doc(db, 'portalUsers', uid);
  const email = clampString(user.email ?? '', BLUEPRINT_LIMITS.email).toLowerCase();
  const isBootstrappedMasterZet =
    user.emailVerified && isBootstrappedMasterZetEmail(email);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    const data = existingSnap.data() as DocumentData;
    const storedRole = VALID_ROLES.has(data.role as UserRole)
      ? (data.role as UserRole)
      : 'encountered_member';
    const storedProfileId = clampString(data.profileId ?? '', BLUEPRINT_LIMITS.id);
    const effectiveRole: UserRole = isBootstrappedMasterZet ? 'zet_couple' : storedRole;
    const effectiveProfileId =
      isBootstrappedMasterZet && !storedProfileId ? 'cp-master-zet' : storedProfileId;
    const storedEntryMode = isValidEntryMode(data.defaultEntryMode)
      ? data.defaultEntryMode
      : undefined;
    const storedDqMode = isValidDqMode(data.dqMode) ? data.dqMode : undefined;
    const storedDqJourneyDay =
      typeof data.dqJourneyDay === 'number' && Number.isFinite(data.dqJourneyDay)
        ? clampDqJourneyDay(data.dqJourneyDay)
        : undefined;

    // Ensure Master ZET record stays synced to zet_couple and cp-master-zet
    if (
      isBootstrappedMasterZet &&
      (storedRole !== 'zet_couple' || !storedProfileId || data.status !== 'active')
    ) {
      try {
        await updateDoc(ref, {
          role: 'zet_couple',
          profileId: effectiveProfileId,
          status: 'active',
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    return {
      uid,
      email: clampString(data.email ?? email, BLUEPRINT_LIMITS.email),
      displayName: clampString(
        data.displayName ?? user.displayName ?? email,
        BLUEPRINT_LIMITS.displayName
      ),
      profileId: effectiveProfileId,
      role: effectiveRole,
      status: isBootstrappedMasterZet
        ? 'active'
        : ((data.status as PortalUserRecord['status']) ?? 'active'),
      defaultEntryMode: storedEntryMode,
      dqMode: storedDqMode,
      dqJourneyDay: storedDqJourneyDay,
    };
  }

  const displayName = clampString(
    user.displayName || email.split('@')[0] || 'WWME Member',
    BLUEPRINT_LIMITS.displayName
  );
  const profileId = isBootstrappedMasterZet ? 'cp-master-zet' : '';
  const role: UserRole = isBootstrappedMasterZet ? 'zet_couple' : 'encountered_member';

  const newRecord = {
    uid,
    email,
    displayName,
    profileId,
    role,
    status: 'active' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, newRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid,
    email,
    displayName,
    profileId,
    role,
    status: 'active',
  };
}

/**
 * Persists the user's preferred post-login entry mode (`'ask' | 'dialogue' | 'portal'`)
 * to `/portalUsers/{uid}` so it follows them across devices.
 */
export async function updatePortalUserEntryMode(
  uid: string,
  mode: DefaultEntryMode
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid, 'usr');
  const path = `portalUsers/${safeUid}`;
  const ref = doc(db, 'portalUsers', safeUid);
  try {
    await updateDoc(ref, {
      defaultEntryMode: mode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Persists the user's preferred 10/10 Dialogue Question generator mode
 * (`'random' | 'journey_90' | 'feast_365'`) and 90-Day Journey day (`1..90`)
 * to `/portalUsers/{uid}` so it follows them across devices.
 */
export async function updatePortalUserDqPreferences(
  uid: string,
  prefs: { dqMode?: DqMode; dqJourneyDay?: number }
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid, 'usr');
  const path = `portalUsers/${safeUid}`;
  const ref = doc(db, 'portalUsers', safeUid);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (prefs.dqMode && isValidDqMode(prefs.dqMode)) {
    payload.dqMode = prefs.dqMode;
  }
  if (prefs.dqJourneyDay !== undefined) {
    payload.dqJourneyDay = clampDqJourneyDay(prefs.dqJourneyDay);
  }
  try {
    await updateDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Syncs a CommunityProfile into its split collections:
 * - Public/directory document: `/communityProfiles/{profileId}`
 * - Isolated PII document: `/communityProfiles/{profileId}/private/details`
 */
export async function syncProfileToFirestore(
  profile: CommunityProfile,
  actorUid: string,
  options?: { isZetOrContinuity?: boolean; isZet?: boolean; ownerUid?: string }
): Promise<void> {
  const id = sanitizeFirestoreId(profile.id, 'cp');
  const publicPath = `communityProfiles/${id}`;
  const publicRef = doc(db, 'communityProfiles', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(publicRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  const approvalStatus =
    profile.approvalStatus === 'pending_review' || profile.approvalStatus === 'rejected'
      ? profile.approvalStatus
      : 'approved';

  const existingData = existingSnap.exists() ? (existingSnap.data() as DocumentData) : null;
  const resolvedOwnerUid = existingData
    ? String(existingData.ownerUid ?? '')
    : profile.isClaimed
      ? clampString(options?.ownerUid ?? actorUid, BLUEPRINT_LIMITS.id)
      : '';

  try {
    if (existingSnap.exists()) {
      if (options?.isZetOrContinuity) {
        const updatePayload: Record<string, unknown> = {
          displayName: clampString(
            profile.displayName || 'WWME Member',
            BLUEPRINT_LIMITS.profileDisplayName
          ),
          homeParish: clampString(profile.homeParish || '', BLUEPRINT_LIMITS.homeParish),
          memberStatus: clampString(profile.memberStatus || 'Active', BLUEPRINT_LIMITS.memberStatus),
          approvalStatus,
          directoryOptIn: profile.directoryOptIn !== false,
          updatedAt: serverTimestamp(),
        };
        if (typeof profile.batchNumber === 'number' && Number.isFinite(profile.batchNumber)) {
          updatePayload.batchNumber = Math.max(
            0,
            Math.min(9999, Math.round(profile.batchNumber))
          );
        }
        if (profile.loveCircleId) {
          updatePayload.loveCircleId = clampString(profile.loveCircleId, BLUEPRINT_LIMITS.id);
        }
        if (options.isZet && !profile.isClaimed && existingData?.isClaimed === true) {
          updatePayload.isClaimed = false;
          updatePayload.ownerUid = '';
          updatePayload.claimedByUid = null;
          updatePayload.claimedAt = null;
          updatePayload.redeemedInviteId = deleteField();
        }
        await updateDoc(publicRef, updatePayload);
      } else {
        // Non-admin claimed owner update: strictly Action 3 allowed fields
        await updateDoc(publicRef, {
          displayName: clampString(
            profile.displayName || 'WWME Member',
            BLUEPRINT_LIMITS.profileDisplayName
          ),
          homeParish: clampString(profile.homeParish || '', BLUEPRINT_LIMITS.homeParish),
          directoryOptIn: profile.directoryOptIn !== false,
          updatedAt: serverTimestamp(),
        });
      }
    } else {
      const createPayload: Record<string, unknown> = {
        id,
        ownerUid: resolvedOwnerUid,
        entityType: profile.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple',
        displayName: clampString(
          profile.displayName || 'WWME Member',
          BLUEPRINT_LIMITS.profileDisplayName
        ),
        homeParish: clampString(profile.homeParish || '', BLUEPRINT_LIMITS.homeParish),
        memberStatus: clampString(profile.memberStatus || 'Active', BLUEPRINT_LIMITS.memberStatus),
        approvalStatus,
        isClaimed: Boolean(profile.isClaimed && resolvedOwnerUid),
        claimedByUid: profile.isClaimed && resolvedOwnerUid ? resolvedOwnerUid : null,
        claimedAt: profile.isClaimed && resolvedOwnerUid ? serverTimestamp() : null,
        directoryOptIn: profile.directoryOptIn !== false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof profile.batchNumber === 'number' && Number.isFinite(profile.batchNumber)) {
        createPayload.batchNumber = Math.max(0, Math.min(9999, Math.round(profile.batchNumber)));
      }
      if (profile.loveCircleId) {
        createPayload.loveCircleId = clampString(profile.loveCircleId, BLUEPRINT_LIMITS.id);
      }
      await setDoc(publicRef, createPayload);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      publicPath
    );
  }

  const ownerUid = resolvedOwnerUid;

  // Write strictly isolated PII sub-document (RA 10173 Opt-In & Provenance Policy)
  const privatePath = `communityProfiles/${id}/private/details`;
  const privateRef = doc(db, 'communityProfiles', id, 'private', 'details');
  const hasConsentedPhone = profile.userProvidedPhone === true;
  const hasConsentedAddress = profile.userProvidedAddress === true;
  const privatePayload: Record<string, unknown> = {
    profileId: id,
    ownerUid: clampString(ownerUid, BLUEPRINT_LIMITS.id),
    userProvidedPhone: hasConsentedPhone,
    userProvidedAddress: hasConsentedAddress,
    updatedAt: serverTimestamp(),
  };

  if (typeof profile.retainPhonePostWeekend === 'boolean') {
    privatePayload.retainPhonePostWeekend = profile.retainPhonePostWeekend;
  }
  if (hasConsentedPhone && profile.phoneConsentTimestamp) {
    privatePayload.phoneConsentTimestamp = clampString(profile.phoneConsentTimestamp, 40);
  }
  if (hasConsentedAddress && profile.addressConsentTimestamp) {
    privatePayload.addressConsentTimestamp = clampString(profile.addressConsentTimestamp, 40);
  }

  const optionalPrivate: Array<[string, string | undefined, number]> = [
    ['husbandEmail', profile.husbandEmail, BLUEPRINT_LIMITS.email],
    ['wifeEmail', profile.wifeEmail, BLUEPRINT_LIMITS.email],
    ['clergyEmail', profile.clergyEmail, BLUEPRINT_LIMITS.email],
    ...(hasConsentedPhone
      ? ([
          ['husbandPhone', profile.husbandPhone, BLUEPRINT_LIMITS.phone],
          ['wifePhone', profile.wifePhone, BLUEPRINT_LIMITS.phone],
          ['clergyPhone', profile.clergyPhone, BLUEPRINT_LIMITS.phone],
        ] as Array<[string, string | undefined, number]>)
      : []),
    ...(hasConsentedAddress
      ? ([['homeAddress', profile.homeAddress, BLUEPRINT_LIMITS.homeAddress]] as Array<
          [string, string | undefined, number]
        >)
      : []),
    ['dietaryRestrictions', profile.dietaryRestrictions, BLUEPRINT_LIMITS.dietaryRestrictions],
    ['medicalMobilityNotes', profile.medicalMobilityNotes, BLUEPRINT_LIMITS.medicalMobilityNotes],
    ['emergencyContactName', profile.emergencyContactName, BLUEPRINT_LIMITS.emergencyContactName],
    ['memorialNotes', profile.memorialNotes, BLUEPRINT_LIMITS.memorialNotes],
  ];

  for (const [key, val, limit] of optionalPrivate) {
    if (val) privatePayload[key] = clampString(val, limit);
  }

  if (hasConsentedPhone) {
    const primaryPhone = profile.husbandPhone || profile.wifePhone || profile.clergyPhone;
    if (primaryPhone) {
      privatePayload.phone = clampString(primaryPhone, BLUEPRINT_LIMITS.phone);
    }
  }

  try {
    await setDoc(privateRef, privatePayload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
}

/**
 * Persists a newly self-registered member's pending CommunityProfile, private PII subdoc,
 * and initial `/portalUsers/{uid}` record directly via CREATE writes (no pre-read `getDoc`),
 * so brand-new Email/Password accounts succeed immediately even before email verification.
 */
export async function createSelfRegisteredProfileInFirestore(
  profile: CommunityProfile,
  actorUid: string,
  portalUserSeed?: { email: string; displayName: string }
): Promise<void> {
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const id = sanitizeFirestoreId(profile.id, 'cp-reg');

  // 1. Best-effort bootstrap of /portalUsers/{uid} for newly created accounts
  if (portalUserSeed?.email) {
    const portalRef = doc(db, 'portalUsers', safeUid);
    try {
      await setDoc(portalRef, {
        uid: safeUid,
        email: clampString(portalUserSeed.email, BLUEPRINT_LIMITS.email).toLowerCase(),
        displayName: clampString(
          portalUserSeed.displayName || profile.displayName || 'WWME Member',
          BLUEPRINT_LIMITS.displayName
        ),
        profileId: '',
        role: 'encountered_member',
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Ignore if /portalUsers/{uid} already exists (e.g. existing Google account)
    }
  }

  // 2. Create public /communityProfiles/{id} with approvalStatus='pending_review'
  const publicPath = `communityProfiles/${id}`;
  const publicRef = doc(db, 'communityProfiles', id);
  const createPayload: Record<string, unknown> = {
    id,
    ownerUid: safeUid,
    entityType: profile.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple',
    displayName: clampString(
      profile.displayName || 'WWME Member',
      BLUEPRINT_LIMITS.profileDisplayName
    ),
    homeParish: clampString(profile.homeParish || '', BLUEPRINT_LIMITS.homeParish),
    memberStatus: clampString(profile.memberStatus || 'Active', BLUEPRINT_LIMITS.memberStatus),
    approvalStatus: 'pending_review',
    isClaimed: true,
    claimedByUid: safeUid,
    claimedAt: serverTimestamp(),
    directoryOptIn: profile.directoryOptIn !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof profile.batchNumber === 'number' && Number.isFinite(profile.batchNumber)) {
    createPayload.batchNumber = Math.max(0, Math.min(9999, Math.round(profile.batchNumber)));
  }
  if (profile.loveCircleId) {
    createPayload.loveCircleId = clampString(profile.loveCircleId, BLUEPRINT_LIMITS.id);
  }

  try {
    await setDoc(publicRef, createPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, publicPath);
  }

  // 3. Create strictly isolated /communityProfiles/{id}/private/details
  const privatePath = `communityProfiles/${id}/private/details`;
  const privateRef = doc(db, 'communityProfiles', id, 'private', 'details');
  const hasConsentedPhone = profile.userProvidedPhone === true;
  const hasConsentedAddress = profile.userProvidedAddress === true;
  const privatePayload: Record<string, unknown> = {
    profileId: id,
    ownerUid: safeUid,
    userProvidedPhone: hasConsentedPhone,
    userProvidedAddress: hasConsentedAddress,
    updatedAt: serverTimestamp(),
  };

  if (hasConsentedPhone && profile.phoneConsentTimestamp) {
    privatePayload.phoneConsentTimestamp = clampString(profile.phoneConsentTimestamp, 40);
  }
  if (hasConsentedAddress && profile.addressConsentTimestamp) {
    privatePayload.addressConsentTimestamp = clampString(profile.addressConsentTimestamp, 40);
  }

  const optionalPrivate: Array<[string, string | undefined, number]> = [
    ['husbandEmail', profile.husbandEmail, BLUEPRINT_LIMITS.email],
    ['wifeEmail', profile.wifeEmail, BLUEPRINT_LIMITS.email],
    ['clergyEmail', profile.clergyEmail, BLUEPRINT_LIMITS.email],
    ...(hasConsentedPhone
      ? ([
          ['husbandPhone', profile.husbandPhone, BLUEPRINT_LIMITS.phone],
          ['wifePhone', profile.wifePhone, BLUEPRINT_LIMITS.phone],
          ['clergyPhone', profile.clergyPhone, BLUEPRINT_LIMITS.phone],
        ] as Array<[string, string | undefined, number]>)
      : []),
    ...(hasConsentedAddress
      ? ([['homeAddress', profile.homeAddress, BLUEPRINT_LIMITS.homeAddress]] as Array<
          [string, string | undefined, number]
        >)
      : []),
    ['dietaryRestrictions', profile.dietaryRestrictions, BLUEPRINT_LIMITS.dietaryRestrictions],
    ['medicalMobilityNotes', profile.medicalMobilityNotes, BLUEPRINT_LIMITS.medicalMobilityNotes],
    ['emergencyContactName', profile.emergencyContactName, BLUEPRINT_LIMITS.emergencyContactName],
    ['memorialNotes', profile.memorialNotes, BLUEPRINT_LIMITS.memorialNotes],
  ];

  for (const [key, val, limit] of optionalPrivate) {
    if (val) privatePayload[key] = clampString(val, limit);
  }

  if (hasConsentedPhone) {
    const primaryPhone = profile.husbandPhone || profile.wifePhone || profile.clergyPhone;
    if (primaryPhone) {
      privatePayload.phone = clampString(primaryPhone, BLUEPRINT_LIMITS.phone);
    }
  }

  try {
    await setDoc(privateRef, privatePayload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, privatePath);
  }
}

/**
 * RA 10173 Right to Erasure (Sec. 16(e)): immediately deletes a user's saved
 * phone number(s) or residential address from Firestore using deleteField().
 */
export async function eraseProfileContactFieldInFirestore(
  profileId: string,
  field: 'husbandPhone' | 'wifePhone' | 'clergyPhone' | 'homeAddress' | 'allPhones',
  remainingPhones?: {
    husbandPhone?: string;
    wifePhone?: string;
    clergyPhone?: string;
  }
): Promise<void> {
  const id = sanitizeFirestoreId(profileId, 'cp');
  const privatePath = `communityProfiles/${id}/private/details`;
  const privateRef = doc(db, 'communityProfiles', id, 'private', 'details');

  const updatePayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (field === 'homeAddress') {
    updatePayload.homeAddress = deleteField();
    updatePayload.userProvidedAddress = false;
    updatePayload.addressConsentTimestamp = deleteField();
  } else if (field === 'allPhones') {
    updatePayload.husbandPhone = deleteField();
    updatePayload.wifePhone = deleteField();
    updatePayload.clergyPhone = deleteField();
    updatePayload.phone = deleteField();
    updatePayload.mobile = deleteField();
    updatePayload.userProvidedPhone = false;
    updatePayload.phoneConsentTimestamp = deleteField();
  } else {
    updatePayload[field] = deleteField();
    const stillHasPhone = Boolean(
      (field !== 'husbandPhone' && remainingPhones?.husbandPhone?.trim()) ||
        (field !== 'wifePhone' && remainingPhones?.wifePhone?.trim()) ||
        (field !== 'clergyPhone' && remainingPhones?.clergyPhone?.trim())
    );
    if (!stillHasPhone) {
      updatePayload.phone = deleteField();
      updatePayload.mobile = deleteField();
      updatePayload.userProvidedPhone = false;
      updatePayload.phoneConsentTimestamp = deleteField();
    }
  }

  try {
    await updateDoc(privateRef, updatePayload);
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('No document to update') || msg.includes('not-found')) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, privatePath);
  }
}

/**
 * Post-Weekend Auto-Purge: deletes ephemeral phone/mobile and homeAddress fields
 * on participant /private/details documents where retainPhonePostWeekend !== true.
 */
export async function purgeWeekendEphemeralContactsInFirestore(
  _weekendId: string,
  profileIds: string[]
): Promise<{ purgedCount: number }> {
  let purgedCount = 0;
  for (const rawId of profileIds) {
    const id = sanitizeFirestoreId(rawId, 'cp');
    const privateRef = doc(db, 'communityProfiles', id, 'private', 'details');
    try {
      const snap = await getDoc(privateRef);
      if (!snap.exists()) continue;
      const data = snap.data() as DocumentData;
      if (data.retainPhonePostWeekend === true) continue;

      const hasEphemeral =
        data.phone !== undefined ||
        data.mobile !== undefined ||
        data.husbandPhone !== undefined ||
        data.wifePhone !== undefined ||
        data.clergyPhone !== undefined ||
        data.homeAddress !== undefined;

      if (!hasEphemeral) continue;

      await updateDoc(privateRef, {
        phone: deleteField(),
        mobile: deleteField(),
        husbandPhone: deleteField(),
        wifePhone: deleteField(),
        clergyPhone: deleteField(),
        homeAddress: deleteField(),
        phoneConsentTimestamp: deleteField(),
        addressConsentTimestamp: deleteField(),
        userProvidedPhone: false,
        userProvidedAddress: false,
        updatedAt: serverTimestamp(),
      });
      purgedCount += 1;
    } catch {
      // Skip inaccessible/missing profile private docs without interrupting batch cleanup
    }
  }
  return { purgedCount };
}

/**
 * ZET Legacy Sanitization Utility: scans /communityProfiles/{id}/private/details
 * and strips any homeAddress lacking userProvidedAddress === true or phone fields
 * lacking userProvidedPhone === true.
 */
export async function sanitizeLegacyPiiInFirestore(
  profileIds: string[]
): Promise<{ sanitizedCount: number; phonesRemoved: number; addressesRemoved: number }> {
  let sanitizedCount = 0;
  let phonesRemoved = 0;
  let addressesRemoved = 0;

  for (const rawId of profileIds) {
    const id = sanitizeFirestoreId(rawId, 'cp');
    const privateRef = doc(db, 'communityProfiles', id, 'private', 'details');
    try {
      const snap = await getDoc(privateRef);
      if (!snap.exists()) continue;
      const data = snap.data() as DocumentData;
      const patch: Record<string, unknown> = {};
      let dirty = false;

      if (data.userProvidedAddress !== true && data.homeAddress !== undefined) {
        patch.homeAddress = deleteField();
        patch.addressConsentTimestamp = deleteField();
        patch.userProvidedAddress = false;
        addressesRemoved += 1;
        dirty = true;
      }

      if (data.userProvidedPhone !== true) {
        const phoneKeys = [
          'phone',
          'mobile',
          'husbandPhone',
          'wifePhone',
          'clergyPhone',
          'emergencyContactPhone',
        ] as const;
        let removedPhoneOnDoc = false;
        for (const key of phoneKeys) {
          if (data[key] !== undefined) {
            patch[key] = deleteField();
            removedPhoneOnDoc = true;
            dirty = true;
          }
        }
        if (removedPhoneOnDoc) {
          patch.phoneConsentTimestamp = deleteField();
          patch.userProvidedPhone = false;
          phonesRemoved += 1;
        }
      }

      if (dirty) {
        patch.updatedAt = serverTimestamp();
        await updateDoc(privateRef, patch);
        sanitizedCount += 1;
      }
    } catch {
      // Continue across remaining docs
    }
  }

  return { sanitizedCount, phonesRemoved, addressesRemoved };
}

export async function syncWeekendToFirestore(
  weekend: WeekendBatch,
  actorUid: string
): Promise<void> {
  const id = sanitizeFirestoreId(weekend.id, 'wknd');
  const path = `weekends/${id}`;
  const ref = doc(db, 'weekends', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const normalizedStatus =
    weekend.status === 'completed'
      ? 'completed'
      : weekend.status === 'active'
        ? 'open'
        : 'planning';

  const basePayload: Record<string, unknown> = {
    id,
    batchNumber: Math.max(0, Math.min(9999, Number(weekend.batchNumber ?? 0))),
    title: clampString(
      weekend.title || `${weekend.startDate ? `WWME DOP ${weekend.startDate}` : 'WWME DOP'} Weekend`,
      BLUEPRINT_LIMITS.weekendTitle
    ),
    venueName: clampString(weekend.venueName || '', BLUEPRINT_LIMITS.venueName),
    venueAddress: clampString(weekend.venueAddress || '', BLUEPRINT_LIMITS.venueAddress),
    venueMapsUrl: clampString(sanitizeGoogleMapsUrl(weekend.venueMapsUrl), 500),
    startDate: clampString(weekend.startDate || '', BLUEPRINT_LIMITS.dateString),
    endDate: clampString(weekend.endDate || '', BLUEPRINT_LIMITS.dateString),
    status: normalizedStatus,
    visibility: 'community',
    updatedAt: serverTimestamp(),
  };

  if (weekend.formatMode) {
    basePayload.formatMode = weekend.formatMode;
  }
  if (weekend.presentingCouple1 !== undefined) {
    basePayload.presentingCouple1 = clampString(
      weekend.presentingCouple1,
      BLUEPRINT_LIMITS.displayName
    );
  }
  if (weekend.presentingCouple2 !== undefined) {
    basePayload.presentingCouple2 = clampString(
      weekend.presentingCouple2,
      BLUEPRINT_LIMITS.displayName
    );
  }
  if (weekend.presentingCouple3 !== undefined) {
    basePayload.presentingCouple3 = clampString(
      weekend.presentingCouple3,
      BLUEPRINT_LIMITS.displayName
    );
  }
  if (weekend.presentingPriest !== undefined) {
    basePayload.presentingPriest = clampString(
      weekend.presentingPriest,
      BLUEPRINT_LIMITS.displayName
    );
  }
  if (weekend.adminCouple !== undefined) {
    basePayload.adminCouple = clampString(weekend.adminCouple, BLUEPRINT_LIMITS.displayName);
  }
  if (typeof weekend.pillar2Synced === 'boolean') {
    basePayload.pillar2Synced = weekend.pillar2Synced;
  }
  if (weekend.salubongEnrichmentBy !== undefined) {
    basePayload.salubongEnrichmentBy = clampString(
      weekend.salubongEnrichmentBy,
      BLUEPRINT_LIMITS.displayName
    );
  }
  if (weekend.operationalFinance) {
    const fin = weekend.operationalFinance;
    const opFinPayload: Record<string, unknown> = {
      perCoupleRate: Math.max(0, Number(fin.perCoupleRate ?? 0)),
      venueDepositPaid: Math.max(0, Number(fin.venueDepositPaid ?? 0)),
      venueBalanceDue: Math.max(0, Number(fin.venueBalanceDue ?? 0)),
      suppliesBudget: Math.max(0, Number(fin.suppliesBudget ?? 0)),
    };
    if (fin.paraphernaliaBudget !== undefined) {
      opFinPayload.paraphernaliaBudget = Math.max(0, Number(fin.paraphernaliaBudget ?? 0));
    }
    if (fin.marketingBudget !== undefined) {
      opFinPayload.marketingBudget = Math.max(0, Number(fin.marketingBudget ?? 0));
    }
    if (fin.notes !== undefined) {
      opFinPayload.notes = clampString(fin.notes, BLUEPRINT_LIMITS.remarks);
    }
    basePayload.operationalFinance = opFinPayload;
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, basePayload);
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: sanitizeFirestoreId(actorUid, 'usr'),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncFinancialReportToFirestore(
  report: WeekendFinancialReport,
  actorUid: string,
  authorizedUids: string[]
): Promise<void> {
  const id = sanitizeFirestoreId(report.id, 'wfr');
  const weekendId = sanitizeFirestoreId(report.weekendId, 'wknd');
  const path = `weekendFinancialReports/${id}`;
  const ref = doc(db, 'weekendFinancialReports', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const uidList = Array.from(
    new Set([sanitizeFirestoreId(actorUid, 'usr'), ...authorizedUids.map((u) => sanitizeFirestoreId(u, 'usr'))])
  ).slice(0, BLUEPRINT_LIMITS.maxUidList);

  const statusMap: Record<string, string> = {
    draft: 'draft',
    certified_by_team: 'team_certified',
    submitted: 'submitted',
    audited_approved: 'audited_approved',
    returned_for_revision: 'returned_for_revision',
  };
  const safeStatus = statusMap[report.status] ?? 'draft';

  const totalCashCollections = Math.max(
    0,
    Number(report.cash1000Pcs ?? 0) * 1000 +
      Number(report.cash500Pcs ?? 0) * 500 +
      Number(report.cash200Pcs ?? 0) * 200 +
      Number(report.cash100Pcs ?? 0) * 100 +
      Number(report.cash50Pcs ?? 0) * 50 +
      Number(report.cash20Pcs ?? 0) * 20
  );
  const totalCheckCollections = Math.max(
    0,
    (report.checks ?? []).reduce((sum, item) => sum + Number(item.amount ?? 0), 0)
  );
  const totalPledges = Math.max(
    0,
    (report.pledges ?? []).reduce((sum, item) => sum + Number(item.amount ?? 0), 0)
  );
  const totalExpenses = Math.max(
    0,
    Number(report.expenseTeamLodging ?? 0) +
      Number(report.expenseCandidateLodging ?? 0) +
      Number(report.expensePriestLodging ?? 0) +
      Number(report.expenseSupplies ?? 0) +
      Number(report.expenseFoodToiletries ?? 0) +
      Number(report.expensePriestStipend ?? 0) +
      Number(report.expenseConferenceHall ?? 0) +
      Number(report.expenseAirconFee ?? 0) +
      Number(report.expenseOtherAmount ?? 0)
  );
  const netCashPosition = totalCashCollections + totalCheckCollections - totalExpenses;

  const basePayload: Record<string, unknown> = {
    id,
    weekendId,
    weekendCode: clampString(report.weekendId || weekendId, BLUEPRINT_LIMITS.weekendCode),
    status: safeStatus,
    authorizedUids: uidList,
    totalCashCollections,
    totalCheckCollections,
    totalPledges,
    totalExpenses,
    netCashPosition,
    reportPayload: report as unknown as Record<string, unknown>,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, basePayload);
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdByUid: sanitizeFirestoreId(actorUid, 'usr'),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncLedgerEntryToFirestore(
  entry: WeekendLedgerEntry,
  actorUid: string,
  authorizedUids: string[]
): Promise<void> {
  const id = sanitizeFirestoreId(entry.id, 'led');
  const path = `treasuryLedger/${id}`;
  const ref = doc(db, 'treasuryLedger', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const uidList = Array.from(
    new Set([sanitizeFirestoreId(actorUid, 'usr'), ...authorizedUids.map((u) => sanitizeFirestoreId(u, 'usr'))])
  ).slice(0, BLUEPRINT_LIMITS.maxUidList);

  const attachmentPaths = (entry.attachments ?? [])
    .map((a) => clampString(a.path, 220))
    .filter((p) => p.length > 0)
    .slice(0, 10);

  const payload: Record<string, unknown> = {
    id,
    category: clampString(entry.category || 'pillar_4_admin', BLUEPRINT_LIMITS.ledgerCategory),
    description: clampString(entry.description || 'Treasury Entry', BLUEPRINT_LIMITS.ledgerDescription),
    entryType: entry.entryType === 'expense' ? 'outflow' : 'inflow',
    amount: Math.max(0, Number(entry.amount ?? 0)),
    entryDate: clampString(entry.recordedAt || new Date().toISOString().slice(0, 10), BLUEPRINT_LIMITS.dateString),
    paymentMethod: entry.paymentMethod ?? 'cash',
    status: entry.status === 'voided' ? 'voided' : 'active',
    authorizedUids: uidList,
    updatedAt: serverTimestamp(),
  };

  if (entry.weekendId) {
    payload.weekendId = clampString(entry.weekendId, BLUEPRINT_LIMITS.id);
  }
  if (entry.referenceNumber) {
    payload.referenceNumber = clampString(entry.referenceNumber, 100);
  }
  if (entry.fundraisingApprovalRef) {
    payload.fundraisingApprovalRef = clampString(entry.fundraisingApprovalRef, 160);
  }
  if (entry.notes) {
    payload.notes = clampString(entry.notes, 600);
  }
  if (entry.voidReason) {
    payload.voidReason = clampString(entry.voidReason, 300);
  }
  if (entry.proofPurged) {
    payload.proofPurgedSummary = clampString(
      `Proof Purged per RA 10173 Retention Policy — Verified by ${entry.proofPurged.purgedByRole} (${entry.proofPurged.purgedAt.slice(0, 10)})`,
      240
    );
    payload.attachmentPaths = [];
  } else if (attachmentPaths.length > 0) {
    payload.attachmentPaths = attachmentPaths;
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: sanitizeFirestoreId(actorUid, 'usr'),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncLoveCircleToFirestore(
  circle: LoveCircle,
  leaderUid = ''
): Promise<void> {
  const id = sanitizeFirestoreId(circle.id, 'lc');
  const path = `loveCircles/${id}`;
  const ref = doc(db, 'loveCircles', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const payload: Record<string, unknown> = {
    id,
    name: clampString(circle.name || 'Love Circle', BLUEPRINT_LIMITS.loveCircleName),
    parishCluster: clampString(circle.parishCluster || '', BLUEPRINT_LIMITS.loveCircleName),
    leaderCouple: clampString(circle.leaderCouple || '', BLUEPRINT_LIMITS.loveCircleName),
    leaderUid: clampString(leaderUid, BLUEPRINT_LIMITS.id),
    meetingCadence: clampString(circle.meetingCadence || '', BLUEPRINT_LIMITS.meetingCadence),
    currentLcdjTopic: clampString(circle.currentLcdjTopic || '', BLUEPRINT_LIMITS.lcdjTopic),
    isActive: true,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncCommunityEventToFirestore(
  event: CommunityEvent,
  actorUid: string
): Promise<void> {
  const id = sanitizeFirestoreId(event.id, 'evt');
  const path = `communityEvents/${id}`;
  const ref = doc(db, 'communityEvents', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const payload: Record<string, unknown> = {
    id,
    title: clampString(event.title || 'Community Event', BLUEPRINT_LIMITS.eventTitle),
    eventDate: clampString(event.startDatetime || '', BLUEPRINT_LIMITS.dateString),
    venue: clampString(event.venueName || '', BLUEPRINT_LIMITS.eventVenue),
    visibility: 'community',
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: sanitizeFirestoreId(actorUid, 'usr'),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncEventRsvpToFirestore(
  rsvp: EventRsvp,
  actorUid: string
): Promise<void> {
  const eventId = sanitizeFirestoreId(rsvp.eventId, 'evt');
  const rsvpId = sanitizeFirestoreId(rsvp.id, 'rsvp');
  const path = `communityEvents/${eventId}/rsvps/${rsvpId}`;
  const ref = doc(db, 'communityEvents', eventId, 'rsvps', rsvpId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const attendingStatus =
    rsvp.status === 'declined'
      ? 'declined'
      : rsvp.status === 'tentative'
        ? 'maybe'
        : 'attending';

  const payload: Record<string, unknown> = {
    id: rsvpId,
    eventId,
    userUid: sanitizeFirestoreId(actorUid, 'usr'),
    coupleName: clampString(rsvp.coupleOrPriestName || 'WWME Member', BLUEPRINT_LIMITS.displayName),
    attendingStatus,
    headcount: Math.max(1, Math.min(20, Number(rsvp.headcount ?? 2))),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncSafeguardingIncidentToFirestore(
  incident: SafeguardingIncident,
  actorUid: string,
  stewardUids: string[]
): Promise<void> {
  const id = sanitizeFirestoreId(incident.id, 'sg');
  const path = `safeguardingIncidents/${id}`;
  const ref = doc(db, 'safeguardingIncidents', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const statusMap: Record<string, string> = {
    open_triage: 'open',
    under_review: 'under_review',
    resolved_archived: 'resolved',
  };

  const payload: Record<string, unknown> = {
    id,
    reportedByUid: sanitizeFirestoreId(actorUid, 'usr'),
    stewardUids: stewardUids.map((u) => sanitizeFirestoreId(u, 'usr')).slice(0, BLUEPRINT_LIMITS.maxUidList),
    summary: clampString(
      incident.decryptedPreview || incident.caseReference || 'Safeguarding note',
      BLUEPRINT_LIMITS.safeguardingSummary
    ),
    severity:
      incident.severity === 'urgent'
        ? 'urgent'
        : incident.severity === 'moderate'
          ? 'medium'
          : 'low',
    status: statusMap[incident.status] ?? 'open',
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function syncPrayerVigilSlotToFirestore(
  slot: PrayerVigilSlot,
  actorUid: string
): Promise<void> {
  const id = sanitizeFirestoreId(slot.id, 'pv');
  const weekendId = sanitizeFirestoreId(slot.weekendId, 'wknd');
  const path = `prayerVigilSignups/${id}`;
  const ref = doc(db, 'prayerVigilSignups', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const payload: Record<string, unknown> = {
    id,
    weekendId,
    userUid: sanitizeFirestoreId(actorUid, 'usr'),
    dayLabel: slot.dayLabel,
    timeSlot: clampString(slot.timeSlot || '12:00 PM', BLUEPRINT_LIMITS.timeSlot),
    volunteerCouple: clampString(slot.volunteerCouple || 'Volunteer Couple', BLUEPRINT_LIMITS.displayName),
    parishOrCircle: clampString(slot.parishOrCircle || '', BLUEPRINT_LIMITS.displayName),
    confirmed: Boolean(slot.confirmed),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}
