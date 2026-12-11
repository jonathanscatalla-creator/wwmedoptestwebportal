'use client';

import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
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
import { VIGIL_24_HOUR_TEMPLATE, type VigilGridHourSpec } from '@/data/prayerVigilGuide';
import type {
  BoardNotificationChannel,
  MemberNotificationChannels,
  PrayerCoupleOffer,
  PrayerVigilIntercessor,
  PrayerVigilSlot,
  SalubongRsvpRecord,
  SustainFlaggedPillar,
  UserRole,
  WeekendAnonymousGiftSummary,
  WeekendBatch,
  WeekendGift,
  WeekendLogisticsOffer,
  WeekendRegistration,
} from '@/types/communio';

export const PILLAR_WEEKEND_AND_COMMUNITY: SustainFlaggedPillar[] = [
  'pillar_weekend',
  'pillar_community',
];

export const PILLAR_FINANCE_AND_WEEKEND: SustainFlaggedPillar[] = [
  'pillar_structure_finance',
  'pillar_weekend',
];

export const PILLAR_ZET_ONLY: SustainFlaggedPillar[] = ['zet'];

/**
 * STRICT ZET-ONLY PRIVACY FILTER FOR WEEKEND GIFTS:
 * - Anonymous gifts (isAnonymous === true) are visible ONLY to the authoring donor and ZET.
 *   Pillar 1, Pillar 2, Pillar 3, and Pillar 4 (including Finance) NEVER see anonymous gift records.
 * - Named gifts (isAnonymous === false) are visible to the authoring donor, Pillar 4 Finance, Pillar 1, and ZET.
 */
export function filterWeekendGiftsForRole(
  gifts: WeekendGift[],
  role: UserRole,
  currentProfileId?: string,
  currentUid?: string
): WeekendGift[] {
  const isZet = role === 'zet_couple' || role === 'zet_priest';
  const isFinance = role === 'pillar_structure_finance' || role === 'pillar_structure';
  const isWeekend = role === 'pillar_weekend';

  return gifts.filter((g) => {
    const isAuthor =
      (Boolean(currentUid) && g.userUid === currentUid) ||
      (Boolean(currentProfileId) && g.donorProfileId === currentProfileId);

    if (g.isAnonymous) {
      return isZet || isAuthor;
    }
    return isZet || isFinance || isWeekend || isAuthor;
  });
}

/**
 * Builds an unattributed accounting summary line item for Pillar 4 Finance & Pillar 1
 * when ZET confirms an anonymous gift (contains ZERO donor identity fields).
 */
export function buildAnonymousGiftSummaryLabel(gift: Pick<WeekendGift, 'giftType' | 'amountOrScope'>): string {
  if (gift.giftType === 'sponsor_couple') {
    return `Anonymous Gift: ${gift.amountOrScope} (Couple / Priest Slot Sponsored)`;
  }
  return `Anonymous Weekend Support: ${gift.amountOrScope}`;
}

/**
 * RA 10173 Privacy Guardrail:
 * Extracts strictly first names / nicknames for 1:1 Prayer Couple matching.
 * Never exposes surnames, phone numbers, email addresses, or residential addresses.
 */
export function extractCandidateFirstNamesOnly(input: {
  applicantType?: 'couple' | 'priest' | 'religious';
  husbandName?: string;
  husbandNickname?: string;
  wifeName?: string;
  wifeNickname?: string;
}): string {
  const firstToken = (full?: string): string => {
    const cleaned = (full ?? '').trim();
    if (!cleaned) return '';
    // Keep clerical honorifics like "Fr. Marco", "Sr. Claire", "Bro. Noel"
    if (/^(fr\.|rev\.|msgr\.|sr\.|bro\.|dcn\.)\s+/i.test(cleaned)) {
      const parts = cleaned.split(/\s+/);
      return parts.slice(0, 2).join(' ');
    }
    return cleaned.split(/\s+/)[0] ?? '';
  };

  const hName = (input.husbandNickname ?? '').trim() || firstToken(input.husbandName);
  const wName = (input.wifeNickname ?? '').trim() || firstToken(input.wifeName);

  if (input.applicantType === 'priest' || !wName) {
    return hName || 'Weekend Priest / Religious';
  }
  return `${hName || 'Husband'} ❤️ ${wName}`;
}

