'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  OperationType,
  clampString,
  db,
  handleFirestoreError,
  sanitizeFirestoreId,
} from '@/lib/firebase';
import { formatProfileDirectoryName, formatWeekendName } from '@/lib/utils';
import type {
  CandidateCouple,
  CandidatePrayerMatch,
  CommunityEvent,
  CommunityProfile,
  GraduateBridgeStatus,
  LoveCircle,
  PastoralCareAlert,
  PastoralCareCategory,
  PastoralCareNote,
  PostWeekendBridgingRecord,
  WeekendBatch,
  WeekendGraduateRecord,
  WeekendVolunteerArea,
  WeekendVolunteerSignup,
} from '@/types/communio';

// ==============================================================================
// Labels & Warm Pastoral Helpers
// ==============================================================================
export const BRIDGE_STATUS_LABELS: Record<GraduateBridgeStatus, string> = {
  sunday_graduate: 'Sunday Graduate',
  reunion_attended: 'Attended Weekend Reunion / Bridge',
  in_love_circle: 'Joined a Love Circle',
};

export const VOLUNTEER_AREA_META: Record<
  WeekendVolunteerArea,
  { label: string; description: string }
> = {
  hospitality: {
    label: 'Hospitality & Welcome',
    description: 'Warm greetings, nametags, coffee & merienda care',
  },
  hosting: {
    label: 'Hosting Support',
    description: 'Setting up rooms, chapel ambiance & gentle logistics',
  },
  transportation: {
    label: 'Transportation & Carpool',
    description: 'Helping couples or priests travel to and from the venue',
  },
  parish_sharing: {
    label: 'Parish Pulpit Sharing',
    description: 'Sharing a brief testimony at parish Masses to invite couples',
  },
  prayer_vigil: {
    label: 'Prayer Vigil & Intercession',
    description: 'Holding an hour of quiet prayer during the Weekend',
  },
};

export const PASTORAL_CARE_CATEGORY_META: Record<
  PastoralCareCategory,
  { label: string; shortLabel: string; accentClass: string }
> = {
  bereavement: {
    label: 'Bereavement & Widow/Widower Care',
    shortLabel: 'Bereavement',
    accentClass: 'text-[#6B21A8] bg-[#F3E8FF]/60 border-[#D8B4FE]',
  },
  illness: {
    label: 'Illness & Healing Prayers',
    shortLabel: 'Illness Care',
    accentClass: 'text-[#CB333B] bg-red-50/70 border-red-200',
  },
  jubilee: {
    label: 'Jubilee & Milestone Celebration',
    shortLabel: 'Jubilee',
    accentClass: 'text-[#85620A] bg-[#F0B323]/15 border-[#F0B323]/50',
  },
  check_in: {
    label: 'Warm Pastoral Check-In',
    shortLabel: 'Check-In',
    accentClass: 'text-[#007a82] bg-[#00A3AD]/10 border-[#00A3AD]/30',
  },
};

export function formatMemberPastoralName(profile: CommunityProfile): string {
  return formatProfileDirectoryName(profile);
}

/**
 * Computes which members in a Love Circle have not been able to join a gathering
 * for 90+ days (3+ months) so the Host Couple or Pillar 3 can send a warm hello.
 */
export function getCircleMembersNeedingWarmHello(
  circle: LoveCircle,
  profiles: CommunityProfile[],
  referenceMs: number
): Array<{ profile: CommunityProfile; lastSeenDate: string | null; monthsAway: number }> {
  const memberIds = new Set<string>(circle.memberProfileIds ?? []);
  for (const p of profiles) {
    if (p.loveCircleId === circle.id) {
      memberIds.add(p.id);
    }
  }

  const attendanceMap = circle.lastAttendanceMap ?? {};
  const results: Array<{ profile: CommunityProfile; lastSeenDate: string | null; monthsAway: number }> = [];
  const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000;

  for (const pid of memberIds) {
    const profile = profiles.find((p) => p.id === pid);
    if (!profile) continue;
    const lastDateStr = attendanceMap[pid];
    if (!lastDateStr) continue;
    const parsedMs = new Date(`${lastDateStr}T00:00:00`).getTime();
    if (Number.isNaN(parsedMs)) continue;
    const elapsed = referenceMs - parsedMs;
    if (elapsed >= ninetyDaysMs) {
      results.push({
        profile,
        lastSeenDate: lastDateStr,
        monthsAway: Math.max(3, Math.floor(elapsed / (30 * 24 * 60 * 60 * 1000))),
      });
    }
  }
  return results.sort((a, b) => b.monthsAway - a.monthsAway);
}

