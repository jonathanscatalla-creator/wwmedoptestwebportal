'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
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
import { syncWeekendToFirestore } from '@/lib/firebase-sync';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import type {
  CandidateCouple,
  CandidatePrayerMatch,
  PreWeekendTask,
  SalubongConfirmation,
  SalubongRoleType,
  SundayCommunityRsvp,
  WeekendBatch,
  WeekendFormatMode,
  WeekendMode,
  WeekendOperationalFinance,
  WeekendRegistration,
  WeekendTaskItem,
  WeekendTeamAssignment,
} from '@/types/communio';

export const ALL_WEEKEND_FORMAT_MODES: WeekendFormatMode[] = [
  'Live-In (2-Day)',
  'Live-In (3-Day)',
  'Live-In (Weekday)',
  'Live-Out',
  '3RE',
  'Virtual',
];

export function weekendModeToFormatMode(mode: WeekendMode): WeekendFormatMode {
  switch (mode) {
    case 'live_in_3day':
      return 'Live-In (3-Day)';
    case 'live_in_weekday':
      return 'Live-In (Weekday)';
    case 'live_out':
      return 'Live-Out';
    case 'format_3re':
      return '3RE';
    case 'virtual_online':
      return 'Virtual';
    case 'live_in_2day':
    default:
      return 'Live-In (2-Day)';
  }
}

export function formatModeToWeekendMode(formatMode: WeekendFormatMode): WeekendMode {
  switch (formatMode) {
    case 'Live-In (3-Day)':
      return 'live_in_3day';
    case 'Live-In (Weekday)':
      return 'live_in_weekday';
    case 'Live-Out':
      return 'live_out';
    case '3RE':
      return 'format_3re';
    case 'Virtual':
      return 'virtual_online';
    case 'Live-In (2-Day)':
    default:
      return 'live_in_2day';
  }
}

export function resolveWeekendFormatMode(weekend?: WeekendBatch | null): WeekendFormatMode {
  if (weekend?.formatMode) return weekend.formatMode;
  return weekendModeToFormatMode(resolveWeekendMode(weekend));
}

export function isLiveInFormatMode(formatMode: WeekendFormatMode): boolean {
  return (
    formatMode === 'Live-In (2-Day)' ||
    formatMode === 'Live-In (3-Day)' ||
    formatMode === 'Live-In (Weekday)'
  );
}

export function getDefaultOperationalFinance(
  weekend?: WeekendBatch | null
): WeekendOperationalFinance {
  const existing = weekend?.operationalFinance;
  return {
    perCoupleRate: Math.max(0, Number(existing?.perCoupleRate ?? 12000)),
    venueDepositPaid: Math.max(0, Number(existing?.venueDepositPaid ?? 45000)),
    venueBalanceDue: Math.max(0, Number(existing?.venueBalanceDue ?? 75000)),
    suppliesBudget: Math.max(0, Number(existing?.suppliesBudget ?? 18500)),
    paraphernaliaBudget: Math.max(0, Number(existing?.paraphernaliaBudget ?? 6500)),
    marketingBudget: Math.max(0, Number(existing?.marketingBudget ?? 3500)),
    notes: existing?.notes ?? '',
  };
}

export function normalizeNameKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/❤️|&|\band\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function timestampToIso(value: unknown, fallback: string): string {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string' && value.trim()) return value;
  return fallback;
}