export interface HydratedVigilHour {
  spec: VigilGridHourSpec;
  slotId: string;
  intercessors: PrayerVigilIntercessor[];
  isCovered: boolean;
  isMine: boolean;
}

/**
 * Maps stored PrayerVigilSlot entries onto the 24-hour visual grid for a given Weekend.
 * Preserves legacy multi-hour seed slots (e.g., "20:00 - 22:00") so coverage counts stay unified
 * across Pillar 1, Pillar 3, and SustainWeekendCard.
 */
export function buildHydratedVigilGrid(
  weekendId: string,
  allSlots: PrayerVigilSlot[],
  currentUserProfileId?: string,
  currentUserName?: string
): HydratedVigilHour[] {
  const weekendSlots = allSlots.filter((s) => s.weekendId === weekendId);
  const myNameLower = (currentUserName ?? '').trim().toLowerCase();

  // Map legacy seed time ranges onto matching template slotHours so existing coverage shows seamlessly
  const legacyRangeMap: Record<string, string[]> = {
    '20:00 - 22:00': ['fri-20', 'fri-21'],
    '22:00 - 00:00': ['fri-22'],
    '00:00 - 03:00': ['sat-00', 'sat-02'],
    '03:00 - 06:00': ['sat-04'],
    '06:00 - 09:00': ['sat-06', 'sat-08'],
    '09:00 - 12:00': ['sat-09', 'sat-10', 'sat-11'],
    '12:00 - 15:00': ['sat-13', 'sat-14'],
    '15:00 - 18:00': ['sat-16'],
    '08:00 - 12:00': ['sun-08', 'sun-09', 'sun-10'],
    '12:00 - 17:00': ['sun-12', 'sun-14', 'sun-15'],
  };

  return VIGIL_24_HOUR_TEMPLATE.map((spec) => {
    const slotId = `vigil-${weekendId}-${spec.slotHour}`;
    const matchedSlots = weekendSlots.filter((s) => {
      if (s.slotHour === spec.slotHour || s.id === slotId) return true;
      const mapped = legacyRangeMap[s.timeSlot];
      return Boolean(mapped && mapped.includes(spec.slotHour) && s.dayLabel === spec.dayLabel);
    });

    const intercessors: PrayerVigilIntercessor[] = [];
    const seen = new Set<string>();

    for (const s of matchedSlots) {
      if (s.intercessors && s.intercessors.length > 0) {
        for (const item of s.intercessors) {
          const key = (item.profileId || item.displayName).toLowerCase();
          if (!seen.has(key) && item.displayName.trim()) {
            seen.add(key);
            intercessors.push(item);
          }
        }
      } else if (
        s.confirmed &&
        s.volunteerCouple.trim() &&
        !s.volunteerCouple.toLowerCase().includes('open slot')
      ) {
        const name = (s.displayName || s.volunteerCouple).trim();
        const key = (s.profileId || name).toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          intercessors.push({
            uid: s.userUid,
            profileId: s.profileId,
            displayName: name,
            parishOrCircle: s.parishOrCircle,
            slotDocId: s.id,
          });
        }
      }
    }

    const isMine = intercessors.some(
      (i) =>
        (currentUserProfileId && i.profileId === currentUserProfileId) ||
        (myNameLower && i.displayName.trim().toLowerCase() === myNameLower)
    );

    return {
      spec,
      slotId,
      intercessors,
      isCovered: intercessors.length > 0,
      isMine,
    };
  });
}

export interface SustainReminderAlert {
  id: string;
  windowLabel: 'T-7 Days' | 'T-48 Hours';
  title: string;
  message: string;
  channels: BoardNotificationChannel[];
  actionKind: 'vigil' | 'prayer_couple' | 'salubong' | 'logistics';
}