/**
 * Checks whether the current user is the Host Couple for a given Love Circle.
 */
export function isHostCoupleForCircle(
  circle: LoveCircle | null | undefined,
  myProfile: CommunityProfile | null | undefined,
  firebaseUid?: string | null
): boolean {
  if (!circle) return false;
  if (firebaseUid && circle.hostCoupleUid && circle.hostCoupleUid === firebaseUid) {
    return true;
  }
  if (myProfile) {
    if (circle.hostCoupleProfileId && circle.hostCoupleProfileId === myProfile.id) {
      return true;
    }
    const firstToken = myProfile.displayName.split(/[\s❤️&]+/)[0]?.toLowerCase() || '';
    if (firstToken.length >= 3 && circle.leaderCouple.toLowerCase().includes(firstToken)) {
      return true;
    }
  }
  return false;
}

// ==============================================================================
// Seed / Fallback Builders (When Live Firestore Has No Community Docs Yet)
// ==============================================================================
export function buildInitialGraduatesForCommunity(params: {
  postWeekendBridging: PostWeekendBridgingRecord[];
  candidates: CandidateCouple[];
  candidatePrayerMatches: CandidatePrayerMatch[];
  weekends: WeekendBatch[];
}): WeekendGraduateRecord[] {
  const { postWeekendBridging, candidates, candidatePrayerMatches, weekends } = params;
  const nowIso = new Date().toISOString();

  if (postWeekendBridging.length > 0) {
    return postWeekendBridging.map((rec, idx) => {
      const weekendMatches = candidatePrayerMatches.filter(
        (m) => m.weekendId === rec.weekendId
      );
      const prayerMatch =
        weekendMatches.find((m) => rec.profileId && m.candidateId === rec.profileId) ??
        weekendMatches[idx];
      const bridgeStatus: GraduateBridgeStatus =
        rec.currentStage === 'love_circle_assigned' || rec.currentStage === 'active_dialoguing'
          ? 'in_love_circle'
          : rec.reunionAttended || rec.currentStage === 'reunion_attended'
            ? 'reunion_attended'
            : 'sunday_graduate';

      return {
        id: rec.id,
        profileId: rec.profileId,
        coupleDisplayName: rec.coupleDisplayName,
        entityType: 'couple',
        weekendId: rec.weekendId,
        weekendLabel: rec.weekendLabel,
        homeParish: rec.homeParish || 'Diocese of Parañaque',
        bridgeStatus,
        reunionAttended: rec.reunionAttended,
        reunionDate: rec.reunionDate,
        loveCircleId: rec.assignedLoveCircleId,
        prayerCoupleName: prayerMatch?.prayerCoupleDisplayName,
        prayerCoupleProfileId: prayerMatch?.prayerProfileId,
        prayerCoupleFollowedUp: Boolean(prayerMatch?.confirmedAttendingSalubong),
        welcomeNotes: rec.notes || '',
        flaggedForTeamDiscernment: false,
        createdAt: rec.updatedAt || nowIso,
        updatedAt: rec.updatedAt || nowIso,
      };
    });
  }

  // Derive warm first-year graduates from recent candidates if none are recorded yet
  const sortedWeekends = [...weekends].sort((a, b) =>
    (b.startDate || '').localeCompare(a.startDate || '')
  );
  const recentWeekend =
    sortedWeekends.find((w) => w.status === 'completed') ?? sortedWeekends[0];

  const completedWeekendIds = new Set(
    weekends.filter((w) => w.status === 'completed').map((w) => w.id)
  );
  const completedCandidates = candidates.filter((c) => completedWeekendIds.has(c.weekendId));
  const derived: WeekendGraduateRecord[] = completedCandidates.slice(0, 6).map((c, idx) => {
    const wk = weekends.find((w) => w.id === c.weekendId) ?? recentWeekend;
    const match = candidatePrayerMatches.find((m) => m.candidateId === c.id);
    const bridgeStatus: GraduateBridgeStatus =
      idx === 0 ? 'in_love_circle' : idx === 1 ? 'reunion_attended' : 'sunday_graduate';
    return {
      id: `grad-seed-${c.id}`,
      coupleDisplayName: `${c.husbandNickname}❤️${c.wifeNickname} ${c.husbandName.split(' ').slice(-1)[0] ?? ''}`.trim(),
      entityType: 'couple',
      weekendId: wk?.id ?? c.weekendId,
      weekendLabel: wk ? formatWeekendName(wk.startDate) : 'WWME DOP Weekend',
      homeParish: c.homeParish || 'Diocese of Parañaque',
      bridgeStatus,
      reunionAttended: bridgeStatus !== 'sunday_graduate',
      loveCircleId: idx === 0 ? 'lc-1' : undefined,
      prayerCoupleName: match?.prayerCoupleDisplayName || c.sponsorCouple || '',
      prayerCoupleProfileId: match?.prayerProfileId,
      prayerCoupleFollowedUp: idx < 2,
      welcomeNotes:
        idx === 0
          ? 'Warmly welcomed into BF Homes Sacred Heart Love Circle and loving daily 10/10.'
          : '',
      flaggedForTeamDiscernment: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  });

  return derived;
}

export function buildInitialVolunteerSignups(weekendId: string): WeekendVolunteerSignup[] {
  const nowIso = new Date().toISOString();
  return [
    {
      id: `vol-seed-hosp-${weekendId}`,
      weekendId,
      profileId: 'ec-1',
      coupleName: 'Benjie❤️Chita Datoc',
      area: 'hospitality',
      notes: 'Bringing welcome coffee, nametags, and merienda table care for Friday check-in.',
      confirmed: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `vol-seed-trans-${weekendId}`,
      weekendId,
      profileId: 'ec-2',
      coupleName: 'Noy❤️Rona Tobias',
      area: 'transportation',
      notes: 'Can offer a 4-seat carpool from St. Andrew Cathedral to Tagaytay.',
      confirmed: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `vol-seed-parish-${weekendId}`,
      weekendId,
      profileId: 'ec-3',
      coupleName: 'Rolly❤️Joyce Delos Reyes',
      area: 'parish_sharing',
      notes: 'Scheduled for Sunday Mass pulpit invitation at San Antonio de Padua Parish.',
      confirmed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function buildInitialPastoralCareNotes(params: {
  pastoralCareAlerts: PastoralCareAlert[];
  communityProfiles: CommunityProfile[];
}): PastoralCareNote[] {
  const { pastoralCareAlerts, communityProfiles } = params;
  const nowIso = new Date().toISOString();
  const notes: PastoralCareNote[] = [];

  for (const alert of pastoralCareAlerts) {
    notes.push({
      id: `pcn-alert-${alert.id}`,
      profileId: alert.profileId,
      memberDisplayName: alert.coupleDisplayName,
      homeParish: alert.homeParish,
      category: alert.alertType === 'bereavement' ? 'bereavement' : 'check_in',
      summary: alert.message,
      caregiverAssigned: 'ZET Priest & Pillar 3',
      isResolved: alert.isResolved,
      createdAt: alert.createdAt || nowIso,
      updatedAt: alert.createdAt || nowIso,
    });
  }

  for (const p of communityProfiles) {
    if (p.maritalStatus === 'widowed') {
      const alreadyTracked = notes.some((n) => n.profileId === p.id);
      if (!alreadyTracked) {
        notes.push({
          id: `pcn-widow-${p.id}`,
          profileId: p.id,
          memberDisplayName: formatMemberPastoralName(p),
          homeParish: p.homeParish,
          category: 'bereavement',
          summary:
            p.memorialNotes ||
            'Ongoing loving accompaniment from the Love Circle and remembrance at diocesan Masses.',
          caregiverAssigned: 'Love Circle Host & Pillar 3',
          isResolved: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }
  }

  return notes;
}

// ==============================================================================
// Firestore Payload Converters & Writes (RA 10173 Compliant — No Unconsented PII)
// ==============================================================================
function timestampToIso(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export async function upsertWeekendGraduateInFirestore(
  record: WeekendGraduateRecord,
  actorUid: string,
  authorizedUids: string[] = []
): Promise<void> {
  const id = sanitizeFirestoreId(record.id, 'grad');
  const path = `weekendGraduates/${id}`;
  const ref = doc(db, 'weekendGraduates', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const uid = sanitizeFirestoreId(actorUid, 'usr');
  const authList = Array.from(new Set([uid, ...authorizedUids]))
    .map((u) => sanitizeFirestoreId(u, 'usr'))
    .slice(0, BLUEPRINT_LIMITS.maxUidList);

  const payload: Record<string, unknown> = {
    id,
    coupleDisplayName: clampString(record.coupleDisplayName || 'Graduate Couple', BLUEPRINT_LIMITS.displayName),
    entityType: record.entityType === 'priest' || record.entityType === 'religious' ? record.entityType : 'couple',
    weekendId: sanitizeFirestoreId(record.weekendId, 'wknd'),
    weekendLabel: clampString(record.weekendLabel || 'WWME Weekend', BLUEPRINT_LIMITS.batchLabel),
    homeParish: clampString(record.homeParish || '', BLUEPRINT_LIMITS.homeParish),
    bridgeStatus: record.bridgeStatus,
    reunionAttended: Boolean(record.reunionAttended),
    prayerCoupleFollowedUp: Boolean(record.prayerCoupleFollowedUp),
    welcomeNotes: clampString(record.welcomeNotes || '', BLUEPRINT_LIMITS.welcomeNotes),
    flaggedForTeamDiscernment: Boolean(record.flaggedForTeamDiscernment),
    authorizedUids: authList,
    updatedAt: serverTimestamp(),
  };

  if (record.profileId) payload.profileId = sanitizeFirestoreId(record.profileId, 'cp');
  if (record.reunionDate) payload.reunionDate = clampString(record.reunionDate, BLUEPRINT_LIMITS.dateString);
  if (record.loveCircleId) payload.loveCircleId = sanitizeFirestoreId(record.loveCircleId, 'lc');
  if (record.prayerCoupleName) {
    payload.prayerCoupleName = clampString(record.prayerCoupleName, BLUEPRINT_LIMITS.displayName);
  }
  if (record.prayerCoupleProfileId) {
    payload.prayerCoupleProfileId = sanitizeFirestoreId(record.prayerCoupleProfileId, 'cp');
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: uid,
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

export async function deleteWeekendGraduateInFirestore(id: string): Promise<void> {
  const cleanId = sanitizeFirestoreId(id, 'grad');
  const path = `weekendGraduates/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'weekendGraduates', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertLoveCircleFullInFirestore(
  circle: LoveCircle,
  options?: { isHostOnly?: boolean }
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

  const memberProfileIds = (circle.memberProfileIds ?? [])
    .map((pid) => sanitizeFirestoreId(pid, 'cp'))
    .slice(0, BLUEPRINT_LIMITS.maxCircleMembers);

  const sanitizedAttendance: Record<string, string> = {};
  if (circle.lastAttendanceMap) {
    for (const [k, v] of Object.entries(circle.lastAttendanceMap).slice(0, BLUEPRINT_LIMITS.maxCircleMembers)) {
      if (k && typeof v === 'string' && v.trim()) {
        sanitizedAttendance[sanitizeFirestoreId(k, 'cp')] = clampString(v, BLUEPRINT_LIMITS.dateString);
      }
    }
  }

  if (existingSnap.exists() && options?.isHostOnly) {
    // Scoped Love Circle Host Couple update (matching firestore.rules Tier 2)
    try {
      await updateDoc(ref, {
        meetingCadence: clampString(circle.meetingCadence || '', BLUEPRINT_LIMITS.meetingCadence),
        nextGatheringDate: clampString(circle.nextGatheringDate || '', BLUEPRINT_LIMITS.dateString),
        currentLcdjTopic: clampString(circle.currentLcdjTopic || '', BLUEPRINT_LIMITS.lcdjTopic),
        memberProfileIds,
        lastAttendanceMap: sanitizedAttendance,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  const payload: Record<string, unknown> = {
    id,
    name: clampString(circle.name || 'Love Circle', BLUEPRINT_LIMITS.loveCircleName),
    parishCluster: clampString(circle.parishCluster || '', BLUEPRINT_LIMITS.loveCircleName),
    vicariate: clampString(circle.vicariate || '', BLUEPRINT_LIMITS.vicariate),
    leaderCouple: clampString(circle.leaderCouple || '', BLUEPRINT_LIMITS.loveCircleName),
    leaderUid: clampString(circle.hostCoupleUid || '', BLUEPRINT_LIMITS.id),
    hostCoupleProfileId: clampString(circle.hostCoupleProfileId || '', BLUEPRINT_LIMITS.id),
    meetingCadence: clampString(circle.meetingCadence || '', BLUEPRINT_LIMITS.meetingCadence),
    nextGatheringDate: clampString(circle.nextGatheringDate || '', BLUEPRINT_LIMITS.dateString),
    currentLcdjTopic: clampString(circle.currentLcdjTopic || '', BLUEPRINT_LIMITS.lcdjTopic),
    memberProfileIds,
    lastAttendanceMap: sanitizedAttendance,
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

export async function upsertCommunityEventFullInFirestore(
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

  const mappedType =
    event.eventType === 'world_marriage_day' ||
    event.eventType === 'world_priest_day' ||
    event.eventType === 'anniversary' ||
    event.eventType === 'family_day' ||
    event.eventType === 'enrichment_session'
      ? event.eventType
      : 'enrichment_session';

  const rsvpProfileIds = (event.rsvpProfileIds ?? [])
    .map((pid) => sanitizeFirestoreId(pid, 'cp'))
    .slice(0, BLUEPRINT_LIMITS.maxEventRsvps);

  const payload: Record<string, unknown> = {
    id,
    title: clampString(event.title || 'Community Gathering', BLUEPRINT_LIMITS.eventTitle),
    eventType: mappedType,
    eventDate: clampString(event.startDatetime || '', BLUEPRINT_LIMITS.dateString),
    venue: clampString(event.venueName || '', BLUEPRINT_LIMITS.eventVenue),
    description: clampString(event.description || '', BLUEPRINT_LIMITS.eventDescription),
    rsvpProfileIds,
    visibility: 'community',
    updatedAt: serverTimestamp(),
  };

  if (event.libraryResourceId) {
    payload.libraryResourceId = sanitizeFirestoreId(event.libraryResourceId, 'doc');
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

export async function upsertWeekendVolunteerInFirestore(
  signup: WeekendVolunteerSignup,
  actorUid: string,
  authorizedUids: string[] = []
): Promise<void> {
  const id = sanitizeFirestoreId(signup.id, 'vol');
  const path = `weekendVolunteerSignups/${id}`;
  const ref = doc(db, 'weekendVolunteerSignups', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const uid = sanitizeFirestoreId(actorUid, 'usr');
  const authList = Array.from(new Set([uid, ...authorizedUids]))
    .map((u) => sanitizeFirestoreId(u, 'usr'))
    .slice(0, BLUEPRINT_LIMITS.maxUidList);

  const payload: Record<string, unknown> = {
    id,
    weekendId: sanitizeFirestoreId(signup.weekendId, 'wknd'),
    profileId: clampString(signup.profileId || '', BLUEPRINT_LIMITS.id),
    coupleName: clampString(signup.coupleName || 'Volunteer Couple', BLUEPRINT_LIMITS.displayName),
    area: signup.area,
    notes: clampString(signup.notes || '', BLUEPRINT_LIMITS.volunteerNotes),
    confirmed: Boolean(signup.confirmed),
    authorizedUids: authList,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: uid,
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

export async function deleteWeekendVolunteerInFirestore(id: string): Promise<void> {
  const cleanId = sanitizeFirestoreId(id, 'vol');
  const path = `weekendVolunteerSignups/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'weekendVolunteerSignups', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertPastoralCareNoteInFirestore(
  note: PastoralCareNote,
  actorUid: string,
  authorizedUids: string[] = []
): Promise<void> {
  const id = sanitizeFirestoreId(note.id, 'pcn');
  const path = `pastoralCareNotes/${id}`;
  const ref = doc(db, 'pastoralCareNotes', id);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const uid = sanitizeFirestoreId(actorUid, 'usr');
  const authList = Array.from(new Set([uid, ...authorizedUids]))
    .map((u) => sanitizeFirestoreId(u, 'usr'))
    .slice(0, BLUEPRINT_LIMITS.maxUidList);

  const payload: Record<string, unknown> = {
    id,
    profileId: clampString(note.profileId || '', BLUEPRINT_LIMITS.id),
    memberDisplayName: clampString(note.memberDisplayName || 'Community Member', BLUEPRINT_LIMITS.profileDisplayName),
    homeParish: clampString(note.homeParish || '', BLUEPRINT_LIMITS.homeParish),
    category: note.category,
    summary: clampString(note.summary || '', BLUEPRINT_LIMITS.careSummary),
    caregiverAssigned: clampString(note.caregiverAssigned || '', BLUEPRINT_LIMITS.displayName),
    isResolved: Boolean(note.isResolved),
    authorizedUids: authList,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: uid,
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

export async function deletePastoralCareNoteInFirestore(id: string): Promise<void> {
  const cleanId = sanitizeFirestoreId(id, 'pcn');
  const path = `pastoralCareNotes/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'pastoralCareNotes', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==============================================================================
// Realtime Subscriptions for Pillar 3 Community Home
// ==============================================================================
export function subscribeCommunityPillarCollections(params: {
  actorUid: string;
  isBootstrappedZet: boolean;
  canAccessPastoralCare: boolean;
  onGraduates: (items: WeekendGraduateRecord[]) => void;
  onVolunteers: (items: WeekendVolunteerSignup[]) => void;
  onPastoralCareNotes?: (items: PastoralCareNote[]) => void;
}): Unsubscribe {
  const { actorUid, isBootstrappedZet, canAccessPastoralCare, onGraduates, onVolunteers, onPastoralCareNotes } = params;
  const unsubs: Unsubscribe[] = [];

  const gradQuery = isBootstrappedZet
    ? query(collection(db, 'weekendGraduates'), limit(100))
    : query(
        collection(db, 'weekendGraduates'),
        where('authorizedUids', 'array-contains', actorUid),
        limit(100)
      );

  unsubs.push(
    onSnapshot(
      gradQuery,
      (snap) => {
        const items: WeekendGraduateRecord[] = snap.docs.map((d) => {
          const data = d.data() as DocumentData;
          return {
            id: d.id,
            profileId: typeof data.profileId === 'string' ? data.profileId : undefined,
            coupleDisplayName: String(data.coupleDisplayName ?? ''),
            entityType:
              data.entityType === 'priest' || data.entityType === 'religious'
                ? data.entityType
                : 'couple',
            weekendId: String(data.weekendId ?? ''),
            weekendLabel: String(data.weekendLabel ?? ''),
            homeParish: String(data.homeParish ?? ''),
            bridgeStatus:
              data.bridgeStatus === 'reunion_attended' || data.bridgeStatus === 'in_love_circle'
                ? data.bridgeStatus
                : 'sunday_graduate',
            reunionAttended: Boolean(data.reunionAttended),
            reunionDate: typeof data.reunionDate === 'string' ? data.reunionDate : undefined,
            loveCircleId: typeof data.loveCircleId === 'string' ? data.loveCircleId : undefined,
            prayerCoupleName:
              typeof data.prayerCoupleName === 'string' ? data.prayerCoupleName : undefined,
            prayerCoupleProfileId:
              typeof data.prayerCoupleProfileId === 'string'
                ? data.prayerCoupleProfileId
                : undefined,
            prayerCoupleFollowedUp: Boolean(data.prayerCoupleFollowedUp),
            welcomeNotes: typeof data.welcomeNotes === 'string' ? data.welcomeNotes : '',
            flaggedForTeamDiscernment: Boolean(data.flaggedForTeamDiscernment),
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        onGraduates(items);
      },
      (err) => {
        console.warn('[community-pillar-sync] weekendGraduates listener:', err.message);
      }
    )
  );

  const volQuery = isBootstrappedZet
    ? query(collection(db, 'weekendVolunteerSignups'), limit(100))
    : query(
        collection(db, 'weekendVolunteerSignups'),
        where('confirmed', '==', true),
        limit(100)
      );

  unsubs.push(
    onSnapshot(
      volQuery,
      (snap) => {
        const items: WeekendVolunteerSignup[] = snap.docs.map((d) => {
          const data = d.data() as DocumentData;
          return {
            id: d.id,
            weekendId: String(data.weekendId ?? ''),
            profileId: String(data.profileId ?? ''),
            coupleName: String(data.coupleName ?? ''),
            area: (data.area as WeekendVolunteerArea) ?? 'hospitality',
            notes: String(data.notes ?? ''),
            confirmed: Boolean(data.confirmed),
            createdAt: timestampToIso(data.createdAt),
            updatedAt: timestampToIso(data.updatedAt),
          };
        });
        onVolunteers(items);
      },
      (err) => {
        console.warn('[community-pillar-sync] weekendVolunteerSignups listener:', err.message);
      }
    )
  );

  // Strictly private pastoralCareNotes — ONLY subscribe when Pillar 3 or ZET
  if (canAccessPastoralCare && onPastoralCareNotes) {
    const careQuery = isBootstrappedZet
      ? query(collection(db, 'pastoralCareNotes'), limit(100))
      : query(
          collection(db, 'pastoralCareNotes'),
          where('authorizedUids', 'array-contains', actorUid),
          limit(100)
        );

    unsubs.push(
      onSnapshot(
        careQuery,
        (snap) => {
          const items: PastoralCareNote[] = snap.docs.map((d) => {
            const data = d.data() as DocumentData;
            return {
              id: d.id,
              profileId: String(data.profileId ?? ''),
              memberDisplayName: String(data.memberDisplayName ?? ''),
              homeParish: typeof data.homeParish === 'string' ? data.homeParish : undefined,
              category: (data.category as PastoralCareCategory) ?? 'check_in',
              summary: String(data.summary ?? ''),
              caregiverAssigned: String(data.caregiverAssigned ?? ''),
              isResolved: Boolean(data.isResolved),
              createdAt: timestampToIso(data.createdAt),
              updatedAt: timestampToIso(data.updatedAt),
            };
          });
          onPastoralCareNotes(items);
        },
        (err) => {
          console.warn('[community-pillar-sync] pastoralCareNotes listener:', err.message);
        }
      )
    );
  }

  return () => {
    for (const u of unsubs) u();
  };
}
