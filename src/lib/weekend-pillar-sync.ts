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
  auth,
  clampString,
  db,
  handleFirestoreError,
  sanitizeFirestoreId,
} from '@/lib/firebase';
import { sha256Hex, type AuditLogEntry } from '@/lib/audit-chain';
import { appendChainedPillar4AuditLog } from '@/lib/pillar4-structure-firestore';
import { syncWeekendToFirestore } from '@/lib/firebase-sync';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import { buildNonPiiTombstoneKeys, hashTombstoneKey } from '@/lib/weekend-registration-merge';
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
    needsFinancialAssistance: Boolean(data.needsFinancialAssistance),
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
    onError?: (err: Error & { code?: string }, scope: 'registrations' | 'tasks' | 'salubong') => void;
    isWeekendCoordinatorOrZet?: boolean;
  }
): () => void {
  const safeWeekendId = sanitizeFirestoreId(weekendId, 'wknd');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const unsubs: Unsubscribe[] = [];
  const canListAllRegistrations = Boolean(
    isBootstrappedZet || callbacks.isWeekendCoordinatorOrZet
  );

  const regCol = collection(db, 'weekends', safeWeekendId, 'registrations');
  const regQuery = canListAllRegistrations
    ? query(regCol, limit(200))
    : query(regCol, where('authorizedUids', 'array-contains', safeUid), limit(200));

  unsubs.push(
    onSnapshot(
      regQuery,
      (snap) => {
        const items = snap.docs.map((d) => mapDocToRegistration(d.id, safeWeekendId, d.data()));
        callbacks.onRegistrations(items);
      },
      (err) => {
        if (callbacks.onError) {
          callbacks.onError(err as Error & { code?: string }, 'registrations');
        } else {
          console.warn('Registrations listener notice:', err.message);
        }
      }
    )
  );

  const taskCol = collection(db, 'weekends', safeWeekendId, 'tasks');
  const taskQuery = isBootstrappedZet
    ? query(taskCol, limit(200))
    : query(taskCol, where('authorizedUids', 'array-contains', safeUid), limit(200));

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
        if (callbacks.onError) {
          callbacks.onError(err as Error & { code?: string }, 'tasks');
        } else {
          console.warn('Tasks listener notice:', err.message);
        }
      }
    )
  );

  const salCol = collection(db, 'weekends', safeWeekendId, 'salubongConfirmations');
  const salQuery = isBootstrappedZet
    ? query(salCol, limit(200))
    : query(salCol, where('authorizedUids', 'array-contains', safeUid), limit(200));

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

/**
 * Lightweight listener for `/weekends/{weekendId}/registrations` used by FirebaseProvider
 * to hydrate authoritative coordinator edits into `useCommunioStore.candidates`.
 */
export function subscribeWeekendRegistrations(
  weekendId: string,
  onRegistrations: (items: WeekendRegistration[]) => void,
  onError?: (err: Error & { code?: string }) => void
): () => void {
  const safeWeekendId = sanitizeFirestoreId(weekendId, 'wknd');
  const regQuery = query(
    collection(db, 'weekends', safeWeekendId, 'registrations'),
    limit(200)
  );
  return onSnapshot(
    regQuery,
    (snap) => {
      const items = snap.docs.map((d) => mapDocToRegistration(d.id, safeWeekendId, d.data()));
      onRegistrations(items);
    },
    (err) => {
      if (onError) {
        onError(err as Error & { code?: string });
      } else {
        console.warn('Weekend registrations listener notice:', err.message);
      }
    }
  );
}

/**
 * Converts a Zustand `CandidateCouple` into the Firestore `/weekends/{id}/registrations/{regId}` shape
 * so edits in Pillar1Modals (`Answering the Call`) persist cleanly across Hub, `/weekend`, and devices.
 */