/**
 * Generates gentle, pastoral T-7 Day and T-48 Hour Weekend Sustaining reminders
 * honoring RA 10173 channel preferences (In-App & Email by default; SMS/WhatsApp only if opted in).
 */
export function buildSustainReminderAlerts(params: {
  weekend: WeekendBatch;
  daysUntil: number;
  openVigilHours: number;
  unmatchedCandidatesCount: number;
  openRideNeedsCount?: number;
  myOffer?: PrayerCoupleOffer | null;
  myLogisticsOffers?: WeekendLogisticsOffer[];
  mySalubongAttending: boolean;
  memberChannels: MemberNotificationChannels;
  hasSavedPhone: boolean;
}): SustainReminderAlert[] {
  const {
    weekend,
    daysUntil,
    openVigilHours,
    unmatchedCandidatesCount,
    openRideNeedsCount = 0,
    myOffer,
    myLogisticsOffers = [],
    mySalubongAttending,
    memberChannels,
    hasSavedPhone,
  } = params;

  const activeChannels: BoardNotificationChannel[] = [];
  if (memberChannels.in_app) activeChannels.push('in_app');
  if (memberChannels.email) activeChannels.push('email');
  if (hasSavedPhone && memberChannels.sms) activeChannels.push('sms');
  if (hasSavedPhone && memberChannels.whatsapp) activeChannels.push('whatsapp');
  if (activeChannels.length === 0) activeChannels.push('in_app');

  const alerts: SustainReminderAlert[] = [];

  // T-7 Days window: open Prayer Vigil hours, Prayer Couples, or rides
  if (
    daysUntil >= 0 &&
    daysUntil <= 10 &&
    (openVigilHours > 0 || unmatchedCandidatesCount > 0 || openRideNeedsCount > 0)
  ) {
    const parts: string[] = [];
    if (openVigilHours > 0) {
      parts.push(`${openVigilHours} Prayer Vigil ${openVigilHours === 1 ? 'hour is' : 'hours are'} still open`);
    }
    if (unmatchedCandidatesCount > 0) {
      parts.push(
        `${unmatchedCandidatesCount} candidate ${unmatchedCandidatesCount === 1 ? 'couple/priest still needs' : 'couples/priests still need'} a 1:1 Prayer Couple`
      );
    }
    if (openRideNeedsCount > 0) {
      parts.push(
        `${openRideNeedsCount} ${openRideNeedsCount === 1 ? 'ride' : 'rides'} to the venue are still needed`
      );
    }
    alerts.push({
      id: `sustain-t7-${weekend.id}`,
      windowLabel: 'T-7 Days',
      title: 'Gentle Community Invitation — Cover Our Upcoming Weekend in Love',
      message: `${parts.join(', ')} for our Weekend at ${weekend.venueName}. Would you consider taking one quiet hour, companioning a couple, or sharing a ride?`,
      channels: activeChannels,
      actionKind:
        openVigilHours > 0
          ? 'vigil'
          : unmatchedCandidatesCount > 0
            ? 'prayer_couple'
            : 'logistics',
    });
  }

  // T-48 Hours window (Wednesday/Thursday): Love Letter reminder for Prayer Couples
  if (
    daysUntil >= 0 &&
    daysUntil <= 4 &&
    myOffer &&
    myOffer.loveLetterMode === 'none'
  ) {
    alerts.push({
      id: `sustain-t48-letter-${weekend.id}`,
      windowLabel: 'T-48 Hours',
      title: 'Friendly Reminder: Sunday Love Letter Due Before Friday Night',
      message: myOffer.matchedCandidateFirstNames
        ? `Your matched Weekend companions (${myOffer.matchedCandidateFirstNames}) will receive your Sunday Love Letter this weekend. Submit it in-app or note that you are bringing a handwritten letter to Pillar 1 before Friday evening.`
        : 'Thank you for offering to be a 1:1 Prayer Couple! Remember to prepare your Sunday Love Letter before Friday night.',
      channels: activeChannels,
      actionKind: 'prayer_couple',
    });
  }

  // T-48 Hours window: Ride driver reminder for committed Clear the Way offers
  const myRideOffers = myLogisticsOffers.filter((o) => o.offerType !== 'childcare_homecare');
  if (daysUntil >= 0 && daysUntil <= 4 && myRideOffers.length > 0) {
    const areas = myRideOffers.map((o) => o.generalArea).join(', ');
    alerts.push({
      id: `sustain-t48-ride-${weekend.id}`,
      windowLabel: 'T-48 Hours',
      title: 'Thank You for Clearing the Way — Ride Pickup Check-In',
      message: `Thank you for offering a ride from ${areas} to ${weekend.venueName}. Pillar 1 will confirm your private pickup details directly so our Weekend couples arrive peacefully and on time.`,
      channels: activeChannels,
      actionKind: 'logistics',
    });
  }

  // T-48 Hours window: Salubong reminder with venue & time details
  if (daysUntil >= 0 && daysUntil <= 4 && mySalubongAttending) {
    alerts.push({
      id: `sustain-t48-salubong-${weekend.id}`,
      windowLabel: 'T-48 Hours',
      title: 'See You at Sunday Salubong!',
      message: `We look forward to welcoming our new Weekend graduates together on Sunday (${weekend.endDate}) at ${weekend.venueName} — 1:30 PM Pre-Salubong Enrichment, 3:30 PM Grand Salubong & Closing Mass.`,
      channels: activeChannels,
      actionKind: 'salubong',
    });
  }

  return alerts;
}

