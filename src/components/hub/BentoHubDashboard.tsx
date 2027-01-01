'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  CalendarHeart,
  Camera,
  ClipboardCheck,
  Compass,
  Crown,
  ExternalLink,
  Flame,
  Heart,
  HeartHandshake,
  History,
  Landmark,
  MapPin,
  Pencil,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { DailyDialogueGeneratorCard } from '@/components/portal/DailyDialogueGeneratorCard';
import { MemberEncouragementWidget } from '@/components/portal/MemberEncouragementWidget';
import { SustainWeekendCard } from '@/components/SustainWeekendCard';
import { MemberEventsCalendarModal } from '@/components/calendar/MemberEventsCalendarModal';
import {
  BentoUnitWorkspaceModal,
  type BentoWorkspaceModalKey,
} from '@/components/hub/BentoUnitWorkspaceModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { canAccessConfidentialVault, getAccessTier, ROLE_METADATA } from '@/lib/rbac';
import { formatCoupleName, getTimeOfDayGreeting } from '@/lib/formatters';
import {
  getTestRolePreset,
  resolveActiveVocation,
} from '@/lib/testing-roles';
import {
  buildMemberCalendarEvents,
  resolveMemberPortalContext,
} from '@/lib/member-portal-tier';
import {
  formatPHP,
  formatWeekendDateRange,
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import { resolveWeekendVenueMapsUrl } from '@/lib/venues';
import { resolveWeekendMode, WEEKEND_MODE_META } from '@/lib/weekend-modes';
import { verifyAuditChain } from '@/lib/audit-chain';
import { readLocalAdminReportDraft } from '@/lib/weekend-admin-report-firestore';
import { computePostWeekendLockState } from '@/lib/weekend-admin-report-schema';
import type { WeekendBatch } from '@/types/communio';

export type RoleWorkspaceKind =
  | 'zet'
  | 'pillar_1'
  | 'pillar_2'
  | 'pillar_3'
  | 'pillar_4'
  | 'non_board';

export interface BentoHubDashboardProps {
  /** Force a specific Pillar or ZET Bento layout (used on /weekend, /teams, /community, /structure). */
  forcedWorkspaceKind?: RoleWorkspaceKind;
  /** Hide the portrait below-the-fold hub cards when a Pillar page renders its full operational workspace directly below. */
  hidePortraitBelowFold?: boolean;
}

type CardColorSlot = 'teal' | 'gold' | 'coral' | 'red';

interface MatrixUnitCard {
  id: string;
  slot: CardColorSlot;
  title: string;
  /** Compact 1x1 Phone Portrait title (avoids truncation in 2x2 Bento cells). */
  shortTitle?: string;
  metric: string;
  /** Compact 1x1 Phone Portrait KPI value. */
  shortMetric?: string;
  meta: string;
  /** Compact 1x1 Phone Portrait sub-metric line. */
  shortMeta?: string;
  statusPill: string;
  icon: React.ReactNode;
  modalKey: BentoWorkspaceModalKey;
}

interface OverviewStatBox {
  label: string;
  value: string;
  sub: string;
}

interface QuickActionChip {
  id: string;
  label: string;
  icon: React.ReactNode;
  modalKey?: BentoWorkspaceModalKey;
  href?: string;
}

const SLOT_STYLE_MAP: Record<
  CardColorSlot,
  {
    bg: string;
    text: string;
    subtext: string;
    pillBg: string;
    pillText: string;
    iconBg: string;
    iconText: string;
  }
> = {
  teal: {
    bg: 'bg-white border-2 border-[#00A3AD] hover:bg-[#F2FBFB]',
    text: 'text-[#1A1C1E]',
    subtext: 'text-[#53565A]',
    pillBg: 'bg-[#00A3AD]/12',
    pillText: 'text-[#007a82]',
    iconBg: 'bg-[#00A3AD]/12 text-[#00A3AD]',
    iconText: 'text-[#00A3AD]',
  },
  gold: {
    bg: 'bg-white border-2 border-[#F0B323] hover:bg-[#FFFDF4]',
    text: 'text-[#1A1C1E]',
    subtext: 'text-[#53565A]',
    pillBg: 'bg-[#F0B323]/20',
    pillText: 'text-[#8C6400]',
    iconBg: 'bg-[#F0B323]/18 text-[#9A6E00]',
    iconText: 'text-[#9A6E00]',
  },
  coral: {
    bg: 'bg-white border-2 border-[#E06D5E] hover:bg-[#FFF6F4]',
    text: 'text-[#1A1C1E]',
    subtext: 'text-[#53565A]',
    pillBg: 'bg-[#E06D5E]/15',
    pillText: 'text-[#B84A39]',
    iconBg: 'bg-[#E06D5E]/14 text-[#E06D5E]',
    iconText: 'text-[#E06D5E]',
  },
  red: {
    bg: 'bg-white border-2 border-[#CB333B] hover:bg-[#FFF5F5]',
    text: 'text-[#1A1C1E]',
    subtext: 'text-[#53565A]',
    pillBg: 'bg-[#CB333B]/12',
    pillText: 'text-[#CB333B]',
    iconBg: 'bg-[#CB333B]/12 text-[#CB333B]',
    iconText: 'text-[#CB333B]',
  },
};

/**
 * WWME DOP Web Portal V2 — Unified Master Bento Hub Dashboard
 *
 * Supports all 13 testing roles and live Firestore profiles across all 4 screen modes:
 * - Desktop (`desktop`) & Tablet Landscape (`tablet-landscape`):
 *   Compact Merged Banner + Strict 6x2 Bento Grid (Left 2x2 Colored Matrix or Non-Board Encouragement,
 *   Middle 2x2 Daily 10/10 Dialogue Question, Top-Right 2x1 Role Overview, Bottom-Right 2x1 Sustain 3x2).
 * - Phone Portrait (`phone`) & Tablet Portrait (`tablet-portrait`):
 *   Compact Merged Banner -> Compact 2x2 Rectangular Matrix (or Non-Board Encouragement) ->
 *   Above-the-Fold Daily 10/10 Dialogue Question -> Below-the-Fold Quick Action Strip,
 *   Upcoming Weekend Summary, and Sustain the Next Weekend tiles.
 */
export function BentoHubDashboard({
  forcedWorkspaceKind,
  hidePortraitBelowFold = false,
}: BentoHubDashboardProps = {}) {
  const { firebaseUser } = useFirebaseAuth();

  const activeRole = useCommunioStore((s) => s.activeRole);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const candidates = useCommunioStore((s) => s.candidates);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);
  const weekendPreTeamDiscernments = useCommunioStore((s) => s.weekendPreTeamDiscernments);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const eventPhotos = useCommunioStore((s) => s.eventPhotos);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const pillarInvitations = useCommunioStore((s) => s.pillarInvitations);
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const weekendFeeHandoffSummaries = useCommunioStore((s) => s.weekendFeeHandoffSummaries);
  const salubongRsvps = useCommunioStore((s) => s.salubongRsvps);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);

  const [activeModalKey, setActiveModalKey] = useState<BentoWorkspaceModalKey | null>(null);
  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);

  const activePreset = getTestRolePreset(testRolePresetId);
  const accessTier = getAccessTier(activeRole);
  const roleMeta = ROLE_METADATA[activeRole];
  const canSeeFinance = canAccessConfidentialVault(activeRole);

  const workspaceKind: RoleWorkspaceKind = useMemo(() => {
    if (forcedWorkspaceKind) return forcedWorkspaceKind;
    if (accessTier === 'zet') return 'zet';
    if (activeRole === 'pillar_weekend') return 'pillar_1';
    if (activeRole === 'pillar_teams') return 'pillar_2';
    if (activeRole === 'pillar_community') return 'pillar_3';
    if (
      activeRole === 'pillar_structure' ||
      activeRole === 'pillar_structure_secretariat' ||
      activeRole === 'pillar_structure_finance' ||
      activeRole === 'pillar_structure_governance'
    ) {
      return 'pillar_4';
    }
    return 'non_board';
  }, [forcedWorkspaceKind, accessTier, activeRole]);

  // Resolve active user profile
  const myProfile = useMemo(() => {
    if (claimedProfileId) {
      const found = communityProfiles.find((p) => p.id === claimedProfileId);
      if (found) return found;
    }
    if (firebaseUser?.email) {
      const lower = firebaseUser.email.toLowerCase();
      const byEmail = communityProfiles.find(
        (p) =>
          p.husbandEmail?.toLowerCase() === lower ||
          p.wifeEmail?.toLowerCase() === lower ||
          p.clergyEmail?.toLowerCase() === lower ||
          p.survivingSpouseEmail?.toLowerCase() === lower
      );
      if (byEmail) return byEmail;
    }
    return communityProfiles[0] ?? null;
  }, [claimedProfileId, communityProfiles, firebaseUser]);

  const activeVocation = resolveActiveVocation({
    testRolePresetId,
    activeRole,
    profile: myProfile,
  });
  const isClergy = activeVocation === 'religious';

  // Merged weekends list
  const mergedWeekends = useMemo<WeekendBatch[]>(() => {
    const map = new Map<string, WeekendBatch>();
    for (const s of SEED_WEEKENDS) map.set(s.id, s);
    for (const w of weekends) map.set(w.id, w);
    return Array.from(map.values());
  }, [weekends]);

  const myOriginalWeekend = useMemo<WeekendBatch | null>(() => {
    if (myProfile?.batchNumber) {
      const byBatch = mergedWeekends.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    if (myProfile?.weekendDate) {
      const byDate = mergedWeekends.find((w) => w.startDate === myProfile.weekendDate);
      if (byDate) return byDate;
    }
    return (
      mergedWeekends.find((w) => w.status === 'completed') ??
      mergedWeekends[0] ??
      null
    );
  }, [myProfile, mergedWeekends]);

  const nextWeekend = useMemo(
    () => getNextUpcomingWeekend(mergedWeekends) ?? null,
    [mergedWeekends]
  );

  // Member 3-Tier Context (enforces Automatic Priest Presenting Team Rule)
  const memberContext = useMemo(
    () =>
      resolveMemberPortalContext({
        activeRole,
        testRolePresetId,
        profile: myProfile,
        weekends: mergedWeekends,
        weekendTeams,
        presentingTeamsManifest,
        deeperWeekends,
        deeperWeekendParticipants,
        weekendPreTeamDiscernments,
        rookieWeekendRecords,
        loveCircles,
        originalWeekend: myOriginalWeekend,
      }),
    [
      activeRole,
      testRolePresetId,
      myProfile,
      mergedWeekends,
      weekendTeams,
      presentingTeamsManifest,
      deeperWeekends,
      deeperWeekendParticipants,
      weekendPreTeamDiscernments,
      rookieWeekendRecords,
      loveCircles,
      myOriginalWeekend,
    ]
  );

  const allCalendarEvents = useMemo(
    () => buildMemberCalendarEvents(mergedWeekends, communityEvents, deeperWeekends),
    [mergedWeekends, communityEvents, deeperWeekends]
  );

  // Live Domain Metrics
  const liveMetrics = useMemo(() => {
    const wkId = nextWeekend?.id ?? '';
    const wkCandidates = candidates.filter(
      (c) => c.weekendId === wkId && c.pipelineStage !== 'cancelled'
    );
    const wkLiveInCount = wkCandidates.filter((c) => c.checkedIn).length;
    const wkPrayerOffers = (prayerCoupleOffers ?? []).filter((o) => o.weekendId === wkId);
    const coveredVigilHours = new Set(
      prayerVigilSlots
        .filter((s) => s.weekendId === wkId && s.confirmed)
        .map((s) => s.slotHour)
    ).size;

    const assignedTeamSlots = nextWeekend
      ? [
          nextWeekend.presentingCouple1,
          nextWeekend.presentingCouple2,
          nextWeekend.presentingCouple3,
          nextWeekend.presentingPriest,
        ].filter((v) => Boolean(v && v.trim())).length
      : 0;

    const activePresenters = presentingTeamsManifest.filter(
      (m) => m.status === 'active_presenter'
    ).length;
    const renewalRestCount = presentingTeamsManifest.filter(
      (m) => m.status === 'on_leave'
    ).length;
    const preTeamsCount = presentingTeamsManifest.filter(
      (m) =>
        m.status !== 'active_presenter' &&
        m.status !== 'de_teamed' &&
        m.status !== 'on_leave'
    ).length;
    const workshoppingCount = presentingTeamsManifest.filter(
      (m) =>
        m.status === 'writing_set_1' ||
        m.status === 'writing_set_2' ||
        m.status === 'writing_set_3'
    ).length;
    const priestPresenters = presentingTeamsManifest.filter(
      (m) => m.entityType === 'priest'
    ).length;

    const unresolvedCareAlerts = pastoralCareAlerts.filter((a) => !a.isResolved).length;
    const bridgedGraduates = weekendGraduates.filter(
      (g) => g.bridgeStatus === 'in_love_circle'
    ).length;
    const awaitingWelcomeGraduates = weekendGraduates.filter(
      (g) => g.bridgeStatus !== 'in_love_circle'
    ).length;
    const fourthNightAttended = weekendGraduates.filter((g) => g.reunionAttended).length;

    const pendingClaims = boardAccountClaims.filter((c) => c.status === 'pending').length;
    const activeClaimLinks = (pillarInvitations ?? []).filter(
      (i) => i.status === 'pending'
    ).length;
    const compliantSafeguarding = safeguardingAudits.filter((s) => s.isCompliant).length;
    const auditChainIntact = verifyAuditChain(auditLogs).isIntact;

    const treasuryBalance = ledgerEntries
      .filter((e) => e.status !== 'voided')
      .reduce((acc, e) => acc + (e.entryType === 'income' ? e.amount : -e.amount), 0);

    const sharedFeeSummariesCount = Object.values(weekendFeeHandoffSummaries ?? {}).filter(
      (h) =>
        h &&
        (h.activeRegistrationsCount > 0 ||
          h.reservationFeesCollectedPhp > 0 ||
          h.assistanceFlaggedCount > 0)
    ).length;

    // Weekend Admin Report status + Sheet retry signal for ZET
    const activeDraft = wkId ? readLocalAdminReportDraft(wkId) : null;
    const lockState = computePostWeekendLockState(nextWeekend?.endDate, '17:00');
    let adminReportChip: 'Locked' | 'Draft' | 'Submitted' | 'Awaiting ZET Sign-Off' = 'Draft';
    if (
      activeDraft?.status === 'submitted_by_admin_couple' ||
      activeDraft?.officialReport?.status === 'submitted'
    ) {
      adminReportChip = 'Awaiting ZET Sign-Off';
    } else if (
      activeDraft?.status === 'archived' ||
      activeDraft?.officialReport?.status === 'archived'
    ) {
      adminReportChip = 'Submitted';
    } else if (activeDraft?.officialReport) {
      adminReportChip = 'Draft';
    } else if (lockState.isLocked) {
      adminReportChip = 'Locked';
    }

    let reportsAwaitingZet = 0;
    let sheetSyncNeedsRetry = 0;
    mergedWeekends.forEach((w) => {
      const d = readLocalAdminReportDraft(w.id);
      if (!d) return;
      if (d.status === 'submitted_by_admin_couple' || d.officialReport?.status === 'submitted') {
        reportsAwaitingZet += 1;
      }
      if (d.officialReport?.sheetSyncStatus === 'failed') {
        sheetSyncNeedsRetry += 1;
      }
    });

    const salubongFamilies = new Set<string>([
      ...sundayCommunityRsvps
        .filter((r) => r.weekendId === wkId && r.attendingSalubong)
        .map((r) => r.coupleOrMemberName.toLowerCase()),
      ...(salubongRsvps ?? [])
        .filter((r) => r.weekendId === wkId && r.attending)
        .map((r) => r.displayName.toLowerCase()),
    ]).size;

    const daysUntil = nextWeekend ? getDaysUntilWeekend(nextWeekend.startDate) : 0;

    return {
      wkCandidatesCount: wkCandidates.length,
      wkLiveInCount,
      wkPrayerOffersCount: wkPrayerOffers.length,
      coveredVigilHours,
      assignedTeamSlots,
      activePresenters,
      renewalRestCount,
      preTeamsCount,
      workshoppingCount,
      priestPresenters,
      unresolvedCareAlerts,
      bridgedGraduates,
      awaitingWelcomeGraduates,
      fourthNightAttended,
      pendingClaims,
      activeClaimLinks,
      compliantSafeguarding,
      totalSafeguarding: safeguardingAudits.length,
      auditChainIntact,
      treasuryBalance,
      sharedFeeSummariesCount,
      adminReportChip,
      reportsAwaitingZet,
      sheetSyncNeedsRetry,
      salubongFamilies,
      daysUntil,
      upcomingWeekendsCount: mergedWeekends.filter((w) => w.status !== 'completed').length,
    };
  }, [
    nextWeekend,
    candidates,
    prayerCoupleOffers,
    prayerVigilSlots,
    presentingTeamsManifest,
    pastoralCareAlerts,
    weekendGraduates,
    boardAccountClaims,
    pillarInvitations,
    safeguardingAudits,
    auditLogs,
    ledgerEntries,
    weekendFeeHandoffSummaries,
    sundayCommunityRsvps,
    salubongRsvps,
    mergedWeekends,
  ]);

  // Greeting & Banner Identity (formatted with Global Couple Name ❤️ Rule)
  const greeting = getTimeOfDayGreeting();
  const displayPersonaName = formatCoupleName(
    activePreset?.personaName || myProfile?.displayName || roleMeta.shortLabel
  );
  const originalDateForBanner = myOriginalWeekend?.startDate || myProfile?.weekendDate || '';
  const bannerSubtitle =
    activePreset?.subtitle ||
    (originalDateForBanner
      ? `${roleMeta.label} · ${formatWeekendName(originalDateForBanner)} Original Weekend`
      : `${roleMeta.label} · WWME Diocese of Parañaque`);
  const bannerPhotoSrc =
    myOriginalWeekend?.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg';
  const canCreateWeekendFromHub =
    accessTier === 'zet' ||
    activeRole === 'pillar_weekend' ||
    workspaceKind === 'zet' ||
    workspaceKind === 'pillar_1';

  const tierPillLabel =
    workspaceKind === 'non_board'
      ? memberContext.tier === 'presenting_team'
        ? isClergy
          ? memberContext.presentingTeam.hasWrittenTalks
            ? 'Presenting Priest · Talks Ready'
            : 'Presenting Priest · Start Writing'
          : 'Presenting Team · Tier A'
        : memberContext.tier === 'discerned_pre_team'
          ? 'Discerned Pre-Team · Tier B'
          : 'Encountered Couple · Tier C'
      : activePreset?.shortLabel || roleMeta.shortLabel;

  // =========================================================================
  // ROLE-SPECIFIC 2×2 COLORED MATRIX CARDS (ZET & Pillars 1–4)
  // Teal (#00A3AD) TL | Gold (#F0B323) TR | Coral (#E06D5E) BL | Red (#CB333B) BR
  // =========================================================================
  const matrixCards: MatrixUnitCard[] = useMemo(() => {
    if (workspaceKind === 'zet') {
      const shortReportLabel =
        liveMetrics.adminReportChip === 'Awaiting ZET Sign-Off'
          ? 'Report: Sign-Off'
          : `Report: ${liveMetrics.adminReportChip}`;
      return [
        {
          id: 'zet-p1',
          slot: 'teal',
          title: 'The Encounter',
          shortTitle: 'The Encounter',
          metric: `${liveMetrics.wkCandidatesCount}/15 Couples`,
          shortMetric: `${liveMetrics.wkCandidatesCount}/15`,
          meta: `Team ${liveMetrics.assignedTeamSlots}/4 · Vigil ${liveMetrics.coveredVigilHours}/24h`,
          shortMeta: `Team ${liveMetrics.assignedTeamSlots}/4 · ${shortReportLabel}`,
          statusPill: shortReportLabel,
          icon: <CalendarHeart className="h-4 w-4" />,
          modalKey: 'zet_pillar_1',
        },
        {
          id: 'zet-p2',
          slot: 'gold',
          title: 'Commissioning',
          shortTitle: 'Commissioning',
          metric: `${liveMetrics.activePresenters} Active`,
          shortMetric: `${liveMetrics.activePresenters} Active`,
          meta: `${liveMetrics.preTeamsCount} Pre-Teams · ${liveMetrics.renewalRestCount} Resting`,
          shortMeta: `${liveMetrics.preTeamsCount} Pre-T · ${liveMetrics.renewalRestCount} Rest`,
          statusPill: 'P2 • Commissioning',
          icon: <Flame className="h-4 w-4" />,
          modalKey: 'zet_pillar_2',
        },
        {
          id: 'zet-p3',
          slot: 'coral',
          title: 'Hearts Burning',
          shortTitle: 'Hearts Burning',
          metric: `${liveMetrics.unresolvedCareAlerts} Care · ${liveMetrics.awaitingWelcomeGraduates} New`,
          shortMetric: `${liveMetrics.unresolvedCareAlerts} Care · ${liveMetrics.awaitingWelcomeGraduates} New`,
          meta: `${liveMetrics.awaitingWelcomeGraduates} awaiting 4th-Night / Circle`,
          shortMeta: `${liveMetrics.awaitingWelcomeGraduates} awaiting welcome`,
          statusPill: 'P3 • Hearts Burning',
          icon: <HeartHandshake className="h-4 w-4" />,
          modalKey: 'zet_pillar_3',
        },
        {
          id: 'zet-p4',
          slot: 'red',
          title: 'Faithful Stewardship',
          shortTitle: 'Faithful Stewardship',
          metric: `${liveMetrics.pendingClaims} Waiting`,
          shortMetric: `${liveMetrics.pendingClaims} Waiting`,
          meta: canSeeFinance
            ? `${formatPHP(liveMetrics.treasuryBalance)} · ${liveMetrics.compliantSafeguarding}/${liveMetrics.totalSafeguarding} Safe`
            : `${liveMetrics.compliantSafeguarding}/${liveMetrics.totalSafeguarding} Safe Env`,
          shortMeta: liveMetrics.auditChainIntact ? 'Records: Intact ✓' : 'Records: Needs Check',
          statusPill: liveMetrics.auditChainIntact ? 'Records: Intact ✓' : 'Needs Check',
          icon: <Landmark className="h-4 w-4" />,
          modalKey: 'zet_pillar_4',
        },
      ];
    }

    if (workspaceKind === 'pillar_1') {
      return [
        {
          id: 'p1-1',
          slot: 'teal',
          title: 'Answering the Call',
          metric: `${liveMetrics.wkCandidatesCount}/15`,
          meta: 'Welcome Path & Sign-Ups',
          statusPill: 'Open',
          icon: <Users className="h-4 w-4" />,
          modalKey: 'pillar1_candidates_roster',
        },
        {
          id: 'p1-2',
          slot: 'gold',
          title: 'Guiding the Journey',
          metric: `${liveMetrics.assignedTeamSlots}/4 Slots`,
          meta: 'Presenting Team & Prep',
          statusPill: liveMetrics.assignedTeamSlots >= 4 ? 'Complete' : 'Filling',
          icon: <Flame className="h-4 w-4" />,
          modalKey: 'pillar1_presenting_team',
        },
        {
          id: 'p1-3',
          slot: 'coral',
          title: 'Surrounding in Love',
          metric: `${liveMetrics.wkPrayerOffersCount} Praying`,
          meta: `${liveMetrics.coveredVigilHours}/24h Vigil & Salubong`,
          statusPill: 'Prayer Vigil',
          icon: <Heart className="h-4 w-4" />,
          modalKey: 'pillar1_prayer_couples',
        },
        {
          id: 'p1-4',
          slot: 'red',
          title: 'Sending Forth',
          metric: `${liveMetrics.wkLiveInCount} Live-In`,
          meta: nextWeekend ? formatWeekendName(nextWeekend.startDate) : 'Venues & Staging',
          statusPill: 'Live',
          icon: <CalendarDays className="h-4 w-4" />,
          modalKey: 'pillar1_weekend_staging',
        },
      ];
    }

    if (workspaceKind === 'pillar_2') {
      return [
        {
          id: 'p2-1',
          slot: 'teal',
          title: 'Discerning the Call',
          metric: `${liveMetrics.preTeamsCount} Pre-Teams`,
          meta: 'Inviting Couples & Clergy',
          statusPill: 'Discernment',
          icon: <Sparkles className="h-4 w-4" />,
          modalKey: 'pillar2_awakening_hearts',
        },
        {
          id: 'p2-2',
          slot: 'gold',
          title: 'Sharpening the Craft',
          metric: `${liveMetrics.workshoppingCount} Writing`,
          meta: 'Dry Runs & AO2019 Talks',
          statusPill: 'Workshopping',
          icon: <Compass className="h-4 w-4" />,
          modalKey: 'pillar2_shaping_hearts',
        },
        {
          id: 'p2-3',
          slot: 'coral',
          title: 'Standing Together',
          metric: `${liveMetrics.activePresenters} Teams`,
          meta: 'Teams, Sets & Care',
          statusPill: 'Active',
          icon: <HeartHandshake className="h-4 w-4" />,
          modalKey: 'pillar2_team_heartbeat',
        },
        {
          id: 'p2-4',
          slot: 'red',
          title: 'Walking in Grace',
          metric: `${libraryDocuments.length} Outlines`,
          meta: 'AO 2019 Outlines & Library',
          statusPill: 'AO 2019',
          icon: <BookOpen className="h-4 w-4" />,
          modalKey: 'pillar2_heart_of_the_weekend',
        },
      ];
    }

    if (workspaceKind === 'pillar_3') {
      return [
        {
          id: 'p3-1',
          slot: 'teal',
          title: 'Sharing the Light',
          metric: `${loveCircles.length} Circles`,
          meta: 'Love Circles & Baby DJ',
          statusPill: 'Active',
          icon: <Heart className="h-4 w-4" />,
          modalKey: 'pillar3_sharing_the_light',
        },
        {
          id: 'p3-2',
          slot: 'gold',
          title: 'Kindling the Flame',
          metric: `${weekendGraduates.length} New`,
          meta: '4th-Night & Graduate Welcome',
          statusPill: 'Welcoming',
          icon: <CalendarDays className="h-4 w-4" />,
          modalKey: 'pillar3_kindling_the_flame',
        },
        {
          id: 'p3-3',
          slot: 'coral',
          title: 'Warmth of Community',
          metric: `${liveMetrics.unresolvedCareAlerts} Care`,
          meta: 'Care, Prayers & Gatherings',
          statusPill: liveMetrics.unresolvedCareAlerts > 0 ? 'Needs Care' : 'Peaceful',
          icon: <HeartHandshake className="h-4 w-4" />,
          modalKey: 'pillar3_warmth_of_community',
        },
        {
          id: 'p3-4',
          slot: 'red',
          title: 'Living Memory',
          metric: `${communityProfiles.length} Profiles`,
          meta: `${eventPhotos.length} Photos · Community List`,
          statusPill: 'Archive',
          icon: <Camera className="h-4 w-4" />,
          modalKey: 'pillar3_living_memory',
        },
      ];
    }

    // Pillar 4 — Faithful Stewardship (Parable of the Talents)
    return [
      {
        id: 'p4-1',
        slot: 'teal',
        title: 'Entrusted Resources',
        metric: canSeeFinance ? formatPHP(liveMetrics.treasuryBalance) : 'Finance Only',
        meta: `${ledgerEntries.filter((e) => e.status !== 'voided').length} Ledger Entries`,
        statusPill: 'Reconciled',
        icon: <Wallet className="h-4 w-4" />,
        modalKey: 'pillar4_faithful_stewardship',
      },
      {
        id: 'p4-2',
        slot: 'gold',
        title: 'Safe & Sound',
        metric: `${liveMetrics.compliantSafeguarding}/${liveMetrics.totalSafeguarding}`,
        meta: 'Safe Env & R.A. 10173',
        statusPill: 'Verified',
        icon: <ShieldCheck className="h-4 w-4" />,
        modalKey: 'pillar4_sacred_trust',
      },
      {
        id: 'p4-3',
        slot: 'coral',
        title: 'Living Record',
        metric: `${mergedWeekends.filter((w) => w.status === 'completed').length} Archives`,
        meta: `${auditLogs.length} Changes · Venue Pins`,
        statusPill: liveMetrics.auditChainIntact ? 'Records: Intact ✓' : 'Needs Check',
        icon: <History className="h-4 w-4" />,
        modalKey: 'pillar4_living_record',
      },
      {
        id: 'p4-4',
        slot: 'red',
        title: 'Accountable Leadership',
        metric: `${liveMetrics.pendingClaims} Waiting`,
        meta: 'Requests, Notes & Next Steps',
        statusPill: liveMetrics.pendingClaims > 0 ? 'Needs Review' : 'Up to Date',
        icon: <ClipboardCheck className="h-4 w-4" />,
        modalKey: 'pillar4_quiet_service',
      },
    ];
  }, [
    workspaceKind,
    liveMetrics,
    loveCircles.length,
    canSeeFinance,
    nextWeekend,
    libraryDocuments.length,
    communityEvents.length,
    weekendGraduates.length,
    mergedWeekends,
    auditLogs.length,
    ledgerEntries,
  ]);

  // =========================================================================
  // ROLE-SPECIFIC TOP-RIGHT OVERVIEW CARD (col-span-2 row-span-1)
  // Strictly ZERO financial metrics for Non-Board roles!
  // =========================================================================
  const overviewPanel = useMemo<{
    title: string;
    subtitle: string;
    badge: string;
    modalKey: BentoWorkspaceModalKey;
    venueName?: string;
    venueMapsUrl?: string;
    stats: [OverviewStatBox, OverviewStatBox, OverviewStatBox];
  }>(() => {
    const nextName = nextWeekend ? formatWeekendName(nextWeekend.startDate) : 'Not Scheduled Yet';
    const nextDate = nextWeekend
      ? formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate)
      : 'No upcoming Weekend scheduled yet';
    const isNextVirtual = nextWeekend
      ? WEEKEND_MODE_META[resolveWeekendMode(nextWeekend)].isVirtual
      : false;
    const nextVenueName = nextWeekend?.venueName || '';
    const nextVenueMapsUrl =
      !isNextVirtual && nextWeekend
        ? resolveWeekendVenueMapsUrl(nextWeekend.venueName, nextWeekend.venueMapsUrl)
        : '';

    if (workspaceKind === 'zet') {
      return {
        title: 'upcoming weekend',
        subtitle: nextWeekend
          ? `${nextName} · ${nextDate}`
          : 'No upcoming Weekend scheduled yet — create your next Weekend batch',
        badge: nextWeekend
          ? liveMetrics.daysUntil >= 0
            ? `${liveMetrics.daysUntil}d away`
            : 'Scheduled'
          : 'Unscheduled',
        modalKey: 'zet_upcoming_weekend',
        venueName: nextVenueName || undefined,
        venueMapsUrl: nextVenueMapsUrl || undefined,
        stats: [
          {
            label: 'Candidates',
            value: `${liveMetrics.wkCandidatesCount}/15`,
            sub: 'Confirmed',
          },
          {
            label: 'Presenting Team',
            value: `${liveMetrics.assignedTeamSlots}/4`,
            sub: 'Sets + Priest',
          },
          {
            label: 'Prayer Vigil',
            value: `${liveMetrics.coveredVigilHours}/24h`,
            sub: `${liveMetrics.wkPrayerOffersCount} 1:1 Pairs`,
          },
        ],
      };
    }

    if (workspaceKind === 'pillar_1') {
      return {
        title: 'upcoming weekend staging',
        subtitle: nextWeekend
          ? `${nextName} · ${nextWeekend.venueName || 'Venue TBA'}`
          : 'No upcoming Weekend scheduled yet — click + Create Weekend to begin',
        badge: nextWeekend ? 'Staging' : 'Unscheduled',
        modalKey: 'p1_staging',
        venueName: nextVenueName || undefined,
        venueMapsUrl: nextVenueMapsUrl || undefined,
        stats: [
          {
            label: 'Candidates',
            value: `${liveMetrics.wkCandidatesCount}/15`,
            sub: 'Capacity',
          },
          {
            label: 'Presenting Team',
            value: `${liveMetrics.assignedTeamSlots}/4`,
            sub: 'Assigned',
          },
          {
            label: 'Prayer Couples',
            value: `${liveMetrics.wkPrayerOffersCount}`,
            sub: `${liveMetrics.coveredVigilHours}/24h Vigil`,
          },
        ],
      };
    }

    if (workspaceKind === 'pillar_2') {
      return {
        title: 'active presenting teams',
        subtitle: 'Commissioned Couples, Priests & Pre-Team Journey',
        badge: 'Formation',
        modalKey: 'p2_roster',
        stats: [
          {
            label: 'Active Teams',
            value: `${liveMetrics.activePresenters}`,
            sub: 'Commissioned',
          },
          {
            label: 'Weekend Team',
            value: `${liveMetrics.assignedTeamSlots}/4`,
            sub: nextName,
          },
          {
            label: 'Pre-Teams & Priests',
            value: `${liveMetrics.preTeamsCount + liveMetrics.priestPresenters}`,
            sub: `${liveMetrics.priestPresenters} Priests`,
          },
        ],
      };
    }

    if (workspaceKind === 'pillar_3') {
      return {
        title: 'welcoming home & community life',
        subtitle: 'Newly Encountered, 4th-Night Welcome & Love Circles',
        badge: 'Community',
        modalKey: 'p3_community_pulse',
        stats: [
          {
            label: 'Newly Encountered',
            value: `${weekendGraduates.length}`,
            sub: `${liveMetrics.bridgedGraduates} Welcomed`,
          },
          {
            label: '4th-Night Welcome',
            value: `${liveMetrics.fourthNightAttended}`,
            sub: 'Attended',
          },
          {
            label: 'Parish Welcoming',
            value: `${loveCircles.length}`,
            sub: 'Love Circles',
          },
        ],
      };
    }

    if (workspaceKind === 'pillar_4') {
      return {
        title: 'treasury & requests for review',
        subtitle: 'Reconciled Balance, Waiting Requests & Invitations',
        badge: 'Stewardship',
        modalKey: 'p4_ledger_claims_overview',
        stats: [
          {
            label: 'Reconciled Balance',
            value: canSeeFinance ? formatPHP(liveMetrics.treasuryBalance) : 'Protected',
            sub: 'Diocesan Net',
          },
          {
            label: 'Waiting Requests',
            value: `${liveMetrics.pendingClaims}`,
            sub: 'For Review',
          },
          {
            label: '7-Day Invitations',
            value: `${liveMetrics.activeClaimLinks}`,
            sub: 'Active Links',
          },
        ],
      };
    }

    // Non-Board (Tiers A/B/C): strictly read-only community snapshot, ZERO financial data!
    return {
      title: 'upcoming weekend',
      subtitle: `${nextName} · ${nextWeekend?.venueName || 'Diocese of Parañaque'}`,
      badge: liveMetrics.daysUntil >= 0 ? `${liveMetrics.daysUntil}d away` : 'Upcoming',
      modalKey: 'member_upcoming_weekend',
      venueName: nextVenueName || undefined,
      venueMapsUrl: nextVenueMapsUrl || undefined,
      stats: [
        {
          label: 'Weekend Dates',
          value: nextName,
          sub: nextDate,
        },
        {
          label: '24h Prayer Vigil',
          value: `${liveMetrics.coveredVigilHours}/24h`,
          sub: 'Community Praying',
        },
        {
          label: 'Grand Salubong',
          value: `${liveMetrics.salubongFamilies}`,
          sub: 'Families Going',
        },
      ],
    };
  }, [
    workspaceKind,
    nextWeekend,
    liveMetrics,
    weekendGraduates.length,
    loveCircles.length,
    canSeeFinance,
  ]);

  // =========================================================================
  // PHONE / TABLET PORTRAIT QUICK ACTION STRIP (Below the Fold)
  // =========================================================================
  const quickActionStrip: QuickActionChip[] = useMemo(() => {
    if (workspaceKind === 'zet') {
      return [
        { id: 'qa-z1', label: 'ZET Governance', icon: <Crown className="h-3.5 w-3.5" />, href: '/zet' },
        { id: 'qa-z2', label: 'Cross-Pillar Audit', icon: <History className="h-3.5 w-3.5" />, modalKey: 'p4_audit_retention' },
        { id: 'qa-z3', label: 'Role & Access', icon: <ShieldCheck className="h-3.5 w-3.5" />, href: '/zet-approvals' },
        { id: 'qa-z4', label: 'Venue Directory', icon: <MapPin className="h-3.5 w-3.5" />, href: '/zet#zet-action-strip' },
      ];
    }
    if (workspaceKind === 'pillar_1') {
      return [
        { id: 'qa-p1-1', label: 'Answering Call', icon: <Users className="h-3.5 w-3.5" />, modalKey: 'pillar1_candidates_roster' },
        { id: 'qa-p1-2', label: 'Guiding Journey', icon: <CalendarHeart className="h-3.5 w-3.5" />, modalKey: 'pillar1_presenting_team' },
        { id: 'qa-p1-3', label: 'Surrounding Love', icon: <Heart className="h-3.5 w-3.5" />, modalKey: 'pillar1_prayer_couples' },
        { id: 'qa-p1-4', label: 'Sending Forth', icon: <CalendarDays className="h-3.5 w-3.5" />, modalKey: 'pillar1_weekend_staging' },
      ];
    }
    if (workspaceKind === 'pillar_2') {
      return [
        { id: 'qa-p2-1', label: 'Discerning Call', icon: <Sparkles className="h-3.5 w-3.5" />, modalKey: 'pillar2_awakening_hearts' },
        { id: 'qa-p2-2', label: 'Sharpening Craft', icon: <Compass className="h-3.5 w-3.5" />, modalKey: 'pillar2_shaping_hearts' },
        { id: 'qa-p2-3', label: 'Standing Together', icon: <HeartHandshake className="h-3.5 w-3.5" />, modalKey: 'pillar2_team_heartbeat' },
        { id: 'qa-p2-4', label: 'Walking in Grace', icon: <BookOpen className="h-3.5 w-3.5" />, modalKey: 'pillar2_heart_of_the_weekend' },
      ];
    }
    if (workspaceKind === 'pillar_3') {
      return [
        { id: 'qa-p3-1', label: 'Sharing Light', icon: <Heart className="h-3.5 w-3.5" />, modalKey: 'pillar3_sharing_the_light' },
        { id: 'qa-p3-2', label: 'Kindling Flame', icon: <CalendarDays className="h-3.5 w-3.5" />, modalKey: 'pillar3_kindling_the_flame' },
        { id: 'qa-p3-3', label: 'Pastoral Care', icon: <HeartHandshake className="h-3.5 w-3.5" />, modalKey: 'pillar3_warmth_of_community' },
        { id: 'qa-p3-4', label: 'Living Memory', icon: <Camera className="h-3.5 w-3.5" />, modalKey: 'pillar3_living_memory' },
      ];
    }
    if (workspaceKind === 'pillar_4') {
      return [
        { id: 'qa-p4-1', label: 'Entrusted Resources', icon: <Wallet className="h-3.5 w-3.5" />, modalKey: 'pillar4_faithful_stewardship' },
        { id: 'qa-p4-2', label: 'Safe & Sound', icon: <ShieldCheck className="h-3.5 w-3.5" />, modalKey: 'pillar4_sacred_trust' },
        { id: 'qa-p4-3', label: 'Living Record', icon: <History className="h-3.5 w-3.5" />, modalKey: 'pillar4_living_record' },
        { id: 'qa-p4-4', label: 'Leadership', icon: <ClipboardCheck className="h-3.5 w-3.5" />, modalKey: 'pillar4_quiet_service' },
      ];
    }
    // Non-board quick actions (zero financial data)
    return [
      { id: 'qa-m1', label: '10/10 Sacred Space', icon: <Sparkles className="h-3.5 w-3.5" />, href: '/dialogue' },
      { id: 'qa-m2', label: 'AO2019 Library', icon: <BookOpen className="h-3.5 w-3.5" />, href: '/library' },
      { id: 'qa-m3', label: 'Community List', icon: <Users className="h-3.5 w-3.5" />, href: '/roster' },
      { id: 'qa-m4', label: 'Photo Gallery', icon: <Camera className="h-3.5 w-3.5" />, href: '/photos' },
    ];
  }, [workspaceKind]);

  // Compact "Waiting on ZET" items — automatically hidden when all counts are 0
  const waitingOnZetItems = useMemo<
    Array<{
      id: string;
      label: string;
      count: number;
      modalKey: BentoWorkspaceModalKey;
      tone: string;
    }>
  >(() => {
    if (workspaceKind !== 'zet') return [];
    const items: Array<{
      id: string;
      label: string;
      count: number;
      modalKey: BentoWorkspaceModalKey;
      tone: string;
    }> = [];
    if (liveMetrics.reportsAwaitingZet > 0) {
      items.push({
        id: 'zet-wait-reports',
        label: 'Weekend Admin Reports',
        count: liveMetrics.reportsAwaitingZet,
        modalKey: 'pillar1_weekend_staging',
        tone: 'border-[#CB333B]/35 bg-[#FFF5F5] text-[#CB333B]',
      });
    }
    if (liveMetrics.pendingClaims > 0) {
      items.push({
        id: 'zet-wait-requests',
        label: 'Requests for Review',
        count: liveMetrics.pendingClaims,
        modalKey: 'pillar4_quiet_service',
        tone: 'border-[#F0B323]/55 bg-[#FFFDF4] text-[#8C6400]',
      });
    }
    if (liveMetrics.sheetSyncNeedsRetry > 0) {
      items.push({
        id: 'zet-wait-sheets',
        label: 'Sheet Sync Retries',
        count: liveMetrics.sheetSyncNeedsRetry,
        modalKey: 'pillar1_weekend_staging',
        tone: 'border-[#E06D5E]/45 bg-[#FFF6F4] text-[#B84A39]',
      });
    }
    if (canSeeFinance && liveMetrics.sharedFeeSummariesCount > 0) {
      items.push({
        id: 'zet-wait-fees',
        label: 'Shared Fee Summaries',
        count: liveMetrics.sharedFeeSummariesCount,
        modalKey: 'pillar4_faithful_stewardship',
        tone: 'border-[#00A3AD]/40 bg-[#F2FBFB] text-[#007a82]',
      });
    }
    return items;
  }, [
    workspaceKind,
    canSeeFinance,
    liveMetrics.reportsAwaitingZet,
    liveMetrics.pendingClaims,
    liveMetrics.sheetSyncNeedsRetry,
    liveMetrics.sharedFeeSummariesCount,
  ]);

  return (
    <div className="min-w-0 overflow-x-clip">
      {/* ================================================================= */}
      {/* MODE A: DESKTOP & TABLET LANDSCAPE — STRICT 6×2 BENTO GRID        */}
      {/* ================================================================= */}
      <div className="bento-v2-desktop-only hidden lg:block space-y-4">
        {/* Top Full-Width Compact Merged Banner (~3/4 height, warm dark-amber scrim) */}
        <section
          role={myOriginalWeekend ? 'button' : undefined}
          tabIndex={myOriginalWeekend ? 0 : undefined}
          onClick={() => {
            if (myOriginalWeekend) setDetailWeekendId(myOriginalWeekend.id);
          }}
          onKeyDown={(e) => {
            if (myOriginalWeekend && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setDetailWeekendId(myOriginalWeekend.id);
            }
          }}
          aria-label="Open Original Weekend Memories"
          className={`group relative flex min-h-[112px] w-full min-w-0 ${
            myOriginalWeekend ? 'cursor-pointer hover:border-[#CB333B]/60' : ''
          } items-center justify-between gap-4 overflow-hidden rounded-2xl border border-gray-200/80 bg-[#1A1C1E] px-5 py-4 text-left text-white shadow-sm transition-all`}
        >
          <img
            src={bannerPhotoSrc}
            alt="WWME Diocese of Parañaque Community"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1A1C1E]/90 via-[#5A2D0C]/72 to-[#1A1C1E]/80"
          />

          {/* Left Greeting + Subtitle + Pills */}
          <div className="relative z-10 min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#F0B323] px-2.5 py-1 text-xs font-semibold text-[#1A1C1E]">
                {tierPillLabel}
              </span>
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/12 px-2.5 py-1 text-xs font-medium text-white/95">
                Diocese of Parañaque
              </span>
              {activePreset?.originalWeekendLabel && (
                <span className="hidden xl:inline-flex items-center rounded-full border border-white/20 bg-black/25 px-2.5 py-1 text-xs text-white/90">
                  {activePreset.originalWeekendLabel}
                </span>
              )}
            </div>

            <h1
              className="font-heading text-xl font-medium tracking-tight text-white break-words xl:text-2xl"
              style={{ textTransform: 'none' }}
            >
              {greeting}, {displayPersonaName}!
            </h1>

            <p className="truncate text-sm font-normal text-white/85">
              {bannerSubtitle}
            </p>
          </div>

          {/* Right Live Summary Stats + Create Weekend / Edit Profile */}
          <div
            className="relative z-10 flex shrink-0 items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="hidden xl:flex items-center gap-2.5">
              <div className="rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-right backdrop-blur-xs">
                <p className="text-xs font-medium text-white/80">Next Weekend</p>
                <p className="text-sm font-semibold text-[#F0B323] tabular-nums">
                  {!nextWeekend
                    ? 'No upcoming Weekend yet'
                    : liveMetrics.daysUntil === 0
                      ? 'This Weekend'
                      : liveMetrics.daysUntil > 0
                        ? `${liveMetrics.daysUntil}d away`
                        : formatWeekendName(nextWeekend.startDate)}
                </p>
              </div>
              <div className="rounded-xl border border-white/20 bg-black/30 px-3 py-2 text-right backdrop-blur-xs">
                <p className="text-xs font-medium text-white/80">24h Prayer Vigil</p>
                <p className="text-sm font-semibold text-white tabular-nums">
                  {liveMetrics.coveredVigilHours}/24 hrs
                </p>
              </div>
            </div>

            {!nextWeekend && canCreateWeekendFromHub && (
              <Link
                href="/weekend/new"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#b02a31]"
              >
                <Plus className="h-4 w-4" />
                <span>Create Weekend</span>
              </Link>
            )}

            <Link
              href="/my-profile"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/95 px-3.5 text-sm font-semibold text-[#1A1C1E] transition-colors hover:bg-white hover:text-[#CB333B]"
            >
              <Pencil className="h-4 w-4 text-[#CB333B]" />
              <span>Edit Profile</span>
            </Link>
          </div>
        </section>

        {/* Compact "Waiting on ZET" Strip (hidden automatically when all counts are 0) */}
        {workspaceKind === 'zet' && waitingOnZetItems.length > 0 && (
          <section
            aria-label="Waiting on ZET"
            className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#F0B323]/45 bg-[#FFFDF4] px-3.5 py-2 shadow-2xs"
          >
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#8C6400]">
              <Crown className="h-3.5 w-3.5 text-[#CB333B]" />
              Waiting on ZET:
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {waitingOnZetItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModalKey(item.modalKey)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all hover:shadow-xs active:scale-[0.98] ${item.tone}`}
                >
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/85 px-1.5 text-[11px] font-bold tabular-nums">
                    {item.count}
                  </span>
                  <span className="break-words text-left">{item.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-75" />
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Strict 6×2 Bento Grid (fits cleanly above the fold on 1440×900 & 1024×768) */}
        <section
          aria-label="Master V2 Bento Workspace"
          className="bento-v2-grid grid grid-cols-6 grid-rows-2 gap-4 lg:h-[calc(100svh-15.5rem)] lg:min-h-[460px] lg:max-h-[600px]"
        >
          {/* LEFT (col-span-2 row-span-2): 2×2 Colored Matrix OR Non-Board Journey Panel */}
          <div className="col-span-2 row-span-2 min-w-0 min-h-0">
            {workspaceKind === 'non_board' ? (
              <div className="h-full min-h-0 overflow-y-auto rounded-2xl border border-gray-200/90 bg-white p-4 shadow-2xs">
                <MemberEncouragementWidget
                  context={memberContext}
                  profile={myProfile}
                  bentoPanelMode
                />
              </div>
            ) : (
              <div className="grid h-full min-h-0 min-w-0 grid-cols-2 grid-rows-2 gap-4 keep-cols">
                {matrixCards.map((card) => {
                  const palette = SLOT_STYLE_MAP[card.slot];
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setActiveModalKey(card.modalKey)}
                      className={`group relative flex h-full min-h-0 min-w-0 cursor-pointer flex-col justify-between overflow-hidden rounded-2xl p-4 text-left shadow-xs transition-all duration-150 hover:shadow-md active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1C1E] ${palette.bg} ${palette.text}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${palette.iconBg}`}
                        >
                          {card.icon}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${palette.iconText}`}
                        />
                      </div>

                      <div className="min-w-0 space-y-1">
                        <p className="line-clamp-2 font-heading text-sm font-medium leading-snug opacity-95">
                          {card.title}
                        </p>
                        <p className="truncate text-xl font-semibold leading-tight tabular-nums">
                          {card.metric}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-1.5 pt-1">
                        <span className={`truncate text-xs ${palette.subtext}`}>
                          {card.meta}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${palette.pillBg} ${palette.pillText}`}
                        >
                          {card.statusPill}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* MIDDLE (col-span-2 row-span-2): Daily 10/10 Dialogue Question */}
          <div className="col-span-2 row-span-2 min-w-0 min-h-0">
            <DailyDialogueGeneratorCard
              myProfile={myProfile}
              compactOnPhone={false}
              bentoDesktopMode
            />
          </div>

          {/* TOP-RIGHT (col-span-2 row-span-1): Role Overview / Workspace Card */}
          <div className="col-span-2 row-span-1 min-w-0 min-h-0">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setActiveModalKey(overviewPanel.modalKey)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveModalKey(overviewPanel.modalKey);
                }
              }}
              className="group flex h-full w-full min-h-0 min-w-0 cursor-pointer flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border border-gray-200/90 bg-white p-3.5 text-left shadow-2xs transition-all hover:border-[#CB333B]/55 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]/50"
            >
              <div className="flex shrink-0 items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate font-heading text-base font-medium lowercase text-[#1A1C1E]">
                      {overviewPanel.title}
                    </h2>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#CB333B] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-normal text-[#53565A]">
                    <span className="truncate">{overviewPanel.subtitle}</span>
                    {overviewPanel.venueMapsUrl && (
                      <a
                        href={overviewPanel.venueMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex shrink-0 items-center gap-1 font-medium text-[#007a82] hover:text-[#CB333B] hover:underline"
                      >
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>View on Google Maps</span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#CB333B]/25 bg-[#FFF5F5] px-2.5 py-1 text-xs font-semibold text-[#CB333B]">
                  {overviewPanel.badge}
                </span>
              </div>

              <div className="grid flex-1 min-h-0 grid-cols-3 gap-2.5 keep-cols">
                {overviewPanel.stats.map((st) => (
                  <div
                    key={st.label}
                    className="flex min-w-0 flex-col justify-between rounded-xl border border-gray-200/80 bg-[#FAF9F6] p-2.5"
                  >
                    <p className="truncate text-xs font-medium text-[#53565A]">
                      {st.label}
                    </p>
                    <div className="min-w-0">
                      <p className="truncate text-lg font-semibold leading-tight text-[#1A1C1E] tabular-nums">
                        {st.value}
                      </p>
                      <p className="truncate text-xs font-normal text-[#53565A]">
                        {st.sub}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BOTTOM-RIGHT (col-span-2 row-span-1): Sustain the Next Weekend (3×2 Mini-Widgets) */}
          <div className="col-span-2 row-span-1 min-w-0 min-h-0">
            <SustainWeekendCard profile={myProfile} bentoCompactGrid />
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* MODE C: TABLET PORTRAIT (768px–1023px) — EXACT 4×3 BENTO GRID     */}
      {/* Left 2 cols = 2×2 Pillar Cards (rows 1-2) + DQ Widget (rows 3-4)  */}
      {/* Right 1 col = Sustain the Weekend full-height rail (rows 1-4)     */}
      {/* ================================================================= */}
      <div className="bento-v2-tablet-portrait-only hidden md:block lg:hidden space-y-4">
        {/* Full-Width Top Header Banner (col-span-full) */}
        <section
          role={myOriginalWeekend ? 'button' : undefined}
          tabIndex={myOriginalWeekend ? 0 : undefined}
          onClick={() => {
            if (myOriginalWeekend) setDetailWeekendId(myOriginalWeekend.id);
          }}
          onKeyDown={(e) => {
            if (myOriginalWeekend && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              setDetailWeekendId(myOriginalWeekend.id);
            }
          }}
          aria-label="Open Original Weekend Memories"
          className={`group relative flex min-h-[112px] w-full min-w-0 ${
            myOriginalWeekend ? 'cursor-pointer hover:border-[#CB333B]/60' : ''
          } items-center justify-between gap-4 overflow-hidden rounded-[20px] border border-gray-200/80 bg-[#1A1C1E] px-5 py-4 text-left text-white shadow-sm transition-all`}
        >
          <img
            src={bannerPhotoSrc}
            alt="WWME Diocese of Parañaque Community"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1A1C1E]/90 via-[#5A2D0C]/72 to-[#1A1C1E]/80"
          />

          <div className="relative z-10 min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full bg-[#F0B323] px-2.5 py-1 text-xs font-semibold text-[#1A1C1E]">
                {tierPillLabel}
              </span>
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/12 px-2.5 py-1 text-xs font-medium text-white/95">
                Diocese of Parañaque
              </span>
            </div>

            <h1
              className="font-heading text-xl font-medium tracking-tight text-white break-words"
              style={{ textTransform: 'none' }}
            >
              {greeting}, {displayPersonaName}!
            </h1>

            <p className="text-sm font-normal text-white/85 break-words">
              {bannerSubtitle}
            </p>
          </div>

          <div
            className="relative z-10 flex shrink-0 flex-wrap items-center justify-end gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            {canCreateWeekendFromHub && (
              <Link
                href="/weekend/new"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#b02a31] whitespace-nowrap"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Create Weekend</span>
              </Link>
            )}
            <Link
              href="/my-profile"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/30 bg-white/95 px-3.5 text-sm font-semibold text-[#1A1C1E] transition-colors hover:bg-white hover:text-[#CB333B] whitespace-nowrap"
            >
              <Pencil className="h-4 w-4 shrink-0 text-[#CB333B]" />
              <span>Edit Profile</span>
            </Link>
          </div>
        </section>

        {/* Optional "Waiting on ZET" Strip */}
        {workspaceKind === 'zet' && waitingOnZetItems.length > 0 && (
          <section
            aria-label="Waiting on ZET"
            className="flex flex-wrap items-center gap-2 rounded-[20px] border border-[#F0B323]/45 bg-[#FFFDF4] px-3.5 py-2 shadow-2xs"
          >
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#8C6400]">
              <Crown className="h-3.5 w-3.5 text-[#CB333B]" />
              Waiting on ZET:
            </span>
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
              {waitingOnZetItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModalKey(item.modalKey)}
                  className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all hover:shadow-xs ${item.tone}`}
                >
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/85 px-1.5 text-[11px] font-bold tabular-nums">
                    {item.count}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Pillar Switcher Bar */}
        {workspaceKind !== 'non_board' && (
          <nav
            aria-label="Pillar Workspaces"
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            {(
              [
                {
                  key: 'zet' as const,
                  label: 'Hub',
                  href: '/member-portal',
                  activeClass: 'border-[#CB333B] bg-[#CB333B] text-white',
                },
                ...(accessTier === 'zet'
                  ? [
                      {
                        key: 'zet_console' as const,
                        label: 'ZET',
                        href: '/zet',
                        activeClass: 'border-[#1A1C1E] bg-[#1A1C1E] text-[#F0B323]',
                      },
                    ]
                  : []),
                {
                  key: 'pillar_1' as const,
                  label: 'P1 • Encounter',
                  href: '/weekend',
                  activeClass: 'border-[#00A3AD] bg-[#00A3AD] text-white',
                },
                {
                  key: 'pillar_2' as const,
                  label: 'P2 • Commissioning',
                  href: '/teams',
                  activeClass: 'border-[#F0B323] bg-[#F0B323] text-[#1A1C1E]',
                },
                {
                  key: 'pillar_3' as const,
                  label: 'P3 • Hearts Burning',
                  href: '/community',
                  activeClass: 'border-[#E06D5E] bg-[#E06D5E] text-white',
                },
                {
                  key: 'pillar_4' as const,
                  label: 'P4 • Stewardship',
                  href: '/structure',
                  activeClass: 'border-[#CB333B] bg-[#CB333B] text-white',
                },
              ]
            ).map((tab) => {
              const isActive = workspaceKind === tab.key;
              return (
                <Link
                  key={tab.key}
                  href={tab.href}
                  className={`inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full border px-3.5 text-xs font-semibold leading-none whitespace-nowrap transition-colors ${
                    isActive
                      ? `${tab.activeClass} shadow-2xs`
                      : 'border-gray-200/90 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#1A1C1E]'
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Exact 3 Columns × 4 Rows of Equal Square Units (1 unit width = 1 unit height) */}
        <section
          aria-label="Tablet Portrait 3x4 Equal-Square Bento Workspace"
          className="tablet-bento-4x3 grid grid-cols-3 gap-4 items-stretch"
        >
          {/* LEFT AREA (Columns 1 & 2 — 2 units wide × 4 units tall) */}
          <div
            className={
              hidePortraitBelowFold
                ? 'tablet-bento-left-stack col-span-3 flex flex-col gap-4 min-w-0'
                : 'tablet-bento-left-stack col-span-2 flex flex-col gap-4 min-w-0'
            }
          >
            {/* ROWS 1 & 2 (Top-Left 2×2): 4 Pillar Cards as 1×1 Equal Squares */}
            <div className="min-w-0">
              {workspaceKind === 'non_board' ? (
                <div className="relative aspect-square w-full overflow-hidden rounded-[20px] border border-gray-200/90 bg-white shadow-xs">
                  <div className="absolute inset-0 overflow-y-auto p-4">
                    <MemberEncouragementWidget
                      context={memberContext}
                      profile={myProfile}
                      bentoPanelMode
                    />
                  </div>
                </div>
              ) : (
                <div
                  className={
                    hidePortraitBelowFold
                      ? 'grid w-full min-w-0 grid-cols-4 gap-3 keep-cols'
                      : 'grid w-full min-w-0 grid-cols-2 gap-4 keep-cols'
                  }
                >
                  {matrixCards.map((card) => {
                    const palette = SLOT_STYLE_MAP[card.slot];
                    return (
                      <button
                        key={card.id}
                        type="button"
                        onClick={() => setActiveModalKey(card.modalKey)}
                        className={`group relative flex aspect-square w-full min-w-0 cursor-pointer flex-col justify-between gap-2 rounded-[20px] p-3.5 min-[860px]:p-4 text-left shadow-xs transition-all duration-150 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1C1E] ${palette.bg} ${palette.text}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span
                            className={`inline-flex h-8 w-8 min-[860px]:h-9 min-[860px]:w-9 shrink-0 items-center justify-center rounded-xl ${palette.iconBg}`}
                          >
                            {card.icon}
                          </span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className={`h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${palette.iconText}`}
                          />
                        </div>

                        <div className="min-w-0 space-y-0.5 min-[860px]:space-y-1">
                          <p className="font-heading text-sm min-[860px]:text-base font-semibold leading-snug text-[#1A1C1E] break-words">
                            {card.title}
                          </p>
                          <p className="text-xl min-[860px]:text-2xl font-bold leading-tight text-[#1A1C1E] tabular-nums break-words">
                            {card.metric}
                          </p>
                        </div>

                        <div className="flex flex-col items-start gap-1 pt-0.5 min-[860px]:flex-row min-[860px]:flex-wrap min-[860px]:items-center min-[860px]:justify-between">
                          <span className={`text-[11px] min-[860px]:text-xs leading-tight break-words ${palette.subtext}`}>
                            {card.meta}
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 min-[860px]:px-2.5 text-[11px] min-[860px]:text-xs font-semibold leading-tight whitespace-nowrap ${palette.pillBg} ${palette.pillText}`}
                          >
                            {card.statusPill}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ROWS 3 & 4 (Bottom-Left 2×2): Daily 10/10 Dialogue (DQ) as Exact 2×2 Square */}
            <div className={hidePortraitBelowFold ? 'w-full min-w-0' : 'tablet-bento-dq-square relative aspect-square w-full min-w-0'}>
              <div className={hidePortraitBelowFold ? 'w-full' : 'absolute inset-0'}>
                <DailyDialogueGeneratorCard
                  myProfile={myProfile}
                  compactOnPhone={false}
                  bentoTabletPortraitMode
                />
              </div>
            </div>
          </div>

          {/* RIGHT AREA (Column 3 — Full 1×4 Equal-Square Column): Sustain the Weekend */}
          {!hidePortraitBelowFold && (
            <div className="tablet-bento-sustain-rail relative col-span-1 min-w-0 h-full">
              <div className="absolute inset-0">
                <SustainWeekendCard profile={myProfile} tabletPortraitRail />
              </div>
            </div>
          )}
        </section>
      </div>

      {/* ================================================================= */}
      {/* MODE B: PHONE PORTRAIT (< 768px — MATHEMATICAL 5×2 BENTO)         */}
      {/* ================================================================= */}
      <div className="bento-v2-phone-only block md:hidden">
        <div className="mx-auto w-full max-w-3xl">
          {/* Compact "Waiting on ZET" Strip on Phone & Tablet Portrait (hidden when all counts are 0) */}
          {workspaceKind === 'zet' && waitingOnZetItems.length > 0 && (
            <section
              aria-label="Waiting on ZET"
              className="mb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-[#F0B323]/45 bg-[#FFFDF4] px-2.5 py-1.5 shadow-2xs"
            >
              <span className="inline-flex shrink-0 items-center gap-1 text-[0.72rem] font-semibold text-[#8C6400] whitespace-nowrap">
                <Crown className="h-3.5 w-3.5 text-[#CB333B]" />
                Waiting:
              </span>
              {waitingOnZetItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveModalKey(item.modalKey)}
                  className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-semibold whitespace-nowrap active:scale-[0.98] ${item.tone}`}
                >
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white/85 px-1.5 text-[11px] font-bold tabular-nums">
                    {item.count}
                  </span>
                  <span>{item.label}</span>
                </button>
              ))}
            </section>
          )}

          {/* PRIMARY 5-UNIT × 2-UNIT PHONE PORTRAIT BENTO STAGE:
              Row 1 (3fr = 0.75u, col-span-2): Our Weekend / Greeting Hero Banner
              Row 2 (1fr = 0.25u, col-span-2): Pillar Switcher Pill Bar (0.75 + 0.25 = 1.0u)
              Rows 3–4 (4fr + 4fr = 2.0u, 2×2): Four 1×1 Pillar Bento Widgets
              Row 5 (8fr = 2.0u, col-span-2): Daily 10/10 Dialogue Question Widget */}
          <div
            data-phone-bento-fold="true"
            className={`phone-bento-stage grid min-w-0 grid-cols-2 gap-2 sm:gap-3.5 keep-cols content-start ${
              workspaceKind === 'non_board' ? 'phone-bento-stage--member' : ''
            } ${hidePortraitBelowFold ? 'mb-6 sm:mb-4' : ''}`}
          >
            {/* ROW 1 — Our Weekend / Hero Banner (2 units wide × 0.75 unit tall — col-span-2, 3fr) */}
            <section
              role={myOriginalWeekend ? 'button' : undefined}
              tabIndex={myOriginalWeekend ? 0 : undefined}
              onClick={() => {
                if (myOriginalWeekend) setDetailWeekendId(myOriginalWeekend.id);
              }}
              onKeyDown={(e) => {
                if (myOriginalWeekend && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  setDetailWeekendId(myOriginalWeekend.id);
                }
              }}
              aria-label="Open Original Weekend Memories"
              className={`relative col-span-2 flex h-full min-h-0 w-full min-w-0 ${
                myOriginalWeekend ? 'cursor-pointer' : ''
              } items-center justify-between gap-2 overflow-hidden rounded-2xl border border-gray-200/80 bg-[#1A1C1E] px-3.5 py-2 sm:p-4 text-left text-white shadow-sm`}
            >
              <img
                src={bannerPhotoSrc}
                alt="WWME Diocese of Parañaque Community"
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#1A1C1E]/92 via-[#5A2D0C]/76 to-[#1A1C1E]/82"
              />

              <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center gap-0.5 sm:gap-1 overflow-hidden">
                <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
                  <span className="inline-flex shrink-0 max-w-[56%] items-center rounded-full bg-[#F0B323] px-2 py-0.5 text-[0.6875rem] sm:text-xs font-semibold leading-none text-[#1A1C1E]">
                    <span className="truncate">{tierPillLabel}</span>
                  </span>
                  <span className="inline-flex min-w-0 items-center rounded-full border border-white/25 bg-white/15 px-2 py-0.5 text-[0.6875rem] sm:text-xs font-medium leading-none text-white/95">
                    <span className="truncate">Diocese of Parañaque</span>
                  </span>
                </div>
                <h1
                  className="font-heading text-[0.9375rem] sm:text-xl font-medium leading-tight text-white line-clamp-2 sm:line-clamp-none break-words"
                  style={{ textTransform: 'none' }}
                >
                  {greeting}, {displayPersonaName}!
                </h1>
                <p className="text-[0.72rem] sm:text-sm font-normal leading-tight text-white/90 truncate">
                  {bannerSubtitle}
                </p>
              </div>

              <Link
                href="/my-profile"
                onClick={(e) => e.stopPropagation()}
                aria-label="Edit Profile"
                className="relative z-10 inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/95 text-[#CB333B] shadow-xs"
              >
                <Pencil className="h-4 w-4" />
              </Link>
            </section>

            {/* ROW 2 — Pillar Switcher Pill Bar (2 units wide × minmax(44px, 1.2fr) tall — col-span-2) */}
            {workspaceKind !== 'non_board' && (
              <nav
                aria-label="Pillar Workspaces"
                className="col-span-2 flex h-full min-h-[44px] min-w-0 items-center gap-1.5 sm:gap-2 overflow-x-auto overflow-y-hidden no-scrollbar whitespace-nowrap"
              >
                {(
                  [
                    {
                      key: 'zet' as const,
                      label: 'Hub',
                      href: '/member-portal',
                      activeClass: 'border-[#CB333B] bg-[#CB333B] text-white',
                    },
                    ...(accessTier === 'zet'
                      ? [
                          {
                            key: 'zet_console' as const,
                            label: 'ZET',
                            href: '/zet',
                            activeClass: 'border-[#1A1C1E] bg-[#1A1C1E] text-[#F0B323]',
                          },
                        ]
                      : []),
                    {
                      key: 'pillar_1' as const,
                      label: 'P1 • Encounter',
                      href: '/weekend',
                      activeClass: 'border-[#00A3AD] bg-[#00A3AD] text-white',
                    },
                    {
                      key: 'pillar_2' as const,
                      label: 'P2 • Commissioning',
                      href: '/teams',
                      activeClass: 'border-[#F0B323] bg-[#F0B323] text-[#1A1C1E]',
                    },
                    {
                      key: 'pillar_3' as const,
                      label: 'P3 • Hearts Burning',
                      href: '/community',
                      activeClass: 'border-[#E06D5E] bg-[#E06D5E] text-white',
                    },
                    {
                      key: 'pillar_4' as const,
                      label: 'P4 • Stewardship',
                      href: '/structure',
                      activeClass: 'border-[#CB333B] bg-[#CB333B] text-white',
                    },
                  ]
                ).map((tab) => {
                  const isActive = workspaceKind === tab.key;
                  return (
                    <Link
                      key={tab.key}
                      href={tab.href}
                      className={`inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-full border px-3 text-xs sm:text-sm font-semibold leading-none whitespace-nowrap transition-colors ${
                        isActive
                          ? `${tab.activeClass} shadow-2xs`
                          : 'border-gray-200/90 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#1A1C1E]'
                      }`}
                    >
                      {tab.label}
                    </Link>
                  );
                })}
              </nav>
            )}

            {/* ROWS 3 & 4 — Four 1×1 Pillar Bento Widgets (2×2 = 2 units tall — two 4fr tracks) */}
            {workspaceKind === 'non_board' ? (
              <div className="col-span-2 h-full min-h-0 min-w-0 overflow-hidden">
                <div className="h-full min-h-0 overflow-y-auto rounded-2xl">
                  <MemberEncouragementWidget context={memberContext} profile={myProfile} />
                </div>
              </div>
            ) : (
              matrixCards.map((card) => {
                const palette = SLOT_STYLE_MAP[card.slot];
                const phoneTitle = card.shortTitle ?? card.title;
                const phoneMetric = card.shortMetric ?? card.metric;
                const phoneMeta = card.shortMeta ?? card.meta;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setActiveModalKey(card.modalKey)}
                    className={`group relative col-span-1 flex h-full min-h-0 sm:min-h-[144px] w-full min-w-0 cursor-pointer flex-col justify-between gap-1 overflow-hidden rounded-2xl p-2.5 sm:p-4 text-left shadow-xs transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1C1E] ${palette.bg} ${palette.text}`}
                  >
                    {/* Top Row: Compact Icon + Status Arrow (keeps title full-width so 2-word names never clip at A/A+/A++) */}
                    <div className="flex min-w-0 items-center justify-between gap-1">
                      <span
                        className={`inline-flex h-5 w-5 [&_svg]:h-3 [&_svg]:w-3 sm:h-7 sm:w-7 sm:[&_svg]:h-4 sm:[&_svg]:w-4 shrink-0 items-center justify-center rounded-md sm:rounded-lg ${palette.iconBg}`}
                      >
                        {card.icon}
                      </span>
                      <ArrowUpRight className={`h-3 w-3 sm:h-4 sm:w-4 shrink-0 ${palette.iconText}`} />
                    </div>

                    {/* Title + Bold KPI Value */}
                    <div className="min-w-0 space-y-0.5">
                      <p className="line-clamp-2 break-words font-heading text-[0.72rem] min-[370px]:text-xs sm:text-sm font-semibold leading-tight text-[#1A1C1E]">
                        {phoneTitle}
                      </p>
                      <p className="truncate text-base min-[370px]:text-lg sm:text-2xl font-semibold leading-tight text-[#1A1C1E] tabular-nums">
                        {phoneMetric}
                      </p>
                    </div>

                    {/* Bottom: Compact 1-Line Sub-Metric */}
                    <div className="min-w-0">
                      <p className={`truncate text-[0.6875rem] sm:text-xs leading-tight ${palette.subtext}`}>
                        {phoneMeta}
                      </p>
                    </div>
                  </button>
                );
              })
            )}

            {/* ROW 5 — Daily 10/10 Dialogue Question Widget (2 units wide × 2 units tall — col-span-2, 8fr) */}
            <div className="col-span-2 h-full min-h-0 min-w-0 overflow-hidden">
              <DailyDialogueGeneratorCard
                myProfile={myProfile}
                compactOnPhone
                fillPhoneBentoCell
              />
            </div>
          </div>

          {/* SECONDARY WIDGETS (Naturally Revealed Below DQ on Taller Phones, Smooth Scroll) */}
          {!hidePortraitBelowFold && (
            <div className="mt-3 sm:mt-5 space-y-4">
              {/* 4. Quick Actions */}
              <section aria-label="Quick Actions" className="space-y-2">
                <p className="px-0.5 text-sm font-medium lowercase text-[#53565A]">
                  quick actions
                </p>
                <div className="grid min-w-0 grid-cols-2 gap-2.5 keep-cols">
                  {quickActionStrip.map((action) =>
                    action.href ? (
                      <Link
                        key={action.id}
                        href={action.href}
                        className="inline-flex min-h-[48px] w-full min-w-0 items-center justify-between gap-2 rounded-xl border border-gray-200/90 bg-white px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#1A1C1E] shadow-2xs transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="shrink-0 text-[#CB333B]">{action.icon}</span>
                          <span className="break-words leading-snug">{action.label}</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#53565A]/70" />
                      </Link>
                    ) : (
                      <button
                        key={action.id}
                        type="button"
                        onClick={() => action.modalKey && setActiveModalKey(action.modalKey)}
                        className="inline-flex min-h-[48px] w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl border border-gray-200/90 bg-white px-3 py-2.5 text-left text-xs sm:text-sm font-semibold text-[#1A1C1E] shadow-2xs transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="shrink-0 text-[#CB333B]">{action.icon}</span>
                          <span className="break-words leading-snug">{action.label}</span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#53565A]/70" />
                      </button>
                    )
                  )}
                </div>
              </section>

              {/* 5. Role Overview / Upcoming Weekend Summary Card */}
              <div
                role="button"
                tabIndex={0}
                onClick={() => setActiveModalKey(overviewPanel.modalKey)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveModalKey(overviewPanel.modalKey);
                  }
                }}
                className="flex w-full min-w-0 cursor-pointer flex-col gap-3 rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 text-left shadow-2xs transition-all hover:border-[#CB333B]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]/50"
              >
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5">
                      <h2 className="font-heading text-base sm:text-lg font-medium lowercase text-[#1A1C1E] break-words">
                        {overviewPanel.title}
                      </h2>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#CB333B]" />
                    </div>
                    <p className="text-sm font-normal text-[#53565A] break-words">
                      {overviewPanel.subtitle}
                    </p>
                    {overviewPanel.venueMapsUrl && (
                      <a
                        href={overviewPanel.venueMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#007a82] hover:text-[#CB333B] hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                        <span>
                          {overviewPanel.venueName &&
                          !overviewPanel.subtitle.includes(overviewPanel.venueName)
                            ? `${overviewPanel.venueName} · View on Google Maps`
                            : 'View on Google Maps'}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full border border-[#CB333B]/25 bg-[#FFF5F5] px-2.5 py-1 text-xs font-semibold text-[#CB333B]">
                    {overviewPanel.badge}
                  </span>
                </div>

                <div className="grid min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {overviewPanel.stats.map((st) => (
                    <div
                      key={st.label}
                      className="min-w-0 rounded-xl border border-gray-200/80 bg-[#FAF9F6] p-3"
                    >
                      <p className="text-xs font-medium text-[#53565A] break-words">{st.label}</p>
                      <p className="mt-1 text-2xl font-semibold text-[#1A1C1E] tabular-nums break-words">
                        {st.value}
                      </p>
                      <p className="mt-0.5 text-sm font-normal text-[#53565A] break-words">
                        {st.sub}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Sustain the Next Weekend Tiles */}
              <SustainWeekendCard profile={myProfile} />
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* SHARED FUNCTIONAL MODALS (AUTO-STACKED VIA MODALSTACKER)          */}
      {/* ================================================================= */}
      <BentoUnitWorkspaceModal
        modalKey={activeModalKey}
        onClose={() => setActiveModalKey(null)}
        onSwitchModal={(nextKey) => setActiveModalKey(nextKey)}
        nextWeekend={nextWeekend}
        onOpenCalendarModal={() => setCalendarModalOpen(true)}
        onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
      />

      <MemberEventsCalendarModal
        open={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        events={allCalendarEvents}
      />

      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={workspaceKind === 'zet' || workspaceKind === 'pillar_1'}
        onClose={() => setDetailWeekendId(null)}
      />
    </div>
  );
}
