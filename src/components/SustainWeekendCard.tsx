'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, Calendar, Check, Flame, Heart, HeartHandshake, MapPin } from 'lucide-react';
import { PrayerVigilModal } from '@/components/sustain/PrayerVigilModal';
import { PrayerCoupleModal } from '@/components/sustain/PrayerCoupleModal';
import { SalubongRsvpModal } from '@/components/sustain/SalubongRsvpModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  buildHydratedVigilGrid,
  buildSustainReminderAlerts,
  deletePrayerCoupleOfferInFirestore,
  deletePrayerVigilSignupInFirestore,
  upsertPrayerCoupleOfferInFirestore,
  upsertPrayerVigilSignupInFirestore,
  upsertSalubongRsvpInFirestore,
  type HydratedVigilHour,
} from '@/lib/sustain-weekend-sync';
import {
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import type {
  CommunityProfile,
  PrayerCoupleLoveLetterMode,
  WeekendBatch,
} from '@/types/communio';

interface SustainWeekendCardProps {
  /** Optional current user profile; falls back to claimed profile in store. */
  profile?: CommunityProfile | null;
  /** Optional explicit Weekend override; defaults to next upcoming Diocesan Weekend. */
  weekendOverride?: WeekendBatch | null;
}

/**
 * Universal "Sustain the Next Weekend" Card placed right below <RoleDashboardHero />
 * across every authenticated member and leadership home view:
 * Encountered Members, Presenting Teams & Priests, Pillar 1, Pillar 2, Pillar 3, Pillar 4, and ZET.
 */
export function SustainWeekendCard({
  profile: profileProp,
  weekendOverride,
}: SustainWeekendCardProps) {
  const { firebaseUser } = useFirebaseAuth();

  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const salubongRsvps = useCommunioStore((s) => s.salubongRsvps);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const memberNotificationChannels = useCommunioStore((s) => s.memberNotificationChannels);

  const togglePrayerVigilHour = useCommunioStore((s) => s.togglePrayerVigilHour);
  const upsertPrayerCoupleOffer = useCommunioStore((s) => s.upsertPrayerCoupleOffer);
  const deletePrayerCoupleOffer = useCommunioStore((s) => s.deletePrayerCoupleOffer);
  const submitPrayerCoupleLoveLetter = useCommunioStore((s) => s.submitPrayerCoupleLoveLetter);
  const togglePrayerCoupleWelcomeCall = useCommunioStore((s) => s.togglePrayerCoupleWelcomeCall);
  const toggleSalubongRsvp = useCommunioStore((s) => s.toggleSalubongRsvp);

  const [vigilOpen, setVigilOpen] = useState(false);
  const [prayerCoupleOpen, setPrayerCoupleOpen] = useState(false);
  const [salubongOpen, setSalubongOpen] = useState(false);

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
  const displayName =
    myProfile?.displayName ||
    firebaseUser?.displayName ||
    (activeRole === 'zet_priest' ? 'Fr. Lorenz Talangan, CM' : 'Encountered Couple');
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

    // Include historical baseline for encountered members so continuity feels warm and encouraging
    const pastBaseline = myProfile?.batchNumber && myProfile.batchNumber < 120 ? 2 : 0;
    const salubongBaseline = myProfile?.batchNumber && myProfile.batchNumber < 120 ? 3 : 0;
    return {
      weekendsSustained: sustainedWeekends.size + pastBaseline,
      salubongsAttended: salubongWeekends.size + salubongBaseline,
    };
  }, [prayerVigilSlots, prayerCoupleOffers, sundayCommunityRsvps, salubongRsvps, profileId, displayName, myProfile]);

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
      myOffer,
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
    myOffer,
    isSalubongGoing,
    memberNotificationChannels,
    myProfile,
  ]);

  if (!nextWeekend) return null;

  const weekendName = formatWeekendName(nextWeekend.startDate);
  const daysUntil = getDaysUntilWeekend(nextWeekend.startDate);

  const prayerCoupleStatusLabel = !myOffer
    ? 'Sign Up'
    : myOffer.loveLetterMode !== 'none'
      ? 'Love Letter Submitted'
      : myOffer.matchedCandidateFirstNames?.trim()
        ? 'Matched'
        : 'Offered · Awaiting Match';

  // Handlers with Firestore sync when signed in & verified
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

  return (
    <>
      <section
        aria-label="Sustain the Next Weekend"
        className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5 space-y-4"
      >
        {/* Row 1: Next Upcoming Weekend Context + Quiet Personal Continuity Counter */}
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium lowercase text-[#CB333B]">
              paying forward the gift of the weekend
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
              <h2 className="font-heading text-base font-medium lowercase text-[#53565A] sm:text-lg">
                sustain {weekendName.toLowerCase()} weekend
              </h2>
              <span className="text-xs text-[#53565A]/75 tabular-nums">
                Batch #{nextWeekend.batchNumber}
                <span aria-hidden="true"> · </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#CB333B]" />
                  {nextWeekend.startDate} to {nextWeekend.endDate}
                </span>
                <span aria-hidden="true"> · </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-[#CB333B]" />
                  {nextWeekend.venueName}
                </span>
                {daysUntil >= 0 && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <strong className="text-[#53565A]">
                      {daysUntil === 0 ? 'This Weekend' : `${daysUntil}d away`}
                    </strong>
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Quiet Personal Continuity Counter (private to signed-in member — never a leaderboard) */}
          <p className="shrink-0 text-xs text-[#53565A]/75 tabular-nums md:text-right">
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

        {/* Row 2: Three One-Tap Companioning Action Buttons */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Action 1: Join Prayer Vigil */}
          <button
            type="button"
            onClick={() => setVigilOpen(true)}
            className={`group flex min-h-[58px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
              myVigilHoursCount > 0
                ? 'border-emerald-300 bg-emerald-50/55 hover:border-emerald-400'
                : openVigilHoursCount > 0
                  ? 'border-[#F0B323] bg-[#FFFDF4] hover:bg-[#FEF6D6]/70'
                  : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/40'
            }`}
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A] sm:text-sm whitespace-nowrap">
                <span aria-hidden="true">🙏</span>
                <span>Join Prayer Vigil</span>
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/80 tabular-nums truncate">
                {myVigilHoursCount > 0
                  ? `Praying (${myVigilHoursCount} hr) · ${openVigilHoursCount} open`
                  : openVigilHoursCount > 0
                    ? `${openVigilHoursCount} open ${openVigilHoursCount === 1 ? 'hour' : 'hours'}`
                    : 'All 24 hours covered'}
              </p>
            </div>
            <Flame
              className={`h-4 w-4 shrink-0 ${
                openVigilHoursCount > 0 ? 'text-[#D49A14]' : 'text-emerald-600'
              }`}
            />
          </button>

          {/* Action 2: Be a 1:1 Prayer Couple */}
          <button
            type="button"
            onClick={() => setPrayerCoupleOpen(true)}
            className={`group flex min-h-[58px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
              myOffer?.loveLetterMode && myOffer.loveLetterMode !== 'none'
                ? 'border-emerald-300 bg-emerald-50/55 hover:border-emerald-400'
                : myOffer?.matchedCandidateFirstNames?.trim()
                  ? 'border-[#CB333B]/45 bg-[#FFF7F7] hover:border-[#CB333B]'
                  : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
            }`}
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A] sm:text-sm whitespace-nowrap">
                <span aria-hidden="true">💌</span>
                <span>
                  {isClergyOrReligious ? 'Be a 1:1 Prayer Companion' : 'Be a 1:1 Prayer Couple'}
                </span>
              </p>
              <p
                className={`mt-0.5 text-[11px] truncate ${
                  myOffer?.loveLetterMode && myOffer.loveLetterMode !== 'none'
                    ? 'font-semibold text-emerald-700'
                    : myOffer?.matchedCandidateFirstNames?.trim()
                      ? 'font-semibold text-[#CB333B]'
                      : 'text-[#53565A]/80'
                }`}
              >
                {myOffer?.matchedCandidateFirstNames?.trim()
                  ? `${prayerCoupleStatusLabel} · ${myOffer.matchedCandidateFirstNames}`
                  : prayerCoupleStatusLabel}
              </p>
            </div>
            <HeartHandshake className="h-4 w-4 shrink-0 text-[#CB333B]" />
          </button>

          {/* Action 3: One-Tap Attend Sunday Salubong */}
          <button
            type="button"
            onClick={() => void handleOneTapSalubongClick()}
            className={`group flex min-h-[58px] cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all ${
              isSalubongGoing
                ? 'border-emerald-400 bg-emerald-50/75 hover:bg-emerald-50'
                : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50 hover:bg-white'
            }`}
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#53565A] sm:text-sm whitespace-nowrap">
                <span aria-hidden="true">🕯️</span>
                <span>Attend Sunday Salubong</span>
              </p>
              <p
                className={`mt-0.5 text-[11px] truncate ${
                  isSalubongGoing ? 'font-semibold text-emerald-700' : 'text-[#53565A]/80'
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
              className="shrink-0 text-[11px] font-semibold text-[#007a82] hover:underline whitespace-nowrap"
            >
              Reminder settings →
            </Link>
          </div>
        )}
      </section>

      {/* Three Frictionless Pop-Up Flows */}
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