// =============================================================================
// Firestore Persistence Helpers (with Blueprint Limits & Structured Error Info)
// =============================================================================

async function ensureParentWeekend(weekend: WeekendBatch, actorUid: string): Promise<string> {
  const safeWeekendId = sanitizeFirestoreId(weekend.id, 'wknd');
  const parentRef = doc(db, 'weekends', safeWeekendId);
  try {
    const snap = await getDoc(parentRef);
    if (!snap.exists()) {
      await syncWeekendToFirestore(weekend, actorUid);
    }
  } catch {
    // Non-leadership members cannot create parent weekends; continue gracefully
  }
  return safeWeekendId;
}

export async function upsertPrayerVigilSignupInFirestore(
  weekend: WeekendBatch,
  params: {
    id: string;
    slotHour: string;
    dayLabel: 'Friday Night' | 'Saturday' | 'Sunday';
    timeSlot: string;
    profileId: string;
    displayName: string;
    parishOrCircle?: string;
  },
  actorUid: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(params.id, 'pv');
  const safeWeekendId = await ensureParentWeekend(weekend, actorUid);
  const path = `prayerVigilSignups/${safeId}`;
  const ref = doc(db, 'prayerVigilSignups', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const displayName = clampString(params.displayName || 'Encountered Member', BLUEPRINT_LIMITS.displayName);
  const payload: Record<string, unknown> = {
    id: safeId,
    weekendId: safeWeekendId,
    userUid: sanitizeFirestoreId(actorUid, 'usr'),
    profileId: sanitizeFirestoreId(params.profileId || actorUid, 'cp'),
    slotHour: clampString(params.slotHour, BLUEPRINT_LIMITS.slotHour),
    dayLabel: params.dayLabel,
    timeSlot: clampString(params.timeSlot, BLUEPRINT_LIMITS.timeSlot),
    displayName,
    volunteerCouple: displayName,
    parishOrCircle: clampString(params.parishOrCircle || 'Diocese of Parañaque', BLUEPRINT_LIMITS.displayName),
    confirmed: true,
    flaggedPillars: PILLAR_WEEKEND_AND_COMMUNITY,
    updatedAt: serverTimestamp(),
  };

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        displayName,
        volunteerCouple: displayName,
        parishOrCircle: payload.parishOrCircle,
        confirmed: true,
        updatedAt: serverTimestamp(),
      });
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

