'use client';

import type { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  MASTER_ZET_FIREBASE_EMAIL,
  OperationType,
  clampString,
  db,
  handleFirestoreError,
  sanitizeFirestoreId,
} from '@/lib/firebase';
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
}

const VALID_ROLES = new Set<UserRole>([
  'encountered_member',
  'presenting_team',
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
  'zet_couple',
  'zet_priest',
]);

/**
 * Loads or creates `/portalUsers/{uid}` upon verified Google Sign-In.
 * Non-admin users always start with `role: 'encountered_member'` and `status: 'active'`.
 */
export async function ensurePortalUserRecord(
  user: User,
  matchedProfileId?: string
): Promise<PortalUserRecord> {
  const uid = sanitizeFirestoreId(user.uid, 'usr');
  const path = `portalUsers/${uid}`;
  const ref = doc(db, 'portalUsers', uid);
  const email = clampString(user.email ?? '', BLUEPRINT_LIMITS.email).toLowerCase();
  const isBootstrappedMasterZet =
    user.emailVerified && email === MASTER_ZET_FIREBASE_EMAIL;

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
    const effectiveRole: UserRole = isBootstrappedMasterZet ? 'zet_couple' : storedRole;

    // Ensure Master ZET record stays synced to zet_couple
    if (isBootstrappedMasterZet && storedRole !== 'zet_couple') {
      try {
        await updateDoc(ref, {
          role: 'zet_couple',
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
      profileId: clampString(data.profileId ?? matchedProfileId ?? '', BLUEPRINT_LIMITS.id),
      role: effectiveRole,
      status: (data.status as PortalUserRecord['status']) ?? 'active',
    };
  }

  const displayName = clampString(
    user.displayName || email.split('@')[0] || 'WWME Member',
    BLUEPRINT_LIMITS.displayName
  );
  const profileId = isBootstrappedMasterZet
    ? 'cp-master-zet'
    : clampString(matchedProfileId ?? '', BLUEPRINT_LIMITS.id);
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
 * Syncs a CommunityProfile into its split collections:
 * - Public/directory document: `/communityProfiles/{profileId}`
 * - Isolated PII document: `/communityProfiles/{profileId}/private/details`
 */
export async function syncProfileToFirestore(
  profile: CommunityProfile,
  actorUid: string,
  options?: { isZetOrContinuity?: boolean; ownerUid?: string }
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

  const ownerUid = options?.ownerUid ?? (existingSnap.exists() ? String(existingSnap.data().ownerUid ?? '') : actorUid);

  const publicPayload: Record<string, unknown> = {
    id,
    ownerUid: clampString(ownerUid, BLUEPRINT_LIMITS.id),
    entityType: profile.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple',
    displayName: clampString(profile.displayName || 'WWME Member', BLUEPRINT_LIMITS.profileDisplayName),
    homeParish: clampString(profile.homeParish || '', BLUEPRINT_LIMITS.homeParish),
    memberStatus: clampString(profile.memberStatus || 'Active', BLUEPRINT_LIMITS.memberStatus),
    approvalStatus,
    isClaimed: Boolean(profile.isClaimed),
    directoryOptIn: profile.directoryOptIn !== false,
    updatedAt: serverTimestamp(),
  };

  if (typeof profile.batchNumber === 'number' && Number.isFinite(profile.batchNumber)) {
    publicPayload.batchNumber = Math.max(0, Math.min(9999, Math.round(profile.batchNumber)));
  }
  if (profile.loveCircleId) {
    publicPayload.loveCircleId = clampString(profile.loveCircleId, BLUEPRINT_LIMITS.id);
  }
  if (profile.activeBoardRole && options?.isZetOrContinuity) {
    publicPayload.activeBoardRole = clampString(profile.activeBoardRole, BLUEPRINT_LIMITS.activeBoardRole);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(publicRef, publicPayload);
    } else {
      await setDoc(publicRef, {
        ...publicPayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE,
      publicPath
    );
  }

  // Write strictly isolated PII sub-document
  const privatePath = `communityProfiles/${id}/private/details`;
  const privateRef = doc(db, 'communityProfiles', id, 'private', 'details');
  const privatePayload: Record<string, unknown> = {
    profileId: id,
    ownerUid: clampString(ownerUid, BLUEPRINT_LIMITS.id),
    updatedAt: serverTimestamp(),
  };

  const optionalPrivate: Array<[string, string | undefined, number]> = [
    ['husbandEmail', profile.husbandEmail, BLUEPRINT_LIMITS.email],
    ['wifeEmail', profile.wifeEmail, BLUEPRINT_LIMITS.email],
    ['clergyEmail', profile.clergyEmail, BLUEPRINT_LIMITS.email],
    ['husbandPhone', profile.husbandPhone, BLUEPRINT_LIMITS.phone],
    ['wifePhone', profile.wifePhone, BLUEPRINT_LIMITS.phone],
    ['clergyPhone', profile.clergyPhone, BLUEPRINT_LIMITS.phone],
    ['homeAddress', profile.homeAddress, BLUEPRINT_LIMITS.homeAddress],
    ['dietaryRestrictions', profile.dietaryRestrictions, BLUEPRINT_LIMITS.dietaryRestrictions],
    ['medicalMobilityNotes', profile.medicalMobilityNotes, BLUEPRINT_LIMITS.medicalMobilityNotes],
    ['emergencyContactName', profile.emergencyContactName, BLUEPRINT_LIMITS.emergencyContactName],
    ['emergencyContactPhone', profile.emergencyContactPhone, BLUEPRINT_LIMITS.phone],
    ['memorialNotes', profile.memorialNotes, BLUEPRINT_LIMITS.memorialNotes],
  ];

  for (const [key, val, limit] of optionalPrivate) {
    if (val) privatePayload[key] = clampString(val, limit);
  }

  try {
    await setDoc(privateRef, privatePayload, { merge: false });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }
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
      weekend.title || `DOP Weekend Batch ${weekend.batchNumber}`,
      BLUEPRINT_LIMITS.weekendTitle
    ),
    venueName: clampString(weekend.venueName || '', BLUEPRINT_LIMITS.venueName),
    venueAddress: clampString(weekend.venueAddress || '', BLUEPRINT_LIMITS.venueAddress),
    startDate: clampString(weekend.startDate || '', BLUEPRINT_LIMITS.dateString),
    endDate: clampString(weekend.endDate || '', BLUEPRINT_LIMITS.dateString),
    status: normalizedStatus,
    visibility: 'community',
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

  const payload: Record<string, unknown> = {
    id,
    category: clampString(entry.category || 'General', BLUEPRINT_LIMITS.ledgerCategory),
    description: clampString(entry.description || 'Treasury Entry', BLUEPRINT_LIMITS.ledgerDescription),
    entryType: entry.entryType === 'expense' ? 'outflow' : 'inflow',
    amount: Math.max(0, Number(entry.amount ?? 0)),
    entryDate: clampString(entry.recordedAt || new Date().toISOString().slice(0, 10), BLUEPRINT_LIMITS.dateString),
    authorizedUids: uidList,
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
