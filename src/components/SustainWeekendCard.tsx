'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Calendar,
  Car,
  Check,
  ExternalLink,
  Flame,
  Gift,
  Heart,
  HeartHandshake,
  MapPin,
  Maximize2,
  Sparkles,
  X,
} from 'lucide-react';
import { PassOnTheLightModal } from '@/components/sustain/PassOnTheLightModal';
import { PrayerVigilModal } from '@/components/sustain/PrayerVigilModal';
import { PrayerCoupleModal } from '@/components/sustain/PrayerCoupleModal';
import { ClearTheWayModal } from '@/components/sustain/ClearTheWayModal';
import { KeepTheDreamAliveModal } from '@/components/sustain/KeepTheDreamAliveModal';
import { SalubongRsvpModal } from '@/components/sustain/SalubongRsvpModal';
import {
  MobileLauncherCard,
  MobileQuickGlanceModal,
} from '@/components/ui/MobileQuickGlanceModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { resolveWeekendVenueMapsUrl } from '@/lib/venues';
import {
  buildHydratedVigilGrid,
  buildSustainReminderAlerts,
  deleteLogisticsOfferInFirestore,
  deletePrayerCoupleOfferInFirestore,
  deletePrayerVigilSignupInFirestore,
  upsertLogisticsOfferInFirestore,
  upsertPrayerCoupleOfferInFirestore,
  upsertPrayerVigilSignupInFirestore,
  upsertSalubongRsvpInFirestore,
  upsertWeekendGiftInFirestore,
  type HydratedVigilHour,
} from '@/lib/sustain-weekend-sync';
import {
  formatWeekendDateRange,
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import { formatCoupleName } from '@/lib/formatters';
import type {
  CommunityProfile,
  FinanceReceiptAttachment,
  PrayerCoupleLoveLetterMode,
  WeekendBatch,
  WeekendGiftType,
  WeekendLogisticsOfferType,
} from '@/types/communio';

interface SustainWeekendCardProps {
  /** Optional current user profile; falls back to claimed profile in store. */
  profile?: CommunityProfile | null;
  /** Optional explicit Weekend override; defaults to next upcoming Diocesan Weekend. */
  weekendOverride?: WeekendBatch | null;
  /** Compact Bento Hub tile layout (uses 2-column action grid inside a lg:col-span-2 Bento tile). */
  bentoMode?: boolean;
  /** V2 Desktop/Tablet Landscape Bottom-Right Bento Panel: compact 3x2 grid of 6 mini-widgets. */
  bentoCompactGrid?: boolean;
  /** Tablet Portrait (768px-1023px) Right Rail: full 4-row vertical Sustain the Weekend widget. */
  tabletPortraitRail?: boolean;
  /** Render solely as a direct 6-effort modal launcher (used from the 3-way Post-Login Choice Screen). */
  modalOnly?: boolean;
  /** Controls visibility of the direct 6-effort launcher modal when modalOnly is true. */
  modalOpen?: boolean;
  /** Called when the user closes the direct launcher modal (✕, Esc, backdrop, or ← Back to Choices). */
  onCloseModal?: () => void;
  /** Optional Portal Bridge action rendered at the bottom of the direct launcher modal. */
  onOpenFullPortal?: () => void;
  /** Loading state when bridging from the direct launcher modal into the Full Portal. */
  openingPortal?: boolean;
  /** Hide duplicate Countdown & Confirmed Sign-Ups header pills (used on /weekend where preparing the weekend already displays them). */
  hideSummaryHeader?: boolean;
  /** Render with the 2px bordered pop-up widget signal + top-right expand icon (⤢). */
  borderedWidget?: boolean;
}

/**
 * Universal "Sustain the Next Weekend" Card placed right below <RoleDashboardHero />
 * across every authenticated member and leadership home view:
 * Encountered Members, Presenting Teams & Priests, Pillar 1, Pillar 2, Pillar 3, Pillar 4, and ZET.
 * Also powers the direct Post-Login 6-Effort Sustain Modal via `modalOnly`.
 */
export function SustainWeekendCard({
  profile: profileProp,
  weekendOverride,
  bentoMode = false,
  bentoCompactGrid = false,
  tabletPortraitRail = false,
  modalOnly = false,
  modalOpen = false,
  onCloseModal,
  onOpenFullPortal,
  openingPortal = false,
  hideSummaryHeader = false,
  borderedWidget = false,
}: SustainWeekendCardProps) {
  const { firebaseUser } = useFirebaseAuth();

  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidateReferrals = useCommunioStore((s) => s.candidateReferrals);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const salubongRsvps = useCommunioStore((s) => s.salubongRsvps);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const weekendLogisticsOffers = useCommunioStore((s) => s.weekendLogisticsOffers);
  const weekendRideNeeds = useCommunioStore((s) => s.weekendRideNeeds);
  const weekendGifts = useCommunioStore((s) => s.weekendGifts);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const memberNotificationChannels = useCommunioStore((s) => s.memberNotificationChannels);

  const submitCandidateReferral = useCommunioStore((s) => s.submitCandidateReferral);
  const togglePrayerVigilHour = useCommunioStore((s) => s.togglePrayerVigilHour);
  const upsertPrayerCoupleOffer = useCommunioStore((s) => s.upsertPrayerCoupleOffer);
  const deletePrayerCoupleOffer = useCommunioStore((s) => s.deletePrayerCoupleOffer);
  const submitPrayerCoupleLoveLetter = useCommunioStore((s) => s.submitPrayerCoupleLoveLetter);
  const togglePrayerCoupleWelcomeCall = useCommunioStore((s) => s.togglePrayerCoupleWelcomeCall);
  const toggleSalubongRsvp = useCommunioStore((s) => s.toggleSalubongRsvp);
  const upsertLogisticsOffer = useCommunioStore((s) => s.upsertLogisticsOffer);
  const deleteLogisticsOffer = useCommunioStore((s) => s.deleteLogisticsOffer);
  const createWeekendGift = useCommunioStore((s) => s.createWeekendGift);
  const deleteWeekendGift = useCommunioStore((s) => s.deleteWeekendGift);

  const [mobileGlanceOpen, setMobileGlanceOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [vigilOpen, setVigilOpen] = useState(false);
  const [prayerCoupleOpen, setPrayerCoupleOpen] = useState(false);
  const [clearTheWayOpen, setClearTheWayOpen] = useState(false);
  const [keepDreamAliveOpen, setKeepDreamAliveOpen] = useState(false);
  const [salubongOpen, setSalubongOpen] = useState(false);

  const anySubModalOpen =
    inviteOpen ||
    vigilOpen ||
    prayerCoupleOpen ||
    clearTheWayOpen ||
    keepDreamAliveOpen ||
    salubongOpen;

  useEffect(() => {
    if (!modalOnly || !modalOpen || anySubModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseModal?.();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [modalOnly, modalOpen, anySubModalOpen, onCloseModal]);

  const myProfile = useMemo(() => {
    if (profileProp) return profileProp;
    if (claimedProfileId) {
      const found = communityProfiles.find((p) => p.id === claimedProfileId);
      if (found) return found;
    }
    if (activeRole === 'zet_priest') {
      const priest = communityProfiles.find((p) => p.entityType === 'clergy_religious');
      if (priest) return priest;
    }
    return communityProfiles[0] ?? null;
  }, [profileProp, claimedProfileId, communityProfiles, activeRole]);

  const nextWeekend = useMemo(
    () => weekendOverride ?? getNextUpcomingWeekend(weekends) ?? weekends[0] ?? null,
    [weekendOverride, weekends]
  );

  const profileId = myProfile?.id ?? firebaseUser?.uid ?? 'member-local';
  const displayName = formatCoupleName(
    myProfile?.displayName ||
      firebaseUser?.displayName ||
      (activeRole === 'zet_priest' ? 'Fr. Lorenz Talangan, CM' : 'Encountered Couple')
  );
  const isClergyOrReligious =
    myProfile?.entityType === 'clergy_religious' || activeRole === 'zet_priest';
  const myLoveCircleName = useMemo(() => {
    if (!myProfile?.loveCircleId) return myProfile?.homeParish || 'Diocese of Parañaque';
    return (
      loveCircles.find((c) => c.id === myProfile.loveCircleId)?.name ??
      myProfile.homeParish ??
      'Diocese of Parañaque'
    );
  }, [myProfile, loveCircles]);

  const vigilHours = useMemo(() => {
    if (!nextWeekend) return [];
    return buildHydratedVigilGrid(nextWeekend.id, prayerVigilSlots, profileId, displayName);
  }, [nextWeekend, prayerVigilSlots, profileId, displayName]);

  const openVigilHoursCount = useMemo(
    () => vigilHours.filter((h) => !h.isCovered).length,
    [vigilHours]
  );
  const myVigilHoursCount = useMemo(
    () => vigilHours.filter((h) => h.isMine).length,
    [vigilHours]
  );

  const myOffer = useMemo(() => {
    if (!nextWeekend) return null;
    const nameLower = displayName.trim().toLowerCase();
    return (
      (prayerCoupleOffers ?? []).find(
        (o) =>
          o.weekendId === nextWeekend.id &&
          (o.prayerProfileId === profileId ||
            o.prayerCoupleName.trim().toLowerCase() === nameLower)
      ) ?? null
    );
  }, [nextWeekend, prayerCoupleOffers, profileId, displayName]);

  const myReferrals = useMemo(() => {
    const nameLower = displayName.trim().toLowerCase();
    return (candidateReferrals ?? []).filter(
      (r) =>
        r.referringProfileId === profileId ||
        r.referringName.trim().toLowerCase() === nameLower
    );
  }, [candidateReferrals, profileId, displayName]);

  const confirmedSignUpsCount = useMemo(() => {
    if (!nextWeekend) return 0;
    return (candidates ?? []).filter(
      (c) =>
        c.weekendId === nextWeekend.id &&
        (c.regFeeStatus === 'paid' || c.checkedIn || c.pipelineStage === 'confirmed')
    ).length;
  }, [candidates, nextWeekend]);

  const activeCandidatesCount = useMemo(() => {
    if (!nextWeekend) return 0;
    return (candidates ?? []).filter(
      (c) => c.weekendId === nextWeekend.id && c.pipelineStage !== 'cancelled'
    ).length;
  }, [candidates, nextWeekend]);

  const assignedTeamSlotsCount = useMemo(() => {
    if (!nextWeekend) return 0;
    return [
      nextWeekend.presentingCouple1,
      nextWeekend.presentingCouple2,
      nextWeekend.presentingCouple3,
      nextWeekend.presentingPriest,
    ].filter((v) => Boolean(v && v.trim())).length;
  }, [nextWeekend]);

  const weekendGiftsCount = useMemo(() => {
    if (!nextWeekend) return 0;
    return (weekendGifts ?? []).filter((g) => g.weekendId === nextWeekend.id).length;
  }, [weekendGifts, nextWeekend]);

  const coveredVigilHoursCount = useMemo(
    () => vigilHours.filter((h) => h.isCovered).length,
    [vigilHours]
  );

  const weekendPrayerPairsCount = useMemo(() => {
    if (!nextWeekend) return 0;
    return (prayerCoupleOffers ?? []).filter((o) => o.weekendId === nextWeekend.id).length;
  }, [prayerCoupleOffers, nextWeekend]);

  const openRideNeedsForWeekend = useMemo(() => {
    if (!nextWeekend) return [];
    return (weekendRideNeeds ?? []).filter(
      (n) => n.weekendId === nextWeekend.id && !n.fulfilledByOfferId
    );
  }, [weekendRideNeeds, nextWeekend]);

  const myLogisticsOffers = useMemo(() => {
    if (!nextWeekend) return [];
    const nameLower = displayName.trim().toLowerCase();
    return (weekendLogisticsOffers ?? []).filter(
      (o) =>
        o.weekendId === nextWeekend.id &&
        (o.profileId === profileId ||
          (firebaseUser?.uid && o.userUid === firebaseUser.uid) ||
          o.displayName.trim().toLowerCase() === nameLower)
    );
  }, [weekendLogisticsOffers, nextWeekend, profileId, firebaseUser?.uid, displayName]);

  const myGiftsForWeekend = useMemo(() => {
    if (!nextWeekend) return [];
    const nameLower = displayName.trim().toLowerCase();
    return (weekendGifts ?? []).filter(
      (g) =>
        g.weekendId === nextWeekend.id &&
        (g.donorProfileId === profileId ||
          (firebaseUser?.uid && g.userUid === firebaseUser.uid) ||
          g.donorDisplayName.trim().toLowerCase() === nameLower)
    );
  }, [weekendGifts, nextWeekend, profileId, firebaseUser?.uid, displayName]);

  const mySalubongRsvp = useMemo(() => {
    if (!nextWeekend) return null;
    const nameLower = displayName.trim().toLowerCase();
    const direct = (salubongRsvps ?? []).find(
      (r) =>
        r.weekendId === nextWeekend.id &&
        (r.profileId === profileId || r.displayName.trim().toLowerCase() === nameLower)
    );
    if (direct) return direct;
    const legacy = sundayCommunityRsvps.find(
      (r) =>
        r.weekendId === nextWeekend.id &&
        r.attendingSalubong &&
        r.coupleOrMemberName.trim().toLowerCase() === nameLower
    );
    if (!legacy) return null;
    return {
      id: legacy.id,
      weekendId: legacy.weekendId,
      profileId,
      displayName: legacy.coupleOrMemberName,
      isPrayerCouple: legacy.isPrayerCouple,
      attending: true,
      headcount: legacy.headcount || 2,
      updatedAt: legacy.createdAt,
    };
  }, [nextWeekend, salubongRsvps, sundayCommunityRsvps, profileId, displayName]);

  const isSalubongGoing = Boolean(mySalubongRsvp?.attending);

  const totalSalubongFamilies = useMemo(() => {
    if (!nextWeekend) return 0;
    const names = new Set<string>();
    for (const r of sundayCommunityRsvps) {
      if (r.weekendId === nextWeekend.id && r.attendingSalubong) {
        names.add(r.coupleOrMemberName.trim().toLowerCase());
      }
    }
    for (const r of salubongRsvps ?? []) {
      if (r.weekendId === nextWeekend.id && r.attending) {
        names.add(r.displayName.trim().toLowerCase());
      }
    }
    return names.size;
  }, [nextWeekend, sundayCommunityRsvps, salubongRsvps]);

  // Quiet, strictly private personal continuity counter (never a public leaderboard)
  const continuityCounts = useMemo(() => {
    const sustainedWeekends = new Set<string>();
    const nameLower = displayName.trim().toLowerCase();

    for (const s of prayerVigilSlots) {
      const matchSelf =
        s.profileId === profileId ||
        s.volunteerCouple.trim().toLowerCase() === nameLower ||
        (s.intercessors ?? []).some(
          (i) => i.profileId === profileId || i.displayName.trim().toLowerCase() === nameLower
        );
      if (matchSelf && s.confirmed) sustainedWeekends.add(s.weekendId);
    }
    for (const o of prayerCoupleOffers ?? []) {
      if (
        o.prayerProfileId === profileId ||
        o.prayerCoupleName.trim().toLowerCase() === nameLower
      ) {
        sustainedWeekends.add(o.weekendId);
      }
    }
    for (const r of candidateReferrals ?? []) {
      if (
        r.referringProfileId === profileId ||
        r.referringName.trim().toLowerCase() === nameLower
      ) {
        sustainedWeekends.add(r.targetWeekendId || nextWeekend?.id || 'referral');
      }
    }
    for (const l of weekendLogisticsOffers ?? []) {
      if (l.profileId === profileId || l.displayName.trim().toLowerCase() === nameLower) {
        sustainedWeekends.add(l.weekendId);
      }
    }
    for (const g of weekendGifts ?? []) {
      if (g.donorProfileId === profileId || g.donorDisplayName.trim().toLowerCase() === nameLower) {
        sustainedWeekends.add(g.weekendId);
      }
    }

    const salubongWeekends = new Set<string>();
    for (const r of sundayCommunityRsvps) {
      if (r.attendingSalubong && r.coupleOrMemberName.trim().toLowerCase() === nameLower) {
        salubongWeekends.add(r.weekendId);
      }
    }
    for (const r of salubongRsvps ?? []) {
      if (r.attending && (r.profileId === profileId || r.displayName.trim().toLowerCase() === nameLower)) {
        salubongWeekends.add(r.weekendId);
      }
    }

    const pastBaseline = myProfile?.batchNumber && myProfile.batchNumber < 120 ? 2 : 0;
    const salubongBaseline = myProfile?.batchNumber && myProfile.batchNumber < 120 ? 3 : 0;
    return {
      weekendsSustained: sustainedWeekends.size + pastBaseline,
      salubongsAttended: salubongWeekends.size + salubongBaseline,
    };
  }, [
    prayerVigilSlots,
    prayerCoupleOffers,
    candidateReferrals,
    weekendLogisticsOffers,
    weekendGifts,
    sundayCommunityRsvps,
    salubongRsvps,
    profileId,
    displayName,
    myProfile,
    nextWeekend?.id,
  ]);

  const reminderAlerts = useMemo(() => {
    if (!nextWeekend) return [];
    const daysUntil = getDaysUntilWeekend(nextWeekend.startDate);
    const weekendCandidates = candidates.filter((c) => c.weekendId === nextWeekend.id);
    const matchedIds = new Set(
      [
        ...candidatePrayerMatches
          .filter((m) => m.weekendId === nextWeekend.id)
          .map((m) => m.candidateId),
        ...(prayerCoupleOffers ?? [])
          .filter((o) => o.weekendId === nextWeekend.id && o.matchedCandidateId)
          .map((o) => o.matchedCandidateId as string),
      ]
    );
    const unmatchedCandidatesCount = Math.max(
      0,
      weekendCandidates.filter((c) => !matchedIds.has(c.id)).length
    );
    const hasSavedPhone = Boolean(
      myProfile?.userProvidedPhone === true &&
        (myProfile.husbandPhone?.trim() ||
          myProfile.wifePhone?.trim() ||
          myProfile.clergyPhone?.trim())
    );
    return buildSustainReminderAlerts({
      weekend: nextWeekend,
      daysUntil,
      openVigilHours: openVigilHoursCount,
      unmatchedCandidatesCount,
      openRideNeedsCount: openRideNeedsForWeekend.length,
      myOffer,
      myLogisticsOffers,
      mySalubongAttending: isSalubongGoing,
      memberChannels: memberNotificationChannels ?? {
        in_app: true,
        email: true,
        sms: false,
        whatsapp: false,
      },
      hasSavedPhone,
    });
  }, [
    nextWeekend,
    candidates,
    candidatePrayerMatches,
    prayerCoupleOffers,
    openVigilHoursCount,
    openRideNeedsForWeekend.length,
    myOffer,
    myLogisticsOffers,
    isSalubongGoing,
    memberNotificationChannels,
    myProfile,
  ]);

  if (!nextWeekend) return null;

  const weekendName = formatWeekendName(nextWeekend.startDate);
  const daysUntil = getDaysUntilWeekend(nextWeekend.startDate);

  const prayerCoupleStatusLabel = !myOffer
    ? 'Offer'
    : myOffer.loveLetterMode !== 'none'
      ? 'Love Letter Sent'
      : myOffer.matchedCandidateFirstNames?.trim()
        ? 'Matched'
        : 'Offered · Awaiting Match';

  // Handlers with Firestore sync when signed in & verified
  const handleSubmitReferral = (entry: {
    prospectType: 'couple' | 'clergy_religious';
    husbandName?: string;
    wifeName?: string;
    clergyName?: string;
    contactNumber?: string;
    email?: string;
    targetWeekendId?: string;
    notes?: string;
  }) => {
    submitCandidateReferral({
      referringProfileId: profileId,
      referringName: displayName,
      ...entry,
    });
  };

  const handleToggleVigilHour = async (hour: HydratedVigilHour): Promise<boolean> => {
    const result = togglePrayerVigilHour({
      weekendId: nextWeekend.id,
      slotHour: hour.spec.slotHour,
      dayLabel: hour.spec.dayLabel,
      timeSlot: hour.spec.timeSlot,
      profileId,
      userUid: firebaseUser?.uid,
      displayName,
      parishOrCircle: myLoveCircleName,
    });

    if (firebaseUser?.emailVerified) {
      try {
        if (result.reserved) {
          await upsertPrayerVigilSignupInFirestore(
            nextWeekend,
            {
              id: result.slotDocId,
              slotHour: hour.spec.slotHour,
              dayLabel: hour.spec.dayLabel,
              timeSlot: hour.spec.timeSlot,
              profileId,
              displayName,
              parishOrCircle: myLoveCircleName,
            },
            firebaseUser.uid
          );
        } else {
          await deletePrayerVigilSignupInFirestore(result.slotDocId);
        }
      } catch {
        // Optimistic store state preserved if offline
      }
    }
    return result.reserved;
  };

  const handleCreateOrUpdateOffer = async (canAttendSalubong: boolean) => {
    const saved = upsertPrayerCoupleOffer({
      id: myOffer?.id,
      weekendId: nextWeekend.id,
      userUid: firebaseUser?.uid,
      prayerProfileId: profileId,
      prayerCoupleName: displayName,
      canAttendSalubong,
    });

    if (firebaseUser?.emailVerified) {
      try {
        await upsertPrayerCoupleOfferInFirestore(nextWeekend, saved, firebaseUser.uid);
        if (canAttendSalubong) {
          await upsertSalubongRsvpInFirestore(
            nextWeekend,
            {
              id: `srsvp-${nextWeekend.id}-${profileId}`,
              weekendId: nextWeekend.id,
              userUid: firebaseUser.uid,
              profileId,
              displayName,
              isPrayerCouple: true,
              attending: true,
              headcount: isClergyOrReligious ? 1 : 2,
              updatedAt: new Date().toISOString(),
            },
            firebaseUser.uid
          );
        }
      } catch {
        // Optimistic store state preserved
      }
    }
  };

  const handleWithdrawOffer = async (offerId: string) => {
    deletePrayerCoupleOffer(offerId);
    if (firebaseUser?.emailVerified) {
      try {
        await deletePrayerCoupleOfferInFirestore(offerId);
      } catch {
        // Ignore if seed-only record
      }
    }
  };

  const handleSubmitLoveLetter = async (
    offerId: string,
    mode: PrayerCoupleLoveLetterMode,
    letterText?: string
  ) => {
    submitPrayerCoupleLoveLetter(offerId, mode, letterText);
    if (firebaseUser?.emailVerified && myOffer) {
      try {
        await upsertPrayerCoupleOfferInFirestore(
          nextWeekend,
          {
            ...myOffer,
            loveLetterMode: mode,
            loveLetterText: mode === 'in_app' ? letterText ?? '' : '',
            loveLetterSubmittedAt: new Date().toISOString(),
          },
          firebaseUser.uid
        );
      } catch {
        // Optimistic state preserved
      }
    }
  };

  const handleToggleWelcomeCall = async (offerId: string, done: boolean) => {
    togglePrayerCoupleWelcomeCall(offerId, done);
    if (firebaseUser?.emailVerified && myOffer) {
      try {
        await upsertPrayerCoupleOfferInFirestore(
          nextWeekend,
          { ...myOffer, postWeekendCallDone: done },
          firebaseUser.uid
        );
      } catch {
        // Optimistic state preserved
      }
    }
  };

  const handleSaveLogisticsOffer = async (payload: {
    generalArea: string;
    offerType: WeekendLogisticsOfferType;
    seats: number;
    notes?: string;
  }) => {
    const saved = upsertLogisticsOffer({
      weekendId: nextWeekend.id,
      userUid: firebaseUser?.uid,
      profileId,
      displayName,
      ...payload,
    });
    if (firebaseUser?.emailVerified) {
      try {
        await upsertLogisticsOfferInFirestore(nextWeekend, saved, firebaseUser.uid);
      } catch {
        // Optimistic store state preserved
      }
    }
  };

  const handleDeleteLogisticsOffer = async (offerId: string) => {
    deleteLogisticsOffer(offerId);
    if (firebaseUser?.emailVerified) {
      try {
        await deleteLogisticsOfferInFirestore(offerId);
      } catch {
        // Ignore if seed-only
      }
    }
  };

  const handleCreateWeekendGift = async (payload: {
    giftType: WeekendGiftType;
    amountOrScope: string;
    estimatedAmountPhp?: number;
    isAnonymous: boolean;
    notes?: string;
    proofAttachment?: FinanceReceiptAttachment;
  }) => {
    const saved = createWeekendGift({
      weekendId: nextWeekend.id,
      userUid: firebaseUser?.uid,
      donorProfileId: profileId,
      donorDisplayName: displayName,
      ...payload,
    });
    if (firebaseUser?.emailVerified) {
      try {
        await upsertWeekendGiftInFirestore(nextWeekend, saved, firebaseUser.uid);
      } catch {
        // Optimistic store state preserved
      }
    }
  };

  const handleOneTapSalubongClick = async () => {
    if (!isSalubongGoing) {
      const saved = toggleSalubongRsvp({
        weekendId: nextWeekend.id,
        userUid: firebaseUser?.uid,
        profileId,
        displayName,
        isPrayerCouple: Boolean(myOffer),
        attending: true,
        headcount: isClergyOrReligious ? 1 : 2,
        loveCircleName: myLoveCircleName,
      });
      if (firebaseUser?.emailVerified) {
        try {
          await upsertSalubongRsvpInFirestore(nextWeekend, saved, firebaseUser.uid);
        } catch {
          // Optimistic state preserved
        }
      }
    }
    setSalubongOpen(true);
  };

  const handleUpdateSalubongRsvp = async (attending: boolean, headcount: number) => {
    const saved = toggleSalubongRsvp({
      weekendId: nextWeekend.id,
      userUid: firebaseUser?.uid,
      profileId,
      displayName,
      isPrayerCouple: Boolean(myOffer),
      attending,
      headcount,
      loveCircleName: myLoveCircleName,
    });
    if (firebaseUser?.emailVerified) {
      try {
        await upsertSalubongRsvpInFirestore(nextWeekend, saved, firebaseUser.uid);
      } catch {
        // Optimistic state preserved
      }
    }
  };

  const renderSixEffortsGrid = (layout: 'mobile' | 'modal' | 'card') => (
    <div
      className={
        layout === 'mobile'
          ? 'grid grid-cols-1 gap-2.5'
          : layout === 'modal'
            ? 'grid grid-cols-1 gap-3 sm:grid-cols-2'
            : bentoMode
              ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3'
      }
    >
      {/* Effort 1: Pass on the Light */}
      <button
        type="button"
        onClick={() => {
          if (layout === 'mobile') setMobileGlanceOpen(false);
          setInviteOpen(true);
        }}
        className={`group flex min-h-[64px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 sm:px-4 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          myReferrals.length > 0
            ? 'border-emerald-300 bg-emerald-50/45 hover:border-emerald-400'
            : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A] sm:text-base">
            <span aria-hidden="true" className="shrink-0">🕯️</span>
            <span className="break-words">Pass on the Light</span>
          </p>
          <p
            className={`mt-0.5 text-xs sm:text-sm leading-snug line-clamp-2 ${
              myReferrals.length > 0 ? 'font-semibold text-emerald-700' : 'text-[#53565A]/85'
            }`}
          >
            {myReferrals.length > 0
              ? `${myReferrals.length} ${myReferrals.length === 1 ? 'invitation' : 'invitations'} shared ✓`
              : 'Invite a Couple, Priest, or Religious'}
          </p>
        </div>
        {myReferrals.length > 0 ? (
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <Sparkles className="h-4 w-4 shrink-0 text-[#D49A14]" />
        )}
      </button>

      {/* Effort 2: Pray for the Weekend */}
      <button
        type="button"
        onClick={() => {
          if (layout === 'mobile') setMobileGlanceOpen(false);
          setVigilOpen(true);
        }}
        className={`group flex min-h-[64px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 sm:px-4 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          myVigilHoursCount > 0
            ? 'border-emerald-300 bg-emerald-50/55 hover:border-emerald-400'
            : openVigilHoursCount > 0
              ? 'border-[#F0B323] bg-[#FFFDF4] hover:bg-[#FEF6D6]/70'
              : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/40'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A] sm:text-base">
            <span aria-hidden="true" className="shrink-0">🙏</span>
            <span className="break-words">Pray for the Weekend</span>
          </p>
          <p
            className={`mt-0.5 text-xs sm:text-sm leading-snug tabular-nums line-clamp-2 ${
              myVigilHoursCount > 0 ? 'font-semibold text-emerald-700' : 'text-[#53565A]/85'
            }`}
          >
            {myVigilHoursCount > 0
              ? `Vigil Reserved ✓ (${myVigilHoursCount} hr) · ${openVigilHoursCount} open`
              : openVigilHoursCount > 0
                ? `24-Hour Vigil · ${openVigilHoursCount} open ${openVigilHoursCount === 1 ? 'hour' : 'hours'}`
                : '24-Hour Vigil · All 24 hours covered'}
          </p>
        </div>
        {myVigilHoursCount > 0 ? (
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <Flame
            className={`h-4 w-4 shrink-0 ${
              openVigilHoursCount > 0 ? 'text-[#D49A14]' : 'text-emerald-600'
            }`}
          />
        )}
      </button>

      {/* Effort 3: Pray for a Couple */}
      <button
        type="button"
        onClick={() => {
          if (layout === 'mobile') setMobileGlanceOpen(false);
          setPrayerCoupleOpen(true);
        }}
        className={`group flex min-h-[64px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 sm:px-4 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          myOffer?.loveLetterMode && myOffer.loveLetterMode !== 'none'
            ? 'border-emerald-300 bg-emerald-50/55 hover:border-emerald-400'
            : myOffer?.matchedCandidateFirstNames?.trim()
              ? 'border-[#CB333B]/45 bg-[#FFF7F7] hover:border-[#CB333B]'
              : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A] sm:text-base">
            <span aria-hidden="true" className="shrink-0">💌</span>
            <span className="break-words">Pray for a Couple</span>
          </p>
          <p
            className={`mt-0.5 text-xs sm:text-sm leading-snug line-clamp-2 ${
              myOffer?.loveLetterMode && myOffer.loveLetterMode !== 'none'
                ? 'font-semibold text-emerald-700'
                : myOffer?.matchedCandidateFirstNames?.trim()
                  ? 'font-semibold text-[#CB333B]'
                  : 'text-[#53565A]/85'
            }`}
          >
            {myOffer?.matchedCandidateFirstNames?.trim()
              ? `${prayerCoupleStatusLabel} · ${formatCoupleName(myOffer.matchedCandidateFirstNames)}`
              : `1:1 Prayer Couple · ${prayerCoupleStatusLabel}`}
          </p>
        </div>
        <HeartHandshake className="h-4 w-4 shrink-0 text-[#CB333B]" />
      </button>

      {/* Effort 4: Clear the Way */}
      <button
        type="button"
        onClick={() => {
          if (layout === 'mobile') setMobileGlanceOpen(false);
          setClearTheWayOpen(true);
        }}
        className={`group flex min-h-[64px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 sm:px-4 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          myLogisticsOffers.length > 0
            ? 'border-emerald-300 bg-emerald-50/55 hover:border-emerald-400'
            : openRideNeedsForWeekend.length > 0
              ? 'border-[#F0B323]/80 bg-[#FFFDF4] hover:border-[#CB333B]/45'
              : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A] sm:text-base">
            <span aria-hidden="true" className="shrink-0">🚗</span>
            <span className="break-words">Clear the Way</span>
          </p>
          <p
            className={`mt-0.5 text-xs sm:text-sm leading-snug line-clamp-2 ${
              myLogisticsOffers.length > 0 ? 'font-semibold text-emerald-700' : 'text-[#53565A]/85'
            }`}
          >
            {myLogisticsOffers.length > 0
              ? `${myLogisticsOffers.length} active ${myLogisticsOffers.length === 1 ? 'offer' : 'offers'} ✓`
              : openRideNeedsForWeekend.length > 0
                ? `${openRideNeedsForWeekend.length} open ${openRideNeedsForWeekend.length === 1 ? 'ride need' : 'ride needs'} · Rides or Home Care`
                : 'Offer a Ride, Logistics, or Home Care'}
          </p>
        </div>
        {myLogisticsOffers.length > 0 ? (
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <Car className="h-4 w-4 shrink-0 text-[#007a82]" />
        )}
      </button>

      {/* Effort 5: Keep the Dream Alive */}
      <button
        type="button"
        onClick={() => {
          if (layout === 'mobile') setMobileGlanceOpen(false);
          setKeepDreamAliveOpen(true);
        }}
        className={`group flex min-h-[64px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 sm:px-4 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          myGiftsForWeekend.length > 0
            ? 'border-emerald-300 bg-emerald-50/55 hover:border-emerald-400'
            : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A] sm:text-base">
            <span aria-hidden="true" className="shrink-0">💛</span>
            <span className="break-words">Keep the Dream Alive</span>
          </p>
          <p
            className={`mt-0.5 text-xs sm:text-sm leading-snug line-clamp-2 ${
              myGiftsForWeekend.length > 0 ? 'font-semibold text-emerald-700' : 'text-[#53565A]/85'
            }`}
          >
            {myGiftsForWeekend.length > 0
              ? `${myGiftsForWeekend.length} ${myGiftsForWeekend.length === 1 ? 'gift pledged' : 'gifts pledged'} ✓`
              : 'Sponsor a Couple/Priest or Support'}
          </p>
        </div>
        {myGiftsForWeekend.length > 0 ? (
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <Gift className="h-4 w-4 shrink-0 text-[#D49A14]" />
        )}
      </button>

      {/* Effort 6: Join the Salubong */}
      <button
        type="button"
        onClick={() => {
          if (layout === 'mobile') setMobileGlanceOpen(false);
          void handleOneTapSalubongClick();
        }}
        className={`group flex min-h-[64px] w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 sm:px-4 text-left transition-all hover:shadow-md active:scale-[0.99] ${
          isSalubongGoing
            ? 'border-emerald-400 bg-emerald-50/75 hover:bg-emerald-50'
            : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
        }`}
      >
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A] sm:text-base">
            <span aria-hidden="true" className="shrink-0">🕊️</span>
            <span className="break-words">Join the Salubong</span>
          </p>
          <p
            className={`mt-0.5 text-xs sm:text-sm leading-snug line-clamp-2 ${
              isSalubongGoing ? 'font-semibold text-emerald-700' : 'text-[#53565A]/85'
            }`}
          >
            {isSalubongGoing
              ? `Going ✓ · Sun 3:30 PM (${totalSalubongFamilies} families)`
              : `I'll Be There · Sun 3:30 PM`}
          </p>
        </div>
        {isSalubongGoing ? (
          <Check className="h-4 w-4 shrink-0 text-emerald-600" />
        ) : (
          <Heart className="h-4 w-4 shrink-0 text-[#CB333B]" />
        )}
      </button>
    </div>
  );

  const formattedDates = formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate);

  return (
    <>
      {modalOnly ? (
        modalOpen && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/50 p-3 sm:p-5 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            aria-labelledby="post-login-sustain-modal-title"
            onClick={() => {
              if (!anySubModalOpen) onCloseModal?.();
            }}
          >
            <div
              className="relative flex w-full max-w-[calc(100vw-1.5rem)] sm:max-w-2xl max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                aria-hidden="true"
                className="h-1.5 w-full shrink-0 bg-gradient-to-r from-[#CB333B] to-[#F0B323]"
              />

              {/* Modal Header with Standardized Top-Right Close Button */}
              <div className="flex items-start justify-between gap-3 border-b border-gray-100 bg-white px-4 py-4 sm:px-6">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-medium lowercase text-[#CB333B]">
                    paying forward the gift of the weekend · six ways to accompany
                  </p>
                  <h2
                    id="post-login-sustain-modal-title"
                    className="font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl break-words"
                  >
                    sustain {weekendName.toLowerCase()} weekend
                  </h2>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-montserrat-light text-[#53565A]/80 tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 shrink-0 text-[#CB333B]" />
                      {formattedDates}
                    </span>
                    <span aria-hidden="true">·</span>
                    {(() => {
                      const venueMapsUrl = resolveWeekendVenueMapsUrl(
                        nextWeekend.venueName,
                        nextWeekend.venueMapsUrl
                      );
                      if (!venueMapsUrl) {
                        return (
                          <span className="inline-flex min-w-0 items-center gap-1">
                            <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                            <span className="break-words">{nextWeekend.venueName}</span>
                          </span>
                        );
                      }
                      return (
                        <a
                          href={venueMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-w-0 items-center gap-1 text-[#007a82] hover:text-[#CB333B] hover:underline"
                        >
                          <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                          <span className="break-words">{nextWeekend.venueName}</span>
                          <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                        </a>
                      );
                    })()}
                    {daysUntil >= 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#53565A]">
                          {daysUntil === 0 ? 'This Weekend' : `${daysUntil}d away`}
                        </span>
                      </>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onCloseModal?.()}
                  aria-label="Close Sustain the Next Weekend"
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200/80 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-[#FFF5F5] hover:text-[#CB333B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]/40"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Scrollable Body: Quiet Continuity Note + All 6 Companioning Efforts */}
              <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-montserrat-light text-[#53565A]/80 tabular-nums">
                  <span>
                    Choose any way to accompany our upcoming candidates and Presenting Team.
                  </span>
                  <span className="text-[#53565A]/75">
                    You&apos;ve sustained{' '}
                    <strong className="font-semibold text-[#53565A]">
                      {continuityCounts.weekendsSustained}{' '}
                      {continuityCounts.weekendsSustained === 1 ? 'Weekend' : 'Weekends'}
                    </strong>
                    <span aria-hidden="true"> · </span>
                    <strong className="font-semibold text-[#53565A]">
                      {continuityCounts.salubongsAttended}{' '}
                      {continuityCounts.salubongsAttended === 1 ? 'Salubong' : 'Salubongs'}
                    </strong>
                  </span>
                </div>

                {renderSixEffortsGrid('modal')}

                {reminderAlerts.length > 0 && (
                  <div className="flex items-start gap-2 border-t border-gray-100 pt-3 text-xs font-montserrat-light text-[#53565A]/80">
                    <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D49A14]" />
                    <p className="leading-snug">
                      <strong className="font-semibold text-[#53565A]">
                        {reminderAlerts[0].windowLabel}:
                      </strong>{' '}
                      {reminderAlerts[0].message}
                    </p>
                  </div>
                )}
              </div>

              {/* Clean Exit & Portal Bridge Footer (Prevents any Dead End) */}
              <div className="flex flex-col-reverse gap-2.5 border-t border-gray-100 bg-[#FAFAF8] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <button
                  type="button"
                  onClick={() => onCloseModal?.()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B] whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" />
                  Back to Choices
                </button>

                {onOpenFullPortal && (
                  <button
                    type="button"
                    disabled={openingPortal}
                    onClick={onOpenFullPortal}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#B02A31] disabled:cursor-wait disabled:opacity-75 whitespace-nowrap"
                  >
                    {openingPortal ? 'Opening Full Portal...' : 'Open Full Portal'}
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      ) : bentoCompactGrid ? (
        <section
          aria-label="Sustain the Next Weekend"
          className="flex h-full min-h-0 min-w-0 flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-3.5 shadow-2xs"
        >
          <div className="flex shrink-0 items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="truncate font-heading text-sm font-medium lowercase text-[#1A1C1E]">
                sustain the next weekend
              </h2>
              <p className="truncate text-xs font-normal text-[#53565A]">
                {weekendName} · {daysUntil === 0 ? 'This Weekend' : daysUntil > 0 ? `${daysUntil}d away` : formattedDates}
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center rounded-full border border-[#F0B323]/60 bg-[#FFFDF4] px-2.5 py-1 text-xs font-semibold text-[#8C6400]">
              6 Ways
            </span>
          </div>

          <div className="grid flex-1 min-h-0 grid-cols-3 grid-rows-2 gap-2 keep-cols">
            {[
              {
                key: 'light',
                emoji: '🕯️',
                label: 'Pass Light',
                status: myReferrals.length > 0 ? `${myReferrals.length} shared ✓` : 'Invite',
                done: myReferrals.length > 0,
                onClick: () => setInviteOpen(true),
              },
              {
                key: 'vigil',
                emoji: '🙏',
                label: '24h Vigil',
                status:
                  myVigilHoursCount > 0
                    ? `${myVigilHoursCount}h reserved ✓`
                    : `${openVigilHoursCount} open`,
                done: myVigilHoursCount > 0,
                onClick: () => setVigilOpen(true),
              },
              {
                key: 'prayer',
                emoji: '💌',
                label: 'Prayer Pair',
                status: myOffer ? prayerCoupleStatusLabel : 'Offer 1:1',
                done: Boolean(myOffer?.loveLetterMode && myOffer.loveLetterMode !== 'none'),
                onClick: () => setPrayerCoupleOpen(true),
              },
              {
                key: 'clear',
                emoji: '🚗',
                label: 'Clear Way',
                status:
                  myLogisticsOffers.length > 0
                    ? `${myLogisticsOffers.length} offer ✓`
                    : openRideNeedsForWeekend.length > 0
                      ? `${openRideNeedsForWeekend.length} ride needs`
                      : 'Rides & Care',
                done: myLogisticsOffers.length > 0,
                onClick: () => setClearTheWayOpen(true),
              },
              {
                key: 'dream',
                emoji: '💛',
                label: 'Keep Dream',
                status: myGiftsForWeekend.length > 0 ? 'Pledged ✓' : 'Support',
                done: myGiftsForWeekend.length > 0,
                onClick: () => setKeepDreamAliveOpen(true),
              },
              {
                key: 'salubong',
                emoji: '🕊️',
                label: 'Salubong',
                status: isSalubongGoing ? 'Going ✓' : 'Sun 3:30 PM',
                done: isSalubongGoing,
                onClick: () => void handleOneTapSalubongClick(),
              },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
                className={`flex min-h-0 min-w-0 cursor-pointer flex-col justify-between rounded-xl border px-2.5 py-2 text-left transition-all hover:border-[#F0B323] hover:bg-[#FFFDF4] active:scale-[0.98] ${
                  item.done
                    ? 'border-emerald-300 bg-emerald-50/55'
                    : 'border-gray-200/90 bg-[#FAF9F6]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span aria-hidden="true" className="text-sm leading-none">
                    {item.emoji}
                  </span>
                  {item.done && <Check className="h-3 w-3 shrink-0 text-emerald-600" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold leading-tight text-[#1A1C1E]">
                    {item.label}
                  </p>
                  <p
                    className={`truncate text-xs leading-tight ${
                      item.done ? 'font-semibold text-emerald-700' : 'text-[#53565A]'
                    }`}
                  >
                    {item.status}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      ) : tabletPortraitRail ? (
        <section
          aria-label="Sustain the Weekend"
          className="flex h-full min-h-0 min-w-0 flex-col justify-between gap-2.5 overflow-y-auto no-scrollbar rounded-[20px] border border-gray-200/90 bg-white p-3.5 min-[860px]:p-4 shadow-xs"
        >
          {/* Header: Sustain the Weekend, WWME DOP badge, and 6 Ways to Sustain */}
          <div className="space-y-2 border-b border-gray-100 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="inline-flex items-center rounded-full bg-[#CB333B]/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-[#CB333B]">
                WWME DOP
              </span>
              <span className="inline-flex items-center rounded-full border border-[#F0B323]/60 bg-[#FFFDF4] px-2 py-0.5 text-[11px] font-semibold text-[#8C6400]">
                6 Ways to Sustain
              </span>
            </div>
            <h2 className="font-heading text-base font-semibold leading-snug text-[#1A1C1E] break-words">
              Sustain the Weekend
            </h2>
            <p className="text-xs leading-snug text-[#53565A]">
              Paying forward the gift of the Weekend across our diocese.
            </p>
          </div>

          {/* Section 1: Upcoming Weekend */}
          <div className="rounded-2xl border border-gray-200/80 bg-[#FAF9F6] p-3 space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#CB333B]">
                Upcoming Weekend
              </p>
              {daysUntil >= 0 && (
                <span className="text-[11px] font-semibold text-[#53565A] tabular-nums">
                  {daysUntil === 0 ? 'Now' : `${daysUntil}d away`}
                </span>
              )}
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold leading-snug text-[#1A1C1E] break-words">
                Next: {formattedDates}
              </p>
              {(() => {
                const venueMapsUrl = resolveWeekendVenueMapsUrl(
                  nextWeekend.venueName,
                  nextWeekend.venueMapsUrl
                );
                const venueLabel = nextWeekend.venueName || 'Venue TBA';
                if (!venueMapsUrl) {
                  return (
                    <p className="flex items-start gap-1 text-xs leading-snug text-[#53565A] break-words">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                      <span>{venueLabel}</span>
                    </p>
                  );
                }
                return (
                  <a
                    href={venueMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-1 text-xs font-medium leading-snug text-[#007a82] hover:text-[#CB333B] hover:underline break-words"
                  >
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                    <span>{venueLabel}</span>
                    <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                  </a>
                );
              })()}
            </div>
            <div className="grid grid-cols-1 min-[860px]:grid-cols-2 gap-1.5 pt-1">
              <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-gray-200/80 bg-white px-2.5 py-1.5 min-[860px]:flex-col min-[860px]:items-start min-[860px]:gap-0.5 min-[860px]:py-2">
                <p className="text-[11px] font-medium leading-tight text-[#53565A]">
                  Candidates
                </p>
                <p className="text-sm font-bold leading-tight text-[#1A1C1E] tabular-nums whitespace-nowrap">
                  {activeCandidatesCount}/15
                </p>
              </div>
              <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-gray-200/80 bg-white px-2.5 py-1.5 min-[860px]:flex-col min-[860px]:items-start min-[860px]:gap-0.5 min-[860px]:py-2">
                <p className="text-[11px] font-medium leading-tight text-[#53565A]">
                  Team Slots
                </p>
                <p className="text-sm font-bold leading-tight text-[#1A1C1E] tabular-nums whitespace-nowrap">
                  {assignedTeamSlotsCount}/4
                </p>
              </div>
            </div>
          </div>

          {/* Section 2: Love Offering & Pledges */}
          <div className="rounded-2xl border border-[#F0B323]/45 bg-[#FFFDF4] p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1A1C1E]">
                Love Offering &amp; Pledges
              </p>
              <Gift className="h-4 w-4 shrink-0 text-[#9A6E00]" />
            </div>
            <div className="flex items-baseline justify-between gap-2 text-xs text-[#53565A]">
              <span className="tabular-nums font-medium">
                {weekendGiftsCount} {weekendGiftsCount === 1 ? 'pledge' : 'pledges'} shared
              </span>
              <span className="tabular-nums text-[11px] text-[#8C6400]">
                {myGiftsForWeekend.length > 0 ? 'You pledged ✓' : 'Open'}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#F0B323]/20">
              <div
                className="h-full rounded-full bg-[#F0B323] transition-all"
                style={{
                  width: `${Math.min(100, Math.max(8, weekendGiftsCount * 10))}%`,
                }}
              />
            </div>
            <button
              type="button"
              onClick={() => setKeepDreamAliveOpen(true)}
              className="inline-flex min-h-[36px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F0B323]/70 bg-white px-2.5 text-xs font-semibold text-[#8C6400] transition-colors hover:bg-[#FEF6D6]"
            >
              <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
              <span>Contribute</span>
            </button>
          </div>

          {/* Section 3: Prayer Vigil & Palanca Commitments */}
          <div className="flex flex-1 min-h-0 flex-col gap-2">
            <p className="px-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#53565A]">
              Prayer Vigil &amp; Palanca
            </p>
            <div className="flex flex-1 min-h-0 flex-col gap-1.5 overflow-y-auto no-scrollbar">
              {[
                {
                  key: 'parish-invites',
                  emoji: '🕯️',
                  label: 'Parish Invites',
                  detail:
                    myReferrals.length > 0
                      ? `${myReferrals.length} shared ✓`
                      : 'Pass on the Light',
                  done: myReferrals.length > 0,
                  onClick: () => setInviteOpen(true),
                },
                {
                  key: 'vigil-24h',
                  emoji: '🙏',
                  label: '24h Vigil',
                  detail:
                    myVigilHoursCount > 0
                      ? `${myVigilHoursCount}h reserved · ${coveredVigilHoursCount}/24h`
                      : `${coveredVigilHoursCount}/24h covered`,
                  done: myVigilHoursCount > 0,
                  onClick: () => setVigilOpen(true),
                },
                {
                  key: 'prayer-partners',
                  emoji: '💌',
                  label: 'Prayer Partners',
                  detail: myOffer
                    ? prayerCoupleStatusLabel
                    : `${weekendPrayerPairsCount} pairs offered`,
                  done: Boolean(myOffer?.loveLetterMode && myOffer.loveLetterMode !== 'none'),
                  onClick: () => setPrayerCoupleOpen(true),
                },
                {
                  key: 'clergy-support',
                  emoji: '🚗',
                  label: 'Clergy & Ride Support',
                  detail:
                    myLogisticsOffers.length > 0
                      ? `${myLogisticsOffers.length} active ✓`
                      : openRideNeedsForWeekend.length > 0
                        ? `${openRideNeedsForWeekend.length} open needs`
                        : 'Clear the Way',
                  done: myLogisticsOffers.length > 0,
                  onClick: () => setClearTheWayOpen(true),
                },
                {
                  key: 'salubong-rsvp',
                  emoji: '🕊️',
                  label: 'Join the Salubong',
                  detail: isSalubongGoing
                    ? `Going ✓ (${totalSalubongFamilies})`
                    : 'Sun 3:30 PM',
                  done: isSalubongGoing,
                  onClick: () => void handleOneTapSalubongClick(),
                },
              ].map((row) => (
                <button
                  key={row.key}
                  type="button"
                  onClick={row.onClick}
                  className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                    row.done
                      ? 'border-emerald-300 bg-emerald-50/60 hover:bg-emerald-50'
                      : 'border-gray-200/85 bg-[#FAF9F6] hover:border-[#CB333B]/45 hover:bg-white'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span aria-hidden="true" className="text-sm leading-none shrink-0">
                      {row.emoji}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-tight text-[#1A1C1E] break-words">
                        {row.label}
                      </p>
                      <p
                        className={`text-[11px] leading-tight tabular-nums break-words ${
                          row.done ? 'font-semibold text-emerald-700' : 'text-[#53565A]'
                        }`}
                      >
                        {row.detail}
                      </p>
                    </div>
                  </div>
                  {row.done ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#53565A]/55" />
                  )}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/50 px-2.5 py-2 text-[11px] text-emerald-900">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
              <span className="leading-snug">
                <strong>Keep Sustaining:</strong> {continuityCounts.weekendsSustained}{' '}
                {continuityCounts.weekendsSustained === 1 ? 'Weekend' : 'Weekends'} ·{' '}
                {continuityCounts.salubongsAttended}{' '}
                {continuityCounts.salubongsAttended === 1 ? 'Salubong' : 'Salubongs'}
              </span>
            </div>
          </div>

          {/* Section 4: Diocesan Giving button pinned at the bottom */}
          <button
            type="button"
            onClick={() => setKeepDreamAliveOpen(true)}
            className="mt-auto inline-flex min-h-[44px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#CB333B] px-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B02A31]"
          >
            <Gift className="h-4 w-4 shrink-0 text-[#F0B323]" />
            <span>Diocesan Giving</span>
          </button>
        </section>
      ) : (
        <>
          {/* All Screen Sizes (Phone, Tablet & Desktop): Always Show All 6 Sustain Effort Buttons */}
          <section
            aria-label="Sustain the Next Weekend"
            className={
              bentoMode
                ? 'relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-gray-200/85 bg-white p-4 sm:p-6 space-y-4'
                : borderedWidget
                  ? 'relative block min-w-0 overflow-hidden rounded-2xl border-2 border-[#F0B323]/75 bg-white p-4 sm:p-5 space-y-4 shadow-xs transition-shadow hover:border-[#F0B323] hover:shadow-md'
                  : 'relative block min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 space-y-4'
            }
          >
            {borderedWidget && (
              <button
                type="button"
                onClick={() => setMobileGlanceOpen(true)}
                aria-label="Expand Sustain the Next Weekend"
                className="absolute right-3 top-3 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-[#F0B323]/20 text-[#8C6400] transition-colors hover:bg-[#F0B323] hover:text-slate-900"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}

            {/* Row 1: Next Upcoming Weekend Context + Quiet Personal Continuity Counter */}
            <div
              className={
                bentoMode
                  ? 'flex min-w-0 flex-col gap-2'
                  : `flex min-w-0 flex-col gap-2.5 md:flex-row md:items-center md:justify-between ${borderedWidget ? 'pr-10' : ''}`
              }
            >
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-medium lowercase text-[#CB333B]">
                  paying forward the gift of the weekend · six ways to accompany
                </p>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <h2 className="font-heading text-base font-medium lowercase text-[#53565A] sm:text-lg break-words">
                    sustain {weekendName.toLowerCase()} weekend
                  </h2>
                  {!hideSummaryHeader && (
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#53565A]/75 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 shrink-0 text-[#CB333B]" />
                        {formattedDates}
                      </span>
                      <span aria-hidden="true">·</span>
                      {(() => {
                        const venueMapsUrl = resolveWeekendVenueMapsUrl(
                          nextWeekend.venueName,
                          nextWeekend.venueMapsUrl
                        );
                        if (!venueMapsUrl) {
                          return (
                            <span className="inline-flex min-w-0 items-center gap-1">
                              <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                              <span className="break-words">{nextWeekend.venueName}</span>
                            </span>
                          );
                        }
                        return (
                          <a
                            href={venueMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-w-0 items-center gap-1 text-[#007a82] hover:text-[#CB333B] hover:underline"
                          >
                            <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                            <span className="break-words">{nextWeekend.venueName}</span>
                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                          </a>
                        );
                      })()}
                    </span>
                  )}
                </div>

                {/* Countdown & Confirmed Sign-Ups Pills (Hidden on /weekend where preparing the weekend already owns them) */}
                {!hideSummaryHeader && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {daysUntil >= 0 && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CB333B]/25 bg-[#FFF5F5] px-2.5 py-1 text-xs font-semibold text-[#CB333B] tabular-nums">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        {daysUntil === 0
                          ? 'This Weekend'
                          : `${daysUntil} ${daysUntil === 1 ? 'day' : 'days'} to go`}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 tabular-nums">
                      <HeartHandshake className="h-3.5 w-3.5 shrink-0" />
                      {confirmedSignUpsCount} Confirmed{' '}
                      {confirmedSignUpsCount === 1 ? 'Sign-Up' : 'Sign-Ups'}
                    </span>
                  </div>
                )}
              </div>

              {/* Quiet Personal Continuity Counter (private to signed-in member — never a leaderboard) */}
              <p
                className={
                  bentoMode
                    ? 'text-xs text-[#53565A]/75 tabular-nums'
                    : 'shrink-0 text-xs text-[#53565A]/75 tabular-nums md:text-right'
                }
              >
                You&apos;ve sustained{' '}
                <strong className="font-semibold text-[#53565A]">
                  {continuityCounts.weekendsSustained}{' '}
                  {continuityCounts.weekendsSustained === 1 ? 'Weekend' : 'Weekends'}
                </strong>
                <span aria-hidden="true"> · </span>
                <strong className="font-semibold text-[#53565A]">
                  {continuityCounts.salubongsAttended}{' '}
                  {continuityCounts.salubongsAttended === 1 ? 'Salubong' : 'Salubongs'}
                </strong>{' '}
                attended
              </p>
            </div>

            {/* Row 2: Six One-Tap Companioning Efforts (Couples, Priests, & Religious) */}
            {renderSixEffortsGrid('card')}

            {/* Optional Gentle T-7 / T-48 Reminder Strip (respects /notifications channel settings) */}
            {reminderAlerts.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs text-[#53565A]/80">
                <div className="flex items-start gap-2 min-w-0">
                  <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D49A14]" />
                  <p className="leading-snug">
                    <strong className="text-[#53565A]">{reminderAlerts[0].windowLabel}:</strong>{' '}
                    {reminderAlerts[0].message}
                  </p>
                </div>
                <Link
                  href="/notifications"
                  className="shrink-0 text-xs font-semibold text-[#007a82] hover:underline whitespace-nowrap"
                >
                  Reminder settings →
                </Link>
              </div>
            )}
          </section>

          {/* Mobile "Quick Glance" Modal containing all 6 Companioning Efforts */}
          <MobileQuickGlanceModal
            open={mobileGlanceOpen}
            onOpenChange={setMobileGlanceOpen}
            title={`Sustain ${weekendName} Weekend`}
            category="Paying Forward the Gift · Six Ways to Accompany"
            subtitle={`${formattedDates} · ${nextWeekend.venueName}${
              daysUntil >= 0
                ? ` · ${daysUntil === 0 ? 'This Weekend' : `${daysUntil}d away`}`
                : ''
            }`}
            icon={<Flame className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
          >
            <div className="space-y-4">
              <p className="text-xs text-[#53565A]/80 tabular-nums">
                You&apos;ve sustained{' '}
                <strong className="font-semibold text-[#53565A]">
                  {continuityCounts.weekendsSustained}{' '}
                  {continuityCounts.weekendsSustained === 1 ? 'Weekend' : 'Weekends'}
                </strong>
                <span aria-hidden="true"> · </span>
                <strong className="font-semibold text-[#53565A]">
                  {continuityCounts.salubongsAttended}{' '}
                  {continuityCounts.salubongsAttended === 1 ? 'Salubong' : 'Salubongs'}
                </strong>{' '}
                attended
              </p>

              {renderSixEffortsGrid('mobile')}

              {reminderAlerts.length > 0 && (
                <div className="flex flex-col gap-2 border-t border-gray-100 pt-3 text-xs text-[#53565A]/80">
                  <div className="flex items-start gap-2 min-w-0">
                    <Bell className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D49A14]" />
                    <p className="leading-snug">
                      <strong className="text-[#53565A]">{reminderAlerts[0].windowLabel}:</strong>{' '}
                      {reminderAlerts[0].message}
                    </p>
                  </div>
                  <Link
                    href="/notifications"
                    onClick={() => setMobileGlanceOpen(false)}
                    className="text-xs font-semibold text-[#007a82] hover:underline"
                  >
                    Reminder settings →
                  </Link>
                </div>
              )}
            </div>
          </MobileQuickGlanceModal>
        </>
      )}

      {/* Six Frictionless Pop-Up Flows */}
      <PassOnTheLightModal
        open={inviteOpen}
        weekend={nextWeekend}
        allWeekends={weekends}
        profileId={profileId}
        displayName={displayName}
        myReferrals={myReferrals}
        onClose={() => setInviteOpen(false)}
        onSubmitReferral={handleSubmitReferral}
      />

      <PrayerVigilModal
        open={vigilOpen}
        weekend={nextWeekend}
        vigilHours={vigilHours}
        isClergyOrReligious={isClergyOrReligious}
        displayName={displayName}
        onClose={() => setVigilOpen(false)}
        onToggleHour={handleToggleVigilHour}
      />

      <PrayerCoupleModal
        open={prayerCoupleOpen}
        weekend={nextWeekend}
        existingOffer={myOffer}
        displayName={displayName}
        isClergyOrReligious={isClergyOrReligious}
        onClose={() => setPrayerCoupleOpen(false)}
        onCreateOrUpdateOffer={handleCreateOrUpdateOffer}
        onWithdrawOffer={handleWithdrawOffer}
        onSubmitLoveLetter={handleSubmitLoveLetter}
        onToggleWelcomeCall={handleToggleWelcomeCall}
      />

      <ClearTheWayModal
        open={clearTheWayOpen}
        weekend={nextWeekend}
        openRideNeeds={openRideNeedsForWeekend}
        myOffers={myLogisticsOffers}
        onClose={() => setClearTheWayOpen(false)}
        onSaveOffer={handleSaveLogisticsOffer}
        onDeleteOffer={handleDeleteLogisticsOffer}
      />

      <KeepTheDreamAliveModal
        open={keepDreamAliveOpen}
        weekend={nextWeekend}
        myGifts={myGiftsForWeekend}
        donorDisplayName={displayName}
        onClose={() => setKeepDreamAliveOpen(false)}
        onCreateGift={handleCreateWeekendGift}
        onDeleteGift={deleteWeekendGift}
      />

      <SalubongRsvpModal
        open={salubongOpen}
        weekend={nextWeekend}
        rsvp={mySalubongRsvp}
        displayName={displayName}
        isPrayerCouple={Boolean(myOffer)}
        totalAttendingFamilies={totalSalubongFamilies}
        onClose={() => setSalubongOpen(false)}
        onUpdateRsvp={handleUpdateSalubongRsvp}
      />
    </>
  );
}