export async function deletePrayerVigilSignupInFirestore(slotDocId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(slotDocId, 'pv');
  const path = `prayerVigilSignups/${safeId}`;
  try {
    await deleteDoc(doc(db, 'prayerVigilSignups', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertPrayerCoupleOfferInFirestore(
  weekend: WeekendBatch,
  offer: PrayerCoupleOffer,
  actorUid: string,
  authorizedUids: string[] = []
): Promise<void> {
  const safeId = sanitizeFirestoreId(offer.id, 'pco');
  const safeWeekendId = await ensureParentWeekend(weekend, actorUid);
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `prayerCoupleOffers/${safeId}`;
  const ref = doc(db, 'prayerCoupleOffers', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const safeAuthorized = Array.from(
    new Set([safeUid, ...authorizedUids.map((u) => sanitizeFirestoreId(u, 'usr'))])
  ).slice(0, BLUEPRINT_LIMITS.maxUidList);

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        prayerCoupleName: clampString(offer.prayerCoupleName, BLUEPRINT_LIMITS.displayName),
        canAttendSalubong: Boolean(offer.canAttendSalubong),
        loveLetterMode: offer.loveLetterMode,
        loveLetterText: clampString(offer.loveLetterText ?? '', BLUEPRINT_LIMITS.loveLetterText),
        ...(offer.loveLetterSubmittedAt
          ? { loveLetterSubmittedAt: clampString(offer.loveLetterSubmittedAt, BLUEPRINT_LIMITS.dateString) }
          : {}),
        postWeekendCallDone: Boolean(offer.postWeekendCallDone),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        weekendId: safeWeekendId,
        userUid: safeUid,
        prayerProfileId: sanitizeFirestoreId(offer.prayerProfileId || safeUid, 'cp'),
        prayerCoupleName: clampString(offer.prayerCoupleName, BLUEPRINT_LIMITS.displayName),
        canAttendSalubong: Boolean(offer.canAttendSalubong),
        matchedCandidateId: '',
        matchedCandidateFirstNames: '',
        loveLetterMode: offer.loveLetterMode ?? 'none',
        loveLetterText: clampString(offer.loveLetterText ?? '', BLUEPRINT_LIMITS.loveLetterText),
        postWeekendCallDone: Boolean(offer.postWeekendCallDone),
        flaggedPillars: PILLAR_WEEKEND_AND_COMMUNITY,
        authorizedUids: safeAuthorized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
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

export async function matchPrayerCoupleOfferInFirestore(
  offerId: string,
  candidateId: string,
  registration: Pick<
    WeekendRegistration,
    'applicantType' | 'husbandName' | 'husbandNickname' | 'wifeName' | 'wifeNickname'
  >
): Promise<void> {
  const safeId = sanitizeFirestoreId(offerId, 'pco');
  const path = `prayerCoupleOffers/${safeId}`;
  const firstNamesOnly = clampString(
    extractCandidateFirstNamesOnly(registration),
    BLUEPRINT_LIMITS.displayName
  );

  try {
    await updateDoc(doc(db, 'prayerCoupleOffers', safeId), {
      matchedCandidateId: sanitizeFirestoreId(candidateId, 'reg'),
      matchedCandidateFirstNames: firstNamesOnly,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePrayerCoupleOfferInFirestore(offerId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(offerId, 'pco');
  const path = `prayerCoupleOffers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'prayerCoupleOffers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertSalubongRsvpInFirestore(
  weekend: WeekendBatch,
  rsvp: SalubongRsvpRecord,
  actorUid: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(rsvp.id, 'srsvp');
  const safeWeekendId = await ensureParentWeekend(weekend, actorUid);
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `salubongRsvps/${safeId}`;
  const ref = doc(db, 'salubongRsvps', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        displayName: clampString(rsvp.displayName, BLUEPRINT_LIMITS.displayName),
        isPrayerCouple: Boolean(rsvp.isPrayerCouple),
        attending: Boolean(rsvp.attending),
        headcount: Math.max(1, Math.min(20, Math.round(rsvp.headcount || 2))),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        weekendId: safeWeekendId,
        userUid: safeUid,
        profileId: sanitizeFirestoreId(rsvp.profileId || safeUid, 'cp'),
        displayName: clampString(rsvp.displayName, BLUEPRINT_LIMITS.displayName),
        isPrayerCouple: Boolean(rsvp.isPrayerCouple),
        attending: Boolean(rsvp.attending),
        headcount: Math.max(1, Math.min(20, Math.round(rsvp.headcount || 2))),
        flaggedPillars: PILLAR_WEEKEND_AND_COMMUNITY,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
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

export async function upsertLogisticsOfferInFirestore(
  weekend: WeekendBatch,
  offer: WeekendLogisticsOffer,
  actorUid: string,
  authorizedUids: string[] = []
): Promise<void> {
  const safeId = sanitizeFirestoreId(offer.id, 'wlo');
  const safeWeekendId = await ensureParentWeekend(weekend, actorUid);
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `weekendLogisticsOffers/${safeId}`;
  const ref = doc(db, 'weekendLogisticsOffers', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const safeAuthorized = Array.from(
    new Set([safeUid, ...authorizedUids.map((u) => sanitizeFirestoreId(u, 'usr'))])
  ).slice(0, BLUEPRINT_LIMITS.maxUidList);

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        displayName: clampString(offer.displayName, BLUEPRINT_LIMITS.displayName),
        generalArea: clampString(offer.generalArea, BLUEPRINT_LIMITS.generalArea),
        offerType: offer.offerType,
        seats: Math.max(0, Math.min(12, Math.round(offer.seats || 0))),
        notes: clampString(offer.notes ?? '', BLUEPRINT_LIMITS.logisticsNotes),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        weekendId: safeWeekendId,
        userUid: safeUid,
        profileId: sanitizeFirestoreId(offer.profileId || safeUid, 'cp'),
        displayName: clampString(offer.displayName, BLUEPRINT_LIMITS.displayName),
        generalArea: clampString(offer.generalArea, BLUEPRINT_LIMITS.generalArea),
        offerType: offer.offerType,
        seats: Math.max(0, Math.min(12, Math.round(offer.seats || 0))),
        notes: clampString(offer.notes ?? '', BLUEPRINT_LIMITS.logisticsNotes),
        matchedCandidateId: '',
        flaggedPillars: PILLAR_WEEKEND_AND_COMMUNITY,
        authorizedUids: safeAuthorized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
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

export async function deleteLogisticsOfferInFirestore(offerId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(offerId, 'wlo');
  const path = `weekendLogisticsOffers/${safeId}`;
  try {
    await deleteDoc(doc(db, 'weekendLogisticsOffers', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertWeekendGiftInFirestore(
  weekend: WeekendBatch,
  gift: WeekendGift,
  actorUid: string,
  authorizedUids: string[] = []
): Promise<void> {
  const safeId = sanitizeFirestoreId(gift.id, 'wgift');
  const safeWeekendId = await ensureParentWeekend(weekend, actorUid);
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `weekendGifts/${safeId}`;
  const ref = doc(db, 'weekendGifts', safeId);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  // STRICT ZET-ONLY RULE: Anonymous gifts MUST only flag ['zet'] and keep authorizedUids strictly to [safeUid]
  const flaggedPillars = gift.isAnonymous ? PILLAR_ZET_ONLY : PILLAR_FINANCE_AND_WEEKEND;
  const safeAuthorized = gift.isAnonymous
    ? [safeUid]
    : Array.from(
        new Set([safeUid, ...authorizedUids.map((u) => sanitizeFirestoreId(u, 'usr'))])
      ).slice(0, BLUEPRINT_LIMITS.maxUidList);

  const proofAttachmentPath = gift.proofAttachment?.path
    ? clampString(gift.proofAttachment.path, 220)
    : undefined;

  try {
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        giftType: gift.giftType,
        amountOrScope: clampString(gift.amountOrScope, BLUEPRINT_LIMITS.amountOrScope),
        estimatedAmountPhp: Math.max(0, Math.min(500000, Math.round(gift.estimatedAmountPhp ?? 0))),
        notes: clampString(gift.notes ?? '', BLUEPRINT_LIMITS.giftNotes),
        ...(proofAttachmentPath ? { proofAttachmentPath } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: safeId,
        weekendId: safeWeekendId,
        userUid: safeUid,
        giftType: gift.giftType,
        amountOrScope: clampString(gift.amountOrScope, BLUEPRINT_LIMITS.amountOrScope),
        estimatedAmountPhp: Math.max(0, Math.min(500000, Math.round(gift.estimatedAmountPhp ?? 0))),
        isAnonymous: Boolean(gift.isAnonymous),
        donorProfileId: sanitizeFirestoreId(gift.donorProfileId || safeUid, 'cp'),
        donorDisplayName: clampString(gift.donorDisplayName || 'Encountered Member', BLUEPRINT_LIMITS.displayName),
        notes: clampString(gift.notes ?? '', BLUEPRINT_LIMITS.giftNotes),
        ...(proofAttachmentPath ? { proofAttachmentPath } : {}),
        status: 'pledged',
        flaggedPillars,
        authorizedUids: safeAuthorized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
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

export async function confirmWeekendGiftInFirestore(
  weekend: WeekendBatch,
  gift: WeekendGift,
  actorUid: string,
  financeAndWeekendUids: string[] = []
): Promise<WeekendAnonymousGiftSummary | null> {
  const safeId = sanitizeFirestoreId(gift.id, 'wgift');
  const safeUid = sanitizeFirestoreId(actorUid, 'usr');
  const path = `weekendGifts/${safeId}`;
  const confirmedAtIso = new Date().toISOString();

  try {
    await updateDoc(doc(db, 'weekendGifts', safeId), {
      status: 'confirmed',
      confirmedAt: confirmedAtIso,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  // If anonymous and confirmed by ZET, publish a sanitized, unattributed summary record
  // so Pillar 4 Finance & Pillar 1 can balance the books without exposing donor identity.
  if (gift.isAnonymous) {
    const safeWeekendId = await ensureParentWeekend(weekend, actorUid);
    const summaryId = sanitizeFirestoreId(`agiftsum-${safeId}`, 'ags');
    const summaryPath = `weekendAnonymousGiftSummaries/${summaryId}`;
    const summaryLabel = clampString(
      buildAnonymousGiftSummaryLabel(gift),
      BLUEPRINT_LIMITS.amountOrScope
    );
    const safeAuthorized = Array.from(
      new Set([safeUid, ...financeAndWeekendUids.map((u) => sanitizeFirestoreId(u, 'usr'))])
    ).slice(0, BLUEPRINT_LIMITS.maxUidList);

    try {
      await setDoc(doc(db, 'weekendAnonymousGiftSummaries', summaryId), {
        id: summaryId,
        weekendId: safeWeekendId,
        giftType: gift.giftType,
        summaryLabel,
        amountOrScope: clampString(gift.amountOrScope, BLUEPRINT_LIMITS.amountOrScope),
        estimatedAmountPhp: Math.max(0, Math.min(500000, Math.round(gift.estimatedAmountPhp ?? 0))),
        confirmedByZetUid: safeUid,
        authorizedUids: safeAuthorized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, summaryPath);
    }

    return {
      id: summaryId,
      weekendId: weekend.id,
      giftType: gift.giftType,
      summaryLabel,
      amountOrScope: gift.amountOrScope,
      estimatedAmountPhp: gift.estimatedAmountPhp,
      confirmedAt: confirmedAtIso,
    };
  }

  return null;
}