export function candidateCoupleToWeekendRegistration(
  cand: CandidateCouple,
  options?: { prayerCoupleName?: string }
): WeekendRegistration {
  const isClergy = cand.applicantType === 'priest' || cand.applicantType === 'religious';
  const nowIso = new Date().toISOString();
  const status: WeekendRegistration['status'] =
    cand.pipelineStage === 'cancelled'
      ? 'cancelled'
      : cand.pipelineStage === 'waitlisted'
        ? 'waitlisted'
        : cand.pipelineStage === 'inquired'
          ? 'inquiry'
          : 'confirmed';

  const registrationFeeStatus: WeekendRegistration['registrationFeeStatus'] =
    cand.regFeeStatus === 'paid'
      ? 'paid'
      : cand.regFeeStatus === 'partial'
        ? 'partial'
        : 'unpaid';

  // Extract phone portion if contactNumber was composed as "phone · Messenger: ... · email"
  const firstSegment = (cand.contactNumber || '').split('·')[0]?.trim() || '';
  const messengerMatch = (cand.contactNumber || '').match(/Messenger:\s*([^·]+)/i);

  return {
    id: cand.id,
    weekendId: cand.weekendId,
    registeredBy: cand.sponsorCouple?.trim() || 'Self-registered',
    applicantType: cand.applicantType ?? (isClergy ? 'priest' : 'couple'),
    husbandName: cand.husbandName?.trim() || 'Prospective Attendee',
    husbandNickname: cand.husbandNickname?.trim() || undefined,
    wifeName: isClergy ? '' : cand.wifeName?.trim() || '',
    wifeNickname: isClergy ? undefined : cand.wifeNickname?.trim() || undefined,
    anniversaryDate: cand.weddingAnniversary?.trim() || undefined,
    homeParish: cand.homeParish?.trim() || undefined,
    cellphoneNumber: firstSegment,
    hasWhatsApp: false,
    hasViber: false,
    messengerName: messengerMatch?.[1]?.trim() || '',
    retainPhonePostWeekend: Boolean(cand.retainPhonePostWeekend),
    registrationFeeStatus,
    amountPaid: Math.max(0, Number(cand.amountPaid ?? 0)),
    needsFinancialAssistance: Boolean(cand.needsFinancialAssistance),
    prayerCoupleName: options?.prayerCoupleName?.trim() || '',
    palancaReady: Boolean(cand.palancaReceived),
    dietaryRestrictions: cand.dietaryRestrictions?.trim() || undefined,
    medicalMobilityNotes: cand.medicalMobilityNotes?.trim() || undefined,
    roomAssignment:
      cand.roomNumber && cand.roomNumber.trim() && cand.roomNumber.trim().toUpperCase() !== 'TBD'
        ? cand.roomNumber.trim()
        : undefined,
    status,
    remarks: cand.email?.trim() || '',
    createdAt: cand.submittedAt || nowIso,
    updatedAt: nowIso,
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
    needsFinancialAssistance: Boolean(registration.needsFinancialAssistance),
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

export interface PublicWeekendApplicationInput {
  id: string;
  weekendId: string;
  weekendTitle: string;
  applicantType: 'couple' | 'priest' | 'religious';
  husbandName: string;
  husbandNickname?: string;
  wifeName: string;
  wifeNickname?: string;
  anniversaryDate?: string;
  homeParish: string;
  cellphoneNumber: string;
  email: string;
  hasWhatsApp: boolean;
  hasViber: boolean;
  messengerName: string;
  retainPhonePostWeekend: boolean;
  prayerCoupleName?: string;
  dietaryRestrictions?: string;
  medicalMobilityNotes?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  remarks?: string;
  registeredBy: string;
  submittedByUid?: string;
}

/**
 * Persists a public `/apply` Weekend registration directly into
 * `/publicWeekendApplications/{applicationId}` in Cloud Firestore.
 * Works for both unauthenticated public guests and signed-in members.
 */
export async function submitPublicWeekendApplicationToFirestore(
  input: PublicWeekendApplicationInput
): Promise<string> {
  const safeAppId = sanitizeFirestoreId(input.id, 'apply');
  const safeWeekendId = sanitizeFirestoreId(input.weekendId, 'wknd');
  const path = `publicWeekendApplications/${safeAppId}`;
  const ref = doc(db, 'publicWeekendApplications', safeAppId);

  const payload: Record<string, unknown> = {
    id: safeAppId,
    weekendId: safeWeekendId,
    weekendTitle: clampString(input.weekendTitle || 'WWME Marriage Encounter Weekend', BLUEPRINT_LIMITS.weekendTitle),
    applicantType: input.applicantType,
    husbandName: clampString(input.husbandName || 'Prospective Attendee', BLUEPRINT_LIMITS.displayName),
    wifeName: clampString(input.wifeName || '', BLUEPRINT_LIMITS.displayName),
    homeParish: clampString(input.homeParish || '', BLUEPRINT_LIMITS.homeParish),
    cellphoneNumber: clampString(input.cellphoneNumber || '', BLUEPRINT_LIMITS.phone),
    email: clampString(input.email || '', BLUEPRINT_LIMITS.email),
    hasWhatsApp: Boolean(input.hasWhatsApp),
    hasViber: Boolean(input.hasViber),
    messengerName: clampString(input.messengerName || '', BLUEPRINT_LIMITS.messengerName),
    retainPhonePostWeekend: Boolean(input.retainPhonePostWeekend),
    consentGiven: true,
    status: 'pending_review',
    registeredBy: clampString(input.registeredBy || 'Public Web Portal (/apply)', BLUEPRINT_LIMITS.displayName),
    source: 'portal_apply',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.husbandNickname) payload.husbandNickname = clampString(input.husbandNickname, 64);
  if (input.wifeNickname) payload.wifeNickname = clampString(input.wifeNickname, 64);
  if (input.anniversaryDate) payload.anniversaryDate = clampString(input.anniversaryDate, BLUEPRINT_LIMITS.dateString);
  if (input.prayerCoupleName) payload.prayerCoupleName = clampString(input.prayerCoupleName, BLUEPRINT_LIMITS.displayName);
  if (input.dietaryRestrictions) {
    payload.dietaryRestrictions = clampString(input.dietaryRestrictions, BLUEPRINT_LIMITS.dietaryRestrictions);
  }
  if (input.medicalMobilityNotes) {
    payload.medicalMobilityNotes = clampString(input.medicalMobilityNotes, BLUEPRINT_LIMITS.medicalMobilityNotes);
  }
  if (input.emergencyContactName) {
    payload.emergencyContactName = clampString(input.emergencyContactName, BLUEPRINT_LIMITS.emergencyContactName);
  }
  if (input.emergencyContactPhone) {
    payload.emergencyContactPhone = clampString(input.emergencyContactPhone, BLUEPRINT_LIMITS.phone);
  }
  if (input.remarks) payload.remarks = clampString(input.remarks, BLUEPRINT_LIMITS.remarks);
  if (input.submittedByUid) payload.submittedByUid = sanitizeFirestoreId(input.submittedByUid, 'usr');

  try {
    await setDoc(ref, payload);
    return safeAppId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function mapPublicApplicationDocToRegistration(
  id: string,
  data: DocumentData
): WeekendRegistration {
  const nowIso = new Date().toISOString();
  const applicantType =
    data.applicantType === 'priest' || data.applicantType === 'religious'
      ? data.applicantType
      : 'couple';
  const emailTag = typeof data.email === 'string' && data.email.trim() ? `Email: ${data.email.trim()}` : '';
  const baseRemarks = typeof data.remarks === 'string' ? data.remarks.trim() : '';
  const combinedRemarks = [emailTag, baseRemarks, '[Web Portal /apply]']
    .filter(Boolean)
    .join(' · ')
    .slice(0, BLUEPRINT_LIMITS.remarks);

  return {
    id,
    weekendId: typeof data.weekendId === 'string' ? data.weekendId : '',
    registeredBy: typeof data.registeredBy === 'string' ? data.registeredBy : 'Public Web Portal (/apply)',
    applicantType,
    husbandName: typeof data.husbandName === 'string' ? data.husbandName : '',
    husbandNickname: typeof data.husbandNickname === 'string' ? data.husbandNickname : '',
    wifeName: typeof data.wifeName === 'string' ? data.wifeName : '',
    wifeNickname: typeof data.wifeNickname === 'string' ? data.wifeNickname : '',
    anniversaryDate: typeof data.anniversaryDate === 'string' ? data.anniversaryDate : '',
    homeParish: typeof data.homeParish === 'string' ? data.homeParish : '',
    email: typeof data.email === 'string' ? data.email.trim() : '',
    cellphoneNumber: typeof data.cellphoneNumber === 'string' ? data.cellphoneNumber : '',
    hasWhatsApp: Boolean(data.hasWhatsApp),
    hasViber: Boolean(data.hasViber),
    messengerName: typeof data.messengerName === 'string' ? data.messengerName : '',
    retainPhonePostWeekend: Boolean(data.retainPhonePostWeekend),
    registrationFeeStatus: 'unpaid',
    amountPaid: 0,
    prayerCoupleName: typeof data.prayerCoupleName === 'string' ? data.prayerCoupleName : '',
    dietaryRestrictions: typeof data.dietaryRestrictions === 'string' ? data.dietaryRestrictions : '',
    medicalMobilityNotes: typeof data.medicalMobilityNotes === 'string' ? data.medicalMobilityNotes : '',
    emergencyContactName: typeof data.emergencyContactName === 'string' ? data.emergencyContactName : '',
    emergencyContactPhone: typeof data.emergencyContactPhone === 'string' ? data.emergencyContactPhone : '',
    status: data.status === 'archived' ? 'cancelled' : 'inquiry',
    remarks: combinedRemarks,
    createdAt: timestampToIso(data.createdAt, nowIso),
    updatedAt: timestampToIso(data.updatedAt, nowIso),
  };
}

/**
 * Real-time subscription for Pillar 1 Weekend Coordinators & ZET to receive
 * all public `/apply` submissions stored in `/publicWeekendApplications`.
 */
export function subscribePublicWeekendApplications(
  weekendId: string | null,
  onApplications: (items: WeekendRegistration[]) => void,
  onError?: (err: Error & { code?: string }) => void
): () => void {
  const appsCol = collection(db, 'publicWeekendApplications');
  const q = weekendId
    ? query(appsCol, where('weekendId', '==', sanitizeFirestoreId(weekendId, 'wknd')), limit(200))
    : query(appsCol, limit(200));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .filter((d) => d.data().status !== 'imported' && d.data().status !== 'archived')
        .map((d) => mapPublicApplicationDocToRegistration(d.id, d.data()));
      onApplications(items);
    },
    (err) => {
      const typedErr = err as Error & { code?: string };
      if (onError) {
        onError(typedErr);
      } else {
        console.error(
          '[subscribePublicWeekendApplications] Firestore listener error:',
          typedErr.code ?? 'unknown',
          typedErr.message
        );
      }
    }
  );
}

export async function markPublicWeekendApplicationStatusInFirestore(
  applicationId: string,
  status: 'pending_review' | 'imported' | 'archived',
  importedRegistrationId?: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(applicationId, 'apply');
  const path = `publicWeekendApplications/${safeId}`;
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (importedRegistrationId) {
    payload.importedRegistrationId = sanitizeFirestoreId(importedRegistrationId, 'reg');
  }
  try {
    await updateDoc(doc(db, 'publicWeekendApplications', safeId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublicWeekendApplicationInFirestore(
  applicationId: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(applicationId, 'apply');
  const path = `publicWeekendApplications/${safeId}`;
  try {
    await deleteDoc(doc(db, 'publicWeekendApplications', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface DeletedRegistrationTombstoneInput {
  weekendId: string;
  originalId: string;
  dedupeKeys: string[];
  deletedByRole: string;
  deletedByUid: string;
  reason?: string;
}

/**
 * Persists a strictly zero-PII tombstone in `/deletedRegistrationTombstones/{tombstoneId}`
 * so deleted test/cancelled registrations are never re-imported on reload or Google Sheets sync.
 */
export async function writeDeletedRegistrationTombstoneInFirestore(
  input: DeletedRegistrationTombstoneInput
): Promise<string> {
  const safeWeekendId = sanitizeFirestoreId(input.weekendId, 'wknd');
  const safeOriginalId = clampString(input.originalId || 'reg', 128);
  const safeUid = sanitizeFirestoreId(input.deletedByUid, 'usr');
  const cleanKeys = Array.from(
    new Set(
      input.dedupeKeys
        .map((k) => clampString(k, 200))
        .filter((k) => k.length > 0 && !k.startsWith('email:'))
        .map((k) => hashTombstoneKey(k))
        .filter(Boolean)
    )
  ).slice(0, 10);
  if (cleanKeys.length === 0) {
    cleanKeys.push(hashTombstoneKey(`id:${safeOriginalId}`));
  }

  const hashSeed = `${safeWeekendId}|${cleanKeys.join('|')}`;
  const tombstoneId = sanitizeFirestoreId(
    `tomb_${sha256Hex(hashSeed).slice(0, 24)}`,
    'tomb'
  );
  const path = `deletedRegistrationTombstones/${tombstoneId}`;
  const ref = doc(db, 'deletedRegistrationTombstones', tombstoneId);

  const payload: Record<string, unknown> = {
    id: tombstoneId,
    weekendId: safeWeekendId,
    dedupeKeys: cleanKeys,
    originalId: safeOriginalId,
    deletedAt: serverTimestamp(),
    deletedByRole: clampString(input.deletedByRole || 'pillar_weekend', 64),
    deletedByUid: safeUid,
  };
  if (input.reason?.trim()) {
    payload.reason = clampString(input.reason, 160);
  }

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, payload);
    }
    return tombstoneId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Real-time subscription to `/deletedRegistrationTombstones` for Pillar 1 & ZET so
 * every coordinator's device stays synchronized on suppressed/deleted registrations.
 */
export function subscribeDeletedRegistrationTombstones(
  onKeys: (keys: string[]) => void,
  onError?: (err: Error & { code?: string }) => void
): () => void {
  const tombCol = collection(db, 'deletedRegistrationTombstones');
  const q = query(tombCol, limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const keySet = new Set<string>();
      for (const d of snap.docs) {
        const data = d.data();
        if (typeof data.originalId === 'string' && data.originalId.trim()) {
          keySet.add(hashTombstoneKey(`id:${data.originalId.trim()}`));
        }
        if (Array.isArray(data.dedupeKeys)) {
          for (const rawKey of data.dedupeKeys) {
            if (typeof rawKey === 'string' && rawKey.trim()) {
              keySet.add(rawKey.trim());
            }
          }
        }
      }
      onKeys(Array.from(keySet));
    },
    (err) => {
      const typedErr = err as Error & { code?: string };
      if (onError) {
        onError(typedErr);
      } else {
        console.warn('[subscribeDeletedRegistrationTombstones] listener notice:', typedErr.message);
      }
    }
  );
}

export interface SafeDeleteRegistrationParams {
  weekendId: string;
  registrationId: string;
  applicantType?: 'couple' | 'priest' | 'religious';
  husbandName: string;
  wifeName?: string;
  source?: CandidateCouple['source'];
  additionalPublicAppIds?: string[];
  reason?: string;
  actorRole: string;
  existingAuditLogs: AuditLogEntry[];
}

export interface SafeDeleteRegistrationResult {
  ok: boolean;
  tombstoneKeys: string[];
  auditEntry?: AuditLogEntry;
  error?: string;
}

function isFirestorePermissionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  return /permission[_-]?denied/i.test(`${code} ${msg}`);
}

/**
 * Safely deletes a Weekend registration across Cloud Firestore (`/deletedRegistrationTombstones`,
 * `/publicWeekendApplications`, and `/weekends/{weekendId}/registrations`) and appends a
 * strictly zero-PII `DELETE` entry to Firestore `/auditLogs`.
 * Never silently swallows `PERMISSION_DENIED` errors.
 */
export async function deleteRegistrationAcrossFirestoreAndAudit(
  params: SafeDeleteRegistrationParams
): Promise<SafeDeleteRegistrationResult> {
  const currentUser = auth.currentUser;
  if (!currentUser || !currentUser.emailVerified) {
    return {
      ok: false,
      tombstoneKeys: [],
      error:
        'Deletion requires a verified Pillar 1 or ZET Firebase account. Please sign in before removing registrations.',
    };
  }

  const tombstoneKeys = buildNonPiiTombstoneKeys({
    id: params.registrationId,
    weekendId: params.weekendId,
    applicantType: params.applicantType,
    husbandName: params.husbandName,
    wifeName: params.wifeName,
  });

  const cleanReason = (params.reason ?? '').trim() || 'Removed by coordinator';

  // 1. Write Firestore tombstone FIRST — verifies real Pillar 1/ZET Firestore write permission
  //    and guarantees Google Sheets sync will never re-import this deleted entry.
  try {
    await writeDeletedRegistrationTombstoneInFirestore({
      weekendId: params.weekendId,
      originalId: params.registrationId,
      dedupeKeys: tombstoneKeys,
      deletedByRole: params.actorRole,
      deletedByUid: currentUser.uid,
      reason: cleanReason,
    });
  } catch (err) {
    const isDenied = isFirestorePermissionError(err);
    return {
      ok: false,
      tombstoneKeys: [],
      error: isDenied
        ? 'Permission denied by Firestore. Role Switcher previews cannot delete live records — sign in with a verified Pillar 1 or ZET account.'
        : 'Could not save deletion record to Cloud Firestore. Please check your connection and try again.',
    };
  }

  // 2. Delete from `/publicWeekendApplications` if this came from /apply or matched public app IDs
  const publicIds = new Set<string>(params.additionalPublicAppIds ?? []);
  if (
    params.registrationId.startsWith('apply-') ||
    params.source === 'firestore_public_apply'
  ) {
    publicIds.add(params.registrationId);
  }
  for (const pubId of publicIds) {
    try {
      await deletePublicWeekendApplicationInFirestore(pubId);
    } catch (err) {
      if (isFirestorePermissionError(err)) {
        return {
          ok: false,
          tombstoneKeys: [],
          error:
            'Permission denied deleting the public application document in Firestore. Sign in with a verified Pillar 1 or ZET account.',
        };
      }
    }
  }

  // 3. Delete from `/weekends/{weekendId}/registrations/{regId}` when parent weekend doc exists
  const safeWeekendId = sanitizeFirestoreId(params.weekendId, 'wknd');
  const safeRegId = sanitizeFirestoreId(params.registrationId, 'reg');
  try {
    const regRef = doc(db, 'weekends', safeWeekendId, 'registrations', safeRegId);
    const existingReg = await getDoc(regRef).catch(() => null);
    if (existingReg?.exists()) {
      await deleteWeekendRegistrationInFirestore(safeWeekendId, safeRegId);
    }
  } catch (err) {
    if (isFirestorePermissionError(err)) {
      return {
        ok: false,
        tombstoneKeys: [],
        error:
          'Permission denied deleting the Weekend registration document in Firestore. Sign in with a verified Pillar 1 or ZET account.',
      };
    }
  }

  // 4. Append strictly zero-PII `DELETE` entry to Firestore `/auditLogs` (never store applicant names)
  const isClergy =
    params.applicantType === 'priest' ||
    params.applicantType === 'religious' ||
    !(params.wifeName ?? '').trim();

  const { auditEntry } = await appendChainedPillar4AuditLog({
    existingLogs: params.existingAuditLogs,
    tabName: 'Answering the Call',
    entityType: 'weekend_registration',
    entryId: clampString(params.registrationId, 128),
    parentRecordId: safeWeekendId,
    action: 'DELETE',
    actorLabel: clampString(params.actorRole || 'pillar_weekend', 120),
    oldData: {
      id: clampString(params.registrationId, 128),
      registrationId: clampString(params.registrationId, 128),
      weekendId: safeWeekendId,
      applicantType: isClergy ? 'clergy' : 'couple',
      deletedByRole: clampString(params.actorRole || 'pillar_weekend', 64),
      reason: clampString(cleanReason, 160),
    },
    newData: null,
  });

  return {
    ok: true,
    tombstoneKeys,
    auditEntry,
  };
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
      const isPriest =
        c.applicantType === 'priest' ||
        (!c.wifeName.trim() && /^fr\.?\s/i.test(c.husbandName.trim()));
      const applicantType = c.applicantType ?? (isPriest ? 'priest' : 'couple');
      const feeStatus =
        isPriest && c.amountPaid === 0
          ? 'waived_sponsored'
          : c.regFeeStatus === 'paid'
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

      const messengerName = isPriest
        ? (c.husbandNickname || c.husbandName).trim()
        : `${c.husbandNickname} & ${c.wifeNickname} ${c.husbandName.split(' ').slice(-1)[0] ?? ''}`.trim();

      return {
        id: `reg-${c.id}`,
        weekendId,
        registeredBy: c.sponsorCouple || 'Self-registered',
        applicantType,
        husbandName: c.husbandName,
        husbandNickname: c.husbandNickname,
        wifeName: c.wifeName,
        wifeNickname: c.wifeNickname,
        anniversaryDate: c.weddingAnniversary,
        homeParish: c.homeParish,
        cellphoneNumber: c.contactNumber,
        hasWhatsApp: true,
        hasViber: idx % 2 === 0,
        messengerName,
        retainPhonePostWeekend: c.retainPhonePostWeekend ?? idx % 2 === 0,
        registrationFeeStatus: feeStatus,
        amountPaid: c.amountPaid,
        paymentReference: isPriest && c.amountPaid === 0
          ? 'DIOCESE-CLERGY-SPONSOR'
          : c.amountPaid > 0
            ? `GCASH-${2401 + idx}`
            : '',
        prayerCoupleName: prayerMatch?.prayerCoupleDisplayName ?? (isPriest ? 'Eric❤️Judy Saclamitao' : c.sponsorCouple ?? ''),
        prayerCoupleProfileId: prayerMatch?.prayerProfileId ?? '',
        palancaReady: prayerMatch?.palancaLetterReceived ?? c.palancaReceived,
        vigilCandleReady: idx < 3,
        dietaryRestrictions: c.dietaryRestrictions,
        medicalMobilityNotes: c.medicalMobilityNotes,
        emergencyContactName: isPriest ? 'Mary Immaculate Parish Office' : '',
        emergencyContactPhone: isPriest ? '+63 2 8801 4412' : '',
        roomAssignment: c.roomNumber,
        status,
        remarks: isPriest
          ? 'Sponsored diocesan clergy slot; solo room assigned.'
          : c.medicalMobilityNotes && c.medicalMobilityNotes !== 'None'
            ? c.medicalMobilityNotes
            : c.dietaryRestrictions && c.dietaryRestrictions !== 'None'
              ? `Dietary: ${c.dietaryRestrictions}`
              : 'Follow-up welcome kit sent via Viber/Messenger.',
        createdAt: nowIso,
        updatedAt: nowIso,
      };
    });
  }

  // Fallback seed of 5 simulated sign-ups (4 couples + 1 priest) for WWME DOP Feb '27
  if (weekendId === 'wknd-feb-27') {
    return [
      {
        id: 'reg-cand-feb27-1',
        weekendId,
        registeredBy: 'Noy❤️Rona Tobias',
        applicantType: 'couple',
        husbandName: 'Carlos Miguel Navarro',
        husbandNickname: 'Caloy',
        wifeName: 'Maria Teresa Navarro',
        wifeNickname: 'Tess',
        anniversaryDate: '2015-05-16',
        homeParish: 'Presentation of the Child Jesus, BF Homes',
        cellphoneNumber: '+63 917 441 8201',
        hasWhatsApp: true,
        hasViber: true,
        messengerName: 'Caloy & Tess Navarro',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'paid',
        amountPaid: 12000,
        paymentReference: 'BPI-88412',
        prayerCoupleName: 'Noy❤️Rona Tobias',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'No pork (hypertension)',
        medicalMobilityNotes: 'Ground floor preferred (mild knee pain)',
        emergencyContactName: 'Mina Navarro (Sister)',
        emergencyContactPhone: '+63 917 500 1291',
        roomAssignment: '102',
        status: 'confirmed',
        remarks: 'Ground floor room requested; palanca letters collected.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-cand-feb27-2',
        weekendId,
        registeredBy: 'Benjie❤️Chita Datoc',
        applicantType: 'couple',
        husbandName: 'Lorenzo Gabriel Soriano',
        husbandNickname: 'Enzo',
        wifeName: 'Clarissa Mae Soriano',
        wifeNickname: 'Claire',
        anniversaryDate: '2019-11-23',
        homeParish: "St. Andrew's Cathedral, Parañaque",
        cellphoneNumber: '+63 917 832 5519',
        hasWhatsApp: true,
        hasViber: false,
        messengerName: 'Clarissa Soriano',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'paid',
        amountPaid: 12000,
        paymentReference: 'GCASH-99210',
        prayerCoupleName: 'Benjie❤️Chita Datoc',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'Shellfish allergy (Wife)',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Paolo Soriano',
        emergencyContactPhone: '+63 917 884 1102',
        roomAssignment: '104',
        status: 'confirmed',
        remarks: 'Flagged shellfish allergy with St. Joseph Friary kitchen.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-cand-feb27-3',
        weekendId,
        registeredBy: 'Fr. Edgar Moron',
        applicantType: 'priest',
        husbandName: 'Fr. Rafael Lorenzo Mendoza',
        husbandNickname: 'Fr. Raffy',
        wifeName: '',
        wifeNickname: '',
        anniversaryDate: '2018-04-28',
        homeParish: 'Mary Immaculate Parish, Las Piñas',
        cellphoneNumber: '+63 917 704 2218',
        hasWhatsApp: true,
        hasViber: true,
        messengerName: 'Fr. Raffy Mendoza',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'waived_sponsored',
        amountPaid: 0,
        paymentReference: 'DIOCESE-CLERGY-SPONSOR',
        prayerCoupleName: 'Eric❤️Judy Saclamitao',
        palancaReady: true,
        vigilCandleReady: true,
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Mary Immaculate Parish Office',
        emergencyContactPhone: '+63 2 8801 4412',
        roomAssignment: 'Clergy Suite A',
        status: 'confirmed',
        remarks: 'Sponsored diocesan clergy slot; solo room assigned.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-cand-feb27-4',
        weekendId,
        registeredBy: 'Rolly❤️Joyce Delos Reyes',
        applicantType: 'couple',
        husbandName: 'Eduardo Luis Mercado',
        husbandNickname: 'Ed',
        wifeName: 'Beatriz Anne Mercado',
        wifeNickname: 'Bea',
        anniversaryDate: '2008-12-08',
        homeParish: 'San Antonio de Padua, Better Living',
        cellphoneNumber: '+63 918 561 3094',
        hasWhatsApp: false,
        hasViber: true,
        messengerName: 'Ed & Bea Mercado',
        retainPhonePostWeekend: false,
        registrationFeeStatus: 'partial',
        amountPaid: 6000,
        paymentReference: 'BDO-55109',
        prayerCoupleName: 'Rolly❤️Joyce Delos Reyes',
        palancaReady: false,
        vigilCandleReady: false,
        dietaryRestrictions: 'Low sugar (Husband)',
        medicalMobilityNotes: 'Needs bedside outlet for CPAP',
        emergencyContactName: 'Nico Mercado (Son)',
        emergencyContactPhone: '+63 918 331 9980',
        roomAssignment: '106',
        status: 'confirmed',
        remarks: 'Balance due at T-7; bedside extension cord requested.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'reg-cand-feb27-5',
        weekendId,
        registeredBy: 'Chino❤️Inca Oliva',
        applicantType: 'couple',
        husbandName: 'Jerome Patrick Velasco',
        husbandNickname: 'Jero',
        wifeName: 'Hannah Grace Velasco',
        wifeNickname: 'Hannah',
        anniversaryDate: '2021-02-14',
        homeParish: 'St. Jerome Emiliani & Sta. Susana, Alabang',
        cellphoneNumber: '+63 917 619 4470',
        hasWhatsApp: true,
        hasViber: true,
        messengerName: 'Hannah Velasco',
        retainPhonePostWeekend: true,
        registrationFeeStatus: 'unpaid',
        amountPaid: 0,
        paymentReference: '',
        prayerCoupleName: '',
        palancaReady: false,
        vigilCandleReady: false,
        dietaryRestrictions: 'Vegetarian (Wife)',
        medicalMobilityNotes: 'None',
        emergencyContactName: 'Lina Velasco',
        emergencyContactPhone: '+63 917 209 4412',
        roomAssignment: '201',
        status: 'confirmed',
        remarks: 'Confirming deposit transfer this week; awaiting Prayer Couple pairing.',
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
        forCandidateName: 'Carlos Miguel & Maria Teresa Navarro',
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
        forCandidateName: 'Lorenzo Gabriel & Clarissa Mae Soriano',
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
        attendeeName: 'Eric❤️Judy Saclamitao',
        role: 'prayer_couple',
        forCandidateName: 'Fr. Rafael Lorenzo Mendoza',
        headcount: 2,
        palancaReady: true,
        vigilCandleReady: true,
        confirmed: true,
        notes: 'Choir + Prayer Couple for Fr. Raffy.',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'sal-seed-4',
        weekendId,
        attendeeName: 'Rolly❤️Joyce Delos Reyes',
        role: 'prayer_couple',
        forCandidateName: 'Eduardo Luis & Beatriz Anne Mercado',
        headcount: 2,
        palancaReady: false,
        vigilCandleReady: false,
        confirmed: true,
        notes: 'Needs Vigil Candle pickup at venue registration.',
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