function mapDocToRegistration(id: string, weekendId: string, data: DocumentData): WeekendRegistration {
  const nowIso = new Date().toISOString();
  return {
    id,
    weekendId,
    registeredBy: String(data.registeredBy ?? 'Self-registered'),
    applicantType:
      data.applicantType === 'priest' || data.applicantType === 'religious'
        ? data.applicantType
        : 'couple',
    husbandName: String(data.husbandName ?? ''),
    husbandNickname: typeof data.husbandNickname === 'string' ? data.husbandNickname : '',
    wifeName: String(data.wifeName ?? ''),
    wifeNickname: typeof data.wifeNickname === 'string' ? data.wifeNickname : '',
    anniversaryDate: typeof data.anniversaryDate === 'string' ? data.anniversaryDate : '',
    homeParish: typeof data.homeParish === 'string' ? data.homeParish : '',
    cellphoneNumber: String(data.cellphoneNumber ?? ''),
    hasWhatsApp: Boolean(data.hasWhatsApp),
    hasViber: Boolean(data.hasViber),
    messengerName: String(data.messengerName ?? ''),
    retainPhonePostWeekend: Boolean(data.retainPhonePostWeekend),
    registrationFeeStatus:
      data.registrationFeeStatus === 'partial' ||
      data.registrationFeeStatus === 'paid' ||
      data.registrationFeeStatus === 'waived_sponsored'
        ? data.registrationFeeStatus
        : 'unpaid',
    amountPaid: Math.max(0, Number(data.amountPaid ?? 0)),
    paymentReference: typeof data.paymentReference === 'string' ? data.paymentReference : '',
    prayerCoupleName: String(data.prayerCoupleName ?? ''),
    prayerCoupleProfileId:
      typeof data.prayerCoupleProfileId === 'string' ? data.prayerCoupleProfileId : '',
    palancaReady: Boolean(data.palancaReady),
    vigilCandleReady: Boolean(data.vigilCandleReady),
    dietaryRestrictions: typeof data.dietaryRestrictions === 'string' ? data.dietaryRestrictions : '',
    medicalMobilityNotes:
      typeof data.medicalMobilityNotes === 'string' ? data.medicalMobilityNotes : '',
    emergencyContactName:
      typeof data.emergencyContactName === 'string' ? data.emergencyContactName : '',
    emergencyContactPhone:
      typeof data.emergencyContactPhone === 'string' ? data.emergencyContactPhone : '',
    roomAssignment: typeof data.roomAssignment === 'string' ? data.roomAssignment : '',
    status:
      data.status === 'confirmed' || data.status === 'waitlisted' || data.status === 'cancelled'
        ? data.status
        : 'inquiry',
    remarks: String(data.remarks ?? ''),
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

function mapDocToTask(id: string, weekendId: string, data: DocumentData): WeekendTaskItem {
  const nowIso = new Date().toISOString();
  return {
    id,
    weekendId,
    title: String(data.title ?? ''),
    milestoneTag: String(data.milestoneTag ?? 'T-14 Prep'),
    tMinusDays: Number.isFinite(Number(data.tMinusDays)) ? Number(data.tMinusDays) : 14,
    assignee: String(data.assignee ?? ''),
    dueDate: String(data.dueDate ?? ''),
    completed: Boolean(data.completed),
    notes: typeof data.notes === 'string' ? data.notes : '',
    sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : 0,
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

function mapDocToSalubong(id: string, weekendId: string, data: DocumentData): SalubongConfirmation {
  const nowIso = new Date().toISOString();
  const role: SalubongRoleType =
    data.role === 'prayer_couple' || data.role === 'guest' ? data.role : 'community_member';
  return {
    id,
    weekendId,
    attendeeName: String(data.attendeeName ?? ''),
    role,
    forCandidateName: typeof data.forCandidateName === 'string' ? data.forCandidateName : '',
    headcount: Math.max(1, Math.min(20, Number(data.headcount ?? 2))),
    palancaReady: Boolean(data.palancaReady),
    vigilCandleReady: Boolean(data.vigilCandleReady),
    confirmed: Boolean(data.confirmed),
    notes: typeof data.notes === 'string' ? data.notes : '',
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

export function subscribeWeekendPillarSubcollections(
  weekendId: string,
  actorUid: string,
  isBootstrappedZet: boolean,
  callbacks: {
    onRegistrations: (items: WeekendRegistration[]) => void;
    onTasks: (items: WeekendTaskItem[]) => void;
    onSalubong: (items: SalubongConfirmation[]) => void;
  }
): () => void {
  const safeWeekendId = sanitizeFirestoreId(weekendId, 'wknd');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const unsubs: Unsubscribe[] = [];

  const regCol = collection(db, 'weekends', safeWeekendId, 'registrations');
  const regQuery = isBootstrappedZet
    ? regCol
    : query(regCol, where('authorizedUids', 'array-contains', safeUid));

  unsubs.push(
    onSnapshot(
      regQuery,
      (snap) => {
        const items = snap.docs.map((d) => mapDocToRegistration(d.id, safeWeekendId, d.data()));
        callbacks.onRegistrations(items);
      },
      (err) => {
        console.warn('Registrations listener notice:', err.message);
      }
    )
  );

  const taskCol = collection(db, 'weekends', safeWeekendId, 'tasks');
  const taskQuery = isBootstrappedZet
    ? taskCol
    : query(taskCol, where('authorizedUids', 'array-contains', safeUid));

  unsubs.push(
    onSnapshot(
      taskQuery,
      (snap) => {
        const items = snap.docs
          .map((d) => mapDocToTask(d.id, safeWeekendId, d.data()))
          .sort((a, b) => a.sortOrder - b.sortOrder || b.tMinusDays - a.tMinusDays);
        callbacks.onTasks(items);
      },
      (err) => {
        console.warn('Tasks listener notice:', err.message);
      }
    )
  );

  const salCol = collection(db, 'weekends', safeWeekendId, 'salubongConfirmations');
  const salQuery = isBootstrappedZet
    ? salCol
    : query(salCol, where('authorizedUids', 'array-contains', safeUid));

  unsubs.push(
    onSnapshot(
      salQuery,
      (snap) => {
        const items = snap.docs.map((d) => mapDocToSalubong(d.id, safeWeekendId, d.data()));
        callbacks.onSalubong(items);
      },
      (err) => {
        console.warn('Salubong confirmations listener notice:', err.message);
      }
    )
  );

  return () => {
    for (const fn of unsubs) fn();
  };
}

async function ensureParentWeekendExists(weekend: WeekendBatch, actorUid: string): Promise<string> {
  const safeWeekendId = sanitizeFirestoreId(weekend.id, 'wknd');
  const parentRef = doc(db, 'weekends', safeWeekendId);
  const snap = await getDoc(parentRef);
  if (!snap.exists()) {
    await syncWeekendToFirestore(weekend, actorUid);
  }
  return safeWeekendId;
}

export async function saveWeekendInfoToFirestore(
  weekend: WeekendBatch,
  actorUid: string
): Promise<void> {
  await syncWeekendToFirestore(weekend, actorUid);
}

export async function upsertWeekendRegistrationInFirestore(
  weekend: WeekendBatch,
  registration: WeekendRegistration,
  actorUid: string
): Promise<void> {
  const safeWeekendId = await ensureParentWeekendExists(weekend, actorUid);
  const safeRegId = sanitizeFirestoreId(registration.id, 'reg');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `weekends/${safeWeekendId}/registrations/${safeRegId}`;
  const ref = doc(db, 'weekends', safeWeekendId, 'registrations', safeRegId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const authorizedUids = Array.from(new Set([safeUid, ...existingAuthUids])).slice(
    0,
    BLUEPRINT_LIMITS.maxUidList
  );

  const payload: Record<string, unknown> = {
    id: safeRegId,
    weekendId: safeWeekendId,
    registeredBy: clampString(registration.registeredBy || 'Self-registered', BLUEPRINT_LIMITS.displayName),
    applicantType: registration.applicantType,
    husbandName: clampString(registration.husbandName || 'Prospective Attendee', BLUEPRINT_LIMITS.displayName),
    wifeName: clampString(registration.wifeName || '', BLUEPRINT_LIMITS.displayName),
    cellphoneNumber: clampString(registration.cellphoneNumber || '', BLUEPRINT_LIMITS.phone),
    hasWhatsApp: Boolean(registration.hasWhatsApp),
    hasViber: Boolean(registration.hasViber),
    messengerName: clampString(registration.messengerName || '', BLUEPRINT_LIMITS.messengerName),
    retainPhonePostWeekend: Boolean(registration.retainPhonePostWeekend),
    registrationFeeStatus: registration.registrationFeeStatus,
    amountPaid: Math.max(0, Number(registration.amountPaid ?? 0)),
    prayerCoupleName: clampString(registration.prayerCoupleName || '', BLUEPRINT_LIMITS.displayName),
    status: registration.status,
    remarks: clampString(registration.remarks || '', BLUEPRINT_LIMITS.remarks),
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (registration.husbandNickname) {
    payload.husbandNickname = clampString(registration.husbandNickname, 64);
  }
  if (registration.wifeNickname) {
    payload.wifeNickname = clampString(registration.wifeNickname, 64);
  }
  if (registration.anniversaryDate) {
    payload.anniversaryDate = clampString(registration.anniversaryDate, BLUEPRINT_LIMITS.dateString);
  }
  if (registration.homeParish) {
    payload.homeParish = clampString(registration.homeParish, BLUEPRINT_LIMITS.homeParish);
  }
  if (registration.paymentReference) {
    payload.paymentReference = clampString(
      registration.paymentReference,
      BLUEPRINT_LIMITS.paymentReference
    );
  }
  if (registration.prayerCoupleProfileId) {
    payload.prayerCoupleProfileId = sanitizeFirestoreId(registration.prayerCoupleProfileId, 'cp');
  }
  if (typeof registration.palancaReady === 'boolean') {
    payload.palancaReady = registration.palancaReady;
  }
  if (typeof registration.vigilCandleReady === 'boolean') {
    payload.vigilCandleReady = registration.vigilCandleReady;
  }
  if (registration.dietaryRestrictions) {
    payload.dietaryRestrictions = clampString(
      registration.dietaryRestrictions,
      BLUEPRINT_LIMITS.dietaryRestrictions
    );
  }
  if (registration.medicalMobilityNotes) {
    payload.medicalMobilityNotes = clampString(
      registration.medicalMobilityNotes,
      BLUEPRINT_LIMITS.medicalMobilityNotes
    );
  }
  if (registration.emergencyContactName) {
    payload.emergencyContactName = clampString(
      registration.emergencyContactName,
      BLUEPRINT_LIMITS.emergencyContactName
    );
  }
  if (registration.emergencyContactPhone) {
    payload.emergencyContactPhone = clampString(
      registration.emergencyContactPhone,
      BLUEPRINT_LIMITS.phone
    );
  }
  if (registration.roomAssignment) {
    payload.roomAssignment = clampString(
      registration.roomAssignment,
      BLUEPRINT_LIMITS.roomAssignment
    );
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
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

export async function deleteWeekendRegistrationInFirestore(
  weekendId: string,
  regId: string
): Promise<void> {
  const safeWeekendId = sanitizeFirestoreId(weekendId, 'wknd');
  const safeRegId = sanitizeFirestoreId(regId, 'reg');
  const path = `weekends/${safeWeekendId}/registrations/${safeRegId}`;
  try {
    await deleteDoc(doc(db, 'weekends', safeWeekendId, 'registrations', safeRegId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertWeekendTaskInFirestore(
  weekend: WeekendBatch,
  task: WeekendTaskItem,
  actorUid: string
): Promise<void> {
  const safeWeekendId = await ensureParentWeekendExists(weekend, actorUid);
  const safeTaskId = sanitizeFirestoreId(task.id, 'tsk');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `weekends/${safeWeekendId}/tasks/${safeTaskId}`;
  const ref = doc(db, 'weekends', safeWeekendId, 'tasks', safeTaskId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const authorizedUids = Array.from(new Set([safeUid, ...existingAuthUids])).slice(
    0,
    BLUEPRINT_LIMITS.maxUidList
  );

  const payload: Record<string, unknown> = {
    id: safeTaskId,
    weekendId: safeWeekendId,
    title: clampString(task.title || 'Pre-Weekend Task', BLUEPRINT_LIMITS.taskTitle),
    milestoneTag: clampString(task.milestoneTag || 'T-14 Prep', BLUEPRINT_LIMITS.milestoneTag),
    tMinusDays: Math.max(-7, Math.min(365, Math.round(Number(task.tMinusDays ?? 14)))),
    assignee: clampString(task.assignee || '', BLUEPRINT_LIMITS.displayName),
    dueDate: clampString(task.dueDate || '', BLUEPRINT_LIMITS.dateString),
    completed: Boolean(task.completed),
    sortOrder: Math.max(0, Math.min(9999, Math.round(Number(task.sortOrder ?? 0)))),
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (task.notes) {
    payload.notes = clampString(task.notes, BLUEPRINT_LIMITS.remarks);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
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

export async function deleteWeekendTaskInFirestore(
  weekendId: string,
  taskId: string
): Promise<void> {
  const safeWeekendId = sanitizeFirestoreId(weekendId, 'wknd');
  const safeTaskId = sanitizeFirestoreId(taskId, 'tsk');
  const path = `weekends/${safeWeekendId}/tasks/${safeTaskId}`;
  try {
    await deleteDoc(doc(db, 'weekends', safeWeekendId, 'tasks', safeTaskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertSalubongConfirmationInFirestore(
  weekend: WeekendBatch,
  rsvp: SalubongConfirmation,
  actorUid: string
): Promise<void> {
  const safeWeekendId = await ensureParentWeekendExists(weekend, actorUid);
  const safeRsvpId = sanitizeFirestoreId(rsvp.id, 'sal');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `weekends/${safeWeekendId}/salubongConfirmations/${safeRsvpId}`;
  const ref = doc(db, 'weekends', safeWeekendId, 'salubongConfirmations', safeRsvpId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const existingAuthUids =
    existingSnap.exists() && Array.isArray(existingSnap.data().authorizedUids)
      ? (existingSnap.data().authorizedUids as string[])
      : [];
  const authorizedUids = Array.from(new Set([safeUid, ...existingAuthUids])).slice(
    0,
    BLUEPRINT_LIMITS.maxUidList
  );

  const payload: Record<string, unknown> = {
    id: safeRsvpId,
    weekendId: safeWeekendId,
    attendeeName: clampString(rsvp.attendeeName || 'Community Member', BLUEPRINT_LIMITS.displayName),
    role: rsvp.role,
    headcount: Math.max(1, Math.min(20, Math.round(Number(rsvp.headcount ?? 2)))),
    palancaReady: Boolean(rsvp.palancaReady),
    vigilCandleReady: Boolean(rsvp.vigilCandleReady),
    confirmed: Boolean(rsvp.confirmed),
    authorizedUids,
    updatedAt: serverTimestamp(),
  };

  if (rsvp.forCandidateName) {
    payload.forCandidateName = clampString(rsvp.forCandidateName, BLUEPRINT_LIMITS.displayName);
  }
  if (rsvp.notes) {
    payload.notes = clampString(rsvp.notes, BLUEPRINT_LIMITS.remarks);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, {
        ...payload,
        createdByUid: safeUid,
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

export async function deleteSalubongConfirmationInFirestore(
  weekendId: string,
  rsvpId: string
): Promise<void> {
  const safeWeekendId = sanitizeFirestoreId(weekendId, 'wknd');
  const safeRsvpId = sanitizeFirestoreId(rsvpId, 'sal');
  const path = `weekends/${safeWeekendId}/salubongConfirmations/${safeRsvpId}`;
  try {
    await deleteDoc(doc(db, 'weekends', safeWeekendId, 'salubongConfirmations', safeRsvpId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Builds deterministic initial registrations for a Weekend from existing store candidates
 * and prayer matches (zero residential street addresses, clean RA 10173 flags).
 */
export function buildInitialRegistrationsForWeekend(
  weekendId: string,
  candidates: CandidateCouple[],
  prayerMatches: CandidatePrayerMatch[]
): WeekendRegistration[] {
  const nowIso = new Date().toISOString();
  const batchCandidates = candidates.filter((c) => c.weekendId === weekendId);
  const matchByCand = new Map(
    prayerMatches.filter((m) => m.weekendId === weekendId).map((m) => [m.candidateId, m])
  );

  if (batchCandidates.length > 0) {
    return batchCandidates.map((c, idx) => {
      const prayerMatch = matchByCand.get(c.id);
      const feeStatus =
        c.regFeeStatus === 'paid'
          ? 'paid'
          : c.regFeeStatus === 'partial'
            ? 'partial'
            : 'unpaid';
      const status =
        c.pipelineStage === 'inquired'
          ? 'inquiry'
          : c.pipelineStage === 'invited_sponsor'
            ? 'inquiry'
            : 'confirmed';

      return {
        id: `reg-${c.id}`,
        weekendId,
        registeredBy: c.sponsorCouple || 'Self-registered',
        applicantType: 'couple',
        husbandName: c.husbandName,
        husbandNickname: c.husbandNickname,
        wifeName: c.wifeName,
        wifeNickname: c.wifeNickname,
        anniversaryDate: c.weddingAnniversary,
        homeParish: c.homeParish,
        cellphoneNumber: c.contactNumber,
        hasWhatsApp: true,
        hasViber: idx % 2 === 0,
        messengerName: `${c.husbandNickname} & ${c.wifeNickname} ${c.husbandName.split(' ').slice(-1)[0] ?? ''}`.trim(),
        retainPhonePostWeekend: c.retainPhonePostWeekend ?? idx % 2 === 0,
        registrationFeeStatus: feeStatus,
        amountPaid: c.amountPaid,
        paymentReference: c.amountPaid > 0 ? `GCASH-${2401 + idx}` : '',
        prayerCoupleName: prayerMatch?.prayerCoupleDisplayName ?? c.sponsorCouple ?? '',
        prayerCoupleProfileId: prayerMatch?.prayerProfileId ?? '',
        palancaReady: prayerMatch?.palancaLetterReceived ?? c.palancaReceived,
        vigilCandleReady: idx < 3,
        dietaryRestrictions: c.dietaryRestrictions,
        medicalMobilityNotes: c.medicalMobilityNotes,
        emergencyContactName: '',
        emergencyContactPhone: '',
        roomAssignment: c.roomNumber,
        status,
        remarks:
          c.medicalMobilityNotes && c.medicalMobilityNotes !== 'None'
            ? c.medicalMobilityNotes
            : c.dietaryRestrictions && c.dietaryRestrictions !== 'None'
              ? `Dietary: ${c.dietaryRestrictions}`
              : 'Follow-up welcome kit sent via Viber/Messenger.',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    });
  }

  // Fallback realistic seed for primary upcoming batch when store candidates are empty
  if (weekendId === 'wknd-feb-27') {
    return [
      {
        id: 'reg-seed-1',
        weekendId,
        registeredBy: 'Noy❤️Rona Tobias',
        applicantType: 'couple',
        husbandName: 'Jay Layug',
        husbandNickname: 'Jay',
        wifeName: 'Goyi Layug',
        wifeNickname: 'Goyi',
        anniversaryDate: '2014-05-18',
        homeParish: "St. Andrew's Cathedral, Parañaque",
        cellphoneNumber: '+63 917 221 4401',
        hasWhatsApp: true,
        hasViber: true,
        messengerName: 'Jay Layug',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'paid',
        amountPaid: 12000,
        paymentReference: 'BPI-88412',
        prayerCoupleName: 'Noy❤️Rona Tobias',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'No pork (hypertension)',
        medicalMobilityNotes: 'Ground floor preferred (mild knee pain)',
        emergencyContactName: 'Mina Layug (Sister)',
        emergencyContactPhone: '+63 917 500 1291',
        roomAssignment: '102',
        status: 'confirmed',
        remarks: 'Ground floor room requested; palanca letters collected.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-seed-2',
        weekendId,
        registeredBy: 'Benjie❤️Chita Datoc',
        applicantType: 'couple',
        husbandName: 'Doods Albis',
        husbandNickname: 'Doods',
        wifeName: 'Rochelle Albis',
        wifeNickname: 'Chelle',
        anniversaryDate: '2018-11-24',
        homeParish: 'Presentation of the Child Jesus, BF Homes',
        cellphoneNumber: '+63 917 889 3320',
        hasWhatsApp: true,
        hasViber: false,
        messengerName: 'Rochelle Albis',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'paid',
        amountPaid: 12000,
        paymentReference: 'GCASH-99210',
        prayerCoupleName: 'Benjie❤️Chita Datoc',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'Shellfish allergy (Wife)',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Marco Albis',
        emergencyContactPhone: '+63 917 884 1102',
        roomAssignment: '104',
        status: 'confirmed',
        remarks: 'Flagged shellfish allergy with Villa Silvina kitchen.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-seed-3',
        weekendId,
        registeredBy: 'Rolly❤️Joyce Delos Reyes',
        applicantType: 'couple',
        husbandName: 'Ramoncito Dizon',
        husbandNickname: 'Mon',
        wifeName: 'Evelyn Dizon',
        wifeNickname: 'Lyn',
        anniversaryDate: '2001-12-08',
        homeParish: 'San Antonio de Padua, Better Living',
        cellphoneNumber: '+63 918 552 1094',
        hasWhatsApp: false,
        hasViber: true,
        messengerName: 'Mon & Lyn Dizon',
        retainPhonePostWeekend: false,
        registrationFeeStatus: 'partial',
        amountPaid: 6000,
        paymentReference: 'BDO-55109',
        prayerCoupleName: 'Rolly❤️Joyce Delos Reyes',
        palancaReady: true,
        vigilCandleReady: false,
        dietaryRestrictions: 'Low sugar (Husband)',
        medicalMobilityNotes: 'Needs bedside outlet for CPAP',
        emergencyContactName: 'Paolo Dizon (Son)',
        emergencyContactPhone: '+63 918 331 9980',
        roomAssignment: '106',
        status: 'confirmed',
        remarks: 'Balance due at T-7; bedside extension cord requested.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-seed-4',
        weekendId,
        registeredBy: 'Self-registered',
        applicantType: 'couple',
        husbandName: 'Angelo Pascual',
        husbandNickname: 'Gelo',
        wifeName: 'Katrina Pascual',
        wifeNickname: 'Kat',
        anniversaryDate: '2020-02-14',
        homeParish: 'Resurrection of Our Lord, BF Homes',
        cellphoneNumber: '+63 917 611 7742',
        hasWhatsApp: true,
        hasViber: true,
        messengerName: 'Kat Pascual',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'paid',
        amountPaid: 12000,
        paymentReference: 'GCASH-77421',
        prayerCoupleName: 'Chino❤️Inca Oliva',
        palancaReady: false,
        vigilCandleReady: false,
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Lina Pascual',
        emergencyContactPhone: '+63 917 209 4412',
        roomAssignment: '201',
        status: 'confirmed',
        remarks: 'Awaiting family palanca letters from sponsor.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-seed-5',
        weekendId,
        registeredBy: 'Vic❤️Marivic Aquino',
        applicantType: 'couple',
        husbandName: 'Fernando Salazar',
        husbandNickname: 'Nando',
        wifeName: 'Josephine Salazar',
        wifeNickname: 'Josie',
        anniversaryDate: '2009-06-21',
        homeParish: 'Our Lady of Peace, San Dionisio',
        cellphoneNumber: '+63 917 334 9081',
        hasWhatsApp: true,
        hasViber: false,
        messengerName: 'Josie Salazar',
        retainPhonePostWeekend: false,
        registrationFeeStatus: 'unpaid',
        amountPaid: 0,
        paymentReference: '',
        prayerCoupleName: 'Vic❤️Marivic Aquino',
        palancaReady: false,
        vigilCandleReady: false,
        dietaryRestrictions: 'Vegetarian (Wife)',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Rico Salazar',
        emergencyContactPhone: '+63 917 309 1121',
        roomAssignment: '203',
        status: 'confirmed',
        remarks: 'Confirming work leave; deposit promised Friday.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-seed-6',
        weekendId,
        registeredBy: 'Fr. Edgar Moron',
        applicantType: 'priest',
        husbandName: 'Fr. Marco Villanueva',
        husbandNickname: 'Fr. Marco',
        wifeName: '',
        wifeNickname: '',
        anniversaryDate: '2017-04-29',
        homeParish: 'Mary Immaculate Parish, Las Piñas',
        cellphoneNumber: '+63 917 704 2218',
        hasWhatsApp: true,
        hasViber: true,
        messengerName: 'Fr. Marco V.',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'waived_sponsored',
        amountPaid: 0,
        paymentReference: 'DIOCESE-CLERGY-SPONSOR',
        prayerCoupleName: 'Eric❤️Judy Saclamitao',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Parish Office',
        emergencyContactPhone: '+63 2 8801 4412',
        roomAssignment: 'Clergy Suite A',
        status: 'confirmed',
        remarks: 'Sponsored clergy slot; solo room assigned.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-seed-7',
        weekendId,
        registeredBy: 'Billy❤️Malou Malaiba',
        applicantType: 'couple',
        husbandName: 'Dennis Tolentino',
        husbandNickname: 'Den',
        wifeName: 'Rowena Tolentino',
        wifeNickname: 'Weng',
        anniversaryDate: '2012-09-15',
        homeParish: 'St. Joseph Parish, Las Piñas',
        cellphoneNumber: '+63 917 905 6621',
        hasWhatsApp: false,
        hasViber: true,
        messengerName: 'Weng Tolentino',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'partial',
        amountPaid: 6000,
        paymentReference: 'GCASH-66210',
        prayerCoupleName: 'Billy❤️Malou Malaiba',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Grace Tolentino',
        emergencyContactPhone: '+63 917 905 1104',
        roomAssignment: '205',
        status: 'inquiry',
        remarks: 'Checking babysitter schedule for Saturday morning.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
  }

  return [];
}

function addDaysToIso(baseIsoDate: string, deltaDays: number): string {
  const parsed = new Date(`${baseIsoDate || '2027-02-27'}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return baseIsoDate || '';
  const target = new Date(parsed.getTime() + deltaDays * 86400000);
  return target.toISOString().slice(0, 10);
}

export function buildInitialTasksForWeekend(
  weekend: WeekendBatch,
  preWeekendTasks: PreWeekendTask[]
): WeekendTaskItem[] {
  const nowIso = new Date().toISOString();
  const matching = preWeekendTasks.filter((t) => t.weekendId === weekend.id);

  if (matching.length > 0) {
    return matching
      .sort((a, b) => b.targetTMinusDays - a.targetTMinusDays)
      .map((t, idx) => ({
        id: `tsk-${t.id}`,
        weekendId: weekend.id,
        title: t.title,
        milestoneTag:
          t.targetTMinusDays === 0
            ? 'Day 1 Paraphernalia & Liturgy Kit'
            : `T-${t.targetTMinusDays} ${t.track.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
        tMinusDays: t.targetTMinusDays,
        assignee: t.assignedCoupleName,
        dueDate: addDaysToIso(weekend.startDate, -t.targetTMinusDays),
        completed: t.status === 'completed',
        notes: t.description,
        sortOrder: idx + 1,
        createdAt: nowIso,
        updatedAt: nowIso,
      }));
  }

  return [
    {
      id: `tsk-${weekend.id}-1`,
      weekendId: weekend.id,
      title: 'Confirm retreat house reservation & settle initial venue deposit',
      milestoneTag: 'T-30 Venue Deposit',
      tMinusDays: 30,
      assignee: 'Dado❤️Cory Hipolito',
      dueDate: addDaysToIso(weekend.startDate, -30),
      completed: true,
      notes: 'Verify meal headcount deadline and conference hall projector setup.',
      sortOrder: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `tsk-${weekend.id}-2`,
      weekendId: weekend.id,
      title: 'Verify Presenting Team talk outlines locked with Pillar 2 & Priest',
      milestoneTag: 'T-21 Talk Lock Check',
      tMinusDays: 21,
      assignee: 'Jonathan❤️Eden Catalla',
      dueDate: addDaysToIso(weekend.startDate, -21),
      completed: true,
      notes: 'Confirm 1st, 2nd, 3rd Setters & Presenting Priest manuscripts.',
      sortOrder: 2,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `tsk-${weekend.id}-3`,
      weekendId: weekend.id,
      title: 'Prepare prayer slips, vigil scroll & confirm Prayer Couple Salubong attendance',
      milestoneTag: 'T-7 Prayer Slips & Vigil Scroll',
      tMinusDays: 7,
      assignee: 'Benjie❤️Chita Datoc',
      dueDate: addDaysToIso(weekend.startDate, -7),
      completed: false,
      notes: 'Cross-check Palanca bundles and Vigil Candles for every confirmed couple.',
      sortOrder: 3,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `tsk-${weekend.id}-4`,
      weekendId: weekend.id,
      title: 'Pack notebooks, pens, crucifix, candles, altar linens & Liturgy Kit',
      milestoneTag: 'Day 1 Paraphernalia & Liturgy Kit',
      tMinusDays: 0,
      assignee: 'Eric❤️Judy Saclamitao',
      dueDate: weekend.startDate,
      completed: false,
      notes: 'Double-check Mass wine, hosts, bell, and nametag lanyards.',
      sortOrder: 4,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export function buildInitialSalubongForWeekend(
  weekendId: string,
  sundayRsvps: SundayCommunityRsvp[]
): SalubongConfirmation[] {
  const nowIso = new Date().toISOString();
  const matching = sundayRsvps.filter((r) => r.weekendId === weekendId && r.attendingSalubong);
  if (matching.length > 0) {
    return matching.map((r, idx) => ({
      id: `sal-${r.id}`,
      weekendId,
      attendeeName: r.coupleOrMemberName,
      role: r.isPrayerCouple ? 'prayer_couple' : 'community_member',
      forCandidateName: r.assignedCandidateLabel ?? '',
      headcount: r.headcount || 2,
      palancaReady: r.isPrayerCouple ? idx % 2 === 0 : true,
      vigilCandleReady: r.isPrayerCouple ? idx < 2 : false,
      confirmed: true,
      notes: r.loveCircleName ? `Love Circle: ${r.loveCircleName}` : '',
      createdAt: r.createdAt || nowIso,
      updatedAt: nowIso,
    }));
  }

  if (weekendId === 'wknd-feb-27') {
    return [
      {
        id: 'sal-seed-1',
        weekendId,
        attendeeName: 'Noy❤️Rona Tobias',
        role: 'prayer_couple',
        forCandidateName: 'Jay & Goyi Layug',
        headcount: 2,
        palancaReady: true,
        vigilCandleReady: true,
        confirmed: true,
        notes: 'Bringing welcome flowers & Palanca bundle.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sal-seed-2',
        weekendId,
        attendeeName: 'Benjie❤️Chita Datoc',
        role: 'prayer_couple',
        forCandidateName: 'Doods & Rochelle Albis',
        headcount: 2,
        palancaReady: true,
        vigilCandleReady: true,
        confirmed: true,
        notes: 'Confirmed for 1:30 PM Enrichment & 3:30 PM Salubong.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sal-seed-3',
        weekendId,
        attendeeName: 'Rolly❤️Joyce Delos Reyes',
        role: 'prayer_couple',
        forCandidateName: 'Ramoncito & Evelyn Dizon',
        headcount: 2,
        palancaReady: true,
        vigilCandleReady: false,
        confirmed: true,
        notes: 'Needs Vigil Candle pickup at venue registration.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sal-seed-4',
        weekendId,
        attendeeName: 'Eric❤️Judy Saclamitao',
        role: 'prayer_couple',
        forCandidateName: 'Fr. Marco Villanueva',
        headcount: 2,
        palancaReady: true,
        vigilCandleReady: true,
        confirmed: true,
        notes: 'Choir + Prayer Couple for Fr. Marco.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sal-seed-5',
        weekendId,
        attendeeName: 'Dado❤️Cory Hipolito',
        role: 'community_member',
        forCandidateName: '',
        headcount: 2,
        palancaReady: false,
        vigilCandleReady: false,
        confirmed: true,
        notes: 'Salubong hall setup & merienda coordination.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
  }

  return [];
}

export function resolveWeekendPresentingTeam(
  weekend: WeekendBatch,
  weekendTeams: WeekendTeamAssignment[]
): {
  presentingCouple1: string;
  presentingCouple2: string;
  presentingCouple3: string;
  presentingPriest: string;
  adminCouple: string;
  pillar2Synced: boolean;
} {
  const batchTeams = weekendTeams.filter((t) => t.weekendId === weekend.id);
  const findRole = (role: WeekendTeamAssignment['roleType']) =>
    batchTeams.find((t) => t.roleType === role)?.coupleOrPriestName ?? '';

  const c1 = weekend.presentingCouple1 ?? findRole('set_1');
  const c2 = weekend.presentingCouple2 ?? findRole('set_2');
  const c3 = weekend.presentingCouple3 ?? findRole('set_3_mentor');
  const priest = weekend.presentingPriest ?? findRole('presenting_priest');
  const admin = weekend.adminCouple ?? findRole('coordinators') ?? c3;

  return {
    presentingCouple1: c1,
    presentingCouple2: c2,
    presentingCouple3: c3,
    presentingPriest: priest,
    adminCouple: admin,
    pillar2Synced:
      typeof weekend.pillar2Synced === 'boolean'
        ? weekend.pillar2Synced
        : Boolean(c1 && c2 && c3 && priest),
  };
}
