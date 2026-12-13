'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarHeart,
  Camera,
  ClipboardCheck,
  Crown,
  EyeOff,
  FileText,
  Flame,
  Heart,
  HeartHandshake,
  History,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
} from 'lucide-react';
import { OriginalWeekendBanner } from '@/components/weekend/OriginalWeekendBanner';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { PastWeekendsDirectory } from '@/components/weekend/PastWeekendsDirectory';
import { DailyDialogueGeneratorCard } from '@/components/portal/DailyDialogueGeneratorCard';
import { UnifiedMemberPortalView } from '@/components/portal/UnifiedMemberPortalView';
import { SustainWeekendCard } from '@/components/SustainWeekendCard';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import {
  MobileLauncherCard,
  MobileQuickGlanceModal,
  type MobileLauncherMetric,
} from '@/components/ui/MobileQuickGlanceModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  canAccessConfidentialVault,
  getAccessTier,
  ROLE_METADATA,
} from '@/lib/rbac';
import {
  canEditStructurePortfolioOnHub,
  getPermittedHubTileIdsForRole,
  type HubSpokeTileId,
} from '@/lib/hub-tiles';
import {
  buildHydratedVigilGrid,
  filterWeekendGiftsForRole,
} from '@/lib/sustain-weekend-sync';
import {
  formatPHP,
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
  getWeddingMilestone,
} from '@/lib/utils';

const TARGET_COUPLES_CAPACITY = 15;

/**
 * Central Hub Bento UI Dashboard (rendered on `/` when authenticated and on `/member-portal`).
 *
 * Layout Architecture (Asymmetric 4-Column Bento Grid):
 *  - Row A (Top Hero Bento Row):
 *      - Left Hero Tile (`lg:col-span-2`): Original Weekend Banner + Edit My Profile + Role-Tailored Mission Summary
 *      - Right Hero Tile (`lg:col-span-2`): Vocation-Aware 3-Mode 10/10 Dialogue Question Generator
 *  - Row B & C (Universal Sustaining + Role-Scoped Spoke Tiles):
 *      - Universal "Sustain the Next Weekend" Bento Tile (`md:col-span-2 lg:col-span-2`)
 *      - Dynamically permitted Spoke Tiles (`1x1` or `2x1`) with live glanceable data
 */
export function BentoHubDashboard() {
  const { firebaseUser } = useFirebaseAuth();

  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const weekendAdminReports = useCommunioStore((s) => s.weekendAdminReports);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const weekendPreTeamDiscernments = useCommunioStore((s) => s.weekendPreTeamDiscernments);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const encounteredCouples = useCommunioStore((s) => s.encounteredCouples);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const eventPhotos = useCommunioStore((s) => s.eventPhotos);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const satelliteUnits = useCommunioStore((s) => s.satelliteUnits);
  const candidateReferrals = useCommunioStore((s) => s.candidateReferrals);
  const weekendGifts = useCommunioStore((s) => s.weekendGifts);

  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);
  const [activeMobileTileId, setActiveMobileTileId] = useState<HubSpokeTileId | null>(null);

  const accessTier = getAccessTier(activeRole);
  const roleMeta = ROLE_METADATA[activeRole];
  const isZet = accessTier === 'zet';
  const canEditWeekend = isZet || activeRole === 'pillar_weekend';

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
    if (activeRole === 'zet_priest') {
      const priest = communityProfiles.find((p) => p.entityType === 'clergy_religious');
      if (priest) return priest;
    }
    return communityProfiles[0] ?? null;
  }, [claimedProfileId, communityProfiles, firebaseUser, activeRole]);

  const isClergyOrReligious =
    activeRole === 'zet_priest' || myProfile?.entityType === 'clergy_religious';

  // Resolve user's Original Weekend
  const myOriginalWeekend = useMemo(() => {
    const allKnown = [
      ...weekends,
      ...SEED_WEEKENDS.filter((sw) => !weekends.some((w) => w.id === sw.id)),
    ];
    if (myProfile?.id === 'cp-master-zet') {
      const mar19 = allKnown.find((w) => w.id === 'wknd-mar-19');
      if (mar19) return mar19;
    }
    if (myProfile?.batchNumber) {
      const byBatch = allKnown.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    return (
      allKnown.find((w) => w.id === 'wknd-mar-19') ??
      allKnown.find((w) => w.status === 'completed') ??
      allKnown[0] ??
      null
    );
  }, [weekends, myProfile]);

  const nextWeekend = useMemo(
    () => getNextUpcomingWeekend(weekends) ?? weekends[0] ?? null,
    [weekends]
  );

  // Live glanceable metrics derived cleanly from store (zero extra Firestore listeners)
  const live = useMemo(() => {
    const wId = nextWeekend?.id ?? '';

    // Roster & Profile metrics
    const totalProfiles = communityProfiles.length;
    const claimedProfilesCount = communityProfiles.filter((p) => p.isClaimed).length;
    const unclaimedProfilesCount = Math.max(0, totalProfiles - claimedProfilesCount);
    const distinctParishes = new Set(
      communityProfiles.map((p) => p.homeParish?.trim()).filter(Boolean)
    ).size;

    // Profile completeness & RA 10173 privacy check
    const profileFields = myProfile
      ? [
          Boolean(myProfile.displayName?.trim()),
          Boolean(myProfile.homeParish?.trim()),
          Boolean(myProfile.batchNumber),
          Boolean(
            myProfile.husbandEmail?.trim() ||
              myProfile.wifeEmail?.trim() ||
              myProfile.clergyEmail?.trim()
          ),
          Boolean(myProfile.loveCircleId || myProfile.vicariate),
        ]
      : [];
    const profileCompletenessPct =
      profileFields.length > 0
        ? Math.round((profileFields.filter(Boolean).length / profileFields.length) * 100)
        : 0;
    const hasVoluntaryPhone = Boolean(
      myProfile?.userProvidedPhone &&
        (myProfile.husbandPhone?.trim() ||
          myProfile.wifePhone?.trim() ||
          myProfile.clergyPhone?.trim())
    );

    // Pillar 1: The Weekend metrics
    const batchCandidates = candidates.filter((c) => c.weekendId === wId);
    const confirmedCandidates = batchCandidates.filter(
      (c) => c.regFeeStatus === 'paid' || c.checkedIn || c.pipelineStage === 'confirmed'
    ).length;
    const matchedCandidateIds = new Set([
      ...candidatePrayerMatches
        .filter((m) => m.weekendId === wId && Boolean(m.prayerCoupleDisplayName))
        .map((m) => m.candidateId),
      ...(prayerCoupleOffers ?? [])
        .filter((o) => o.weekendId === wId && Boolean(o.matchedCandidateId))
        .map((o) => o.matchedCandidateId as string),
    ]);
    const pendingPrayerPairings = Math.max(
      0,
      batchCandidates.filter((c) => !matchedCandidateIds.has(c.id)).length
    );
    const latestAdminReport =
      weekendAdminReports.find((r) => r.weekendId === wId) ?? weekendAdminReports[0] ?? null;
    const latestFinanceReport =
      weekendFinancialReports.find((r) => r.weekendId === wId) ??
      weekendFinancialReports[0] ??
      null;

    // Pillar 2: Teams & Formation metrics
    const preTeamsCount =
      presentingTeamsManifest.filter(
        (m) =>
          m.status === 'discerned' ||
          m.status === 'deeper_scheduled' ||
          m.status === 'deeper_completed'
      ).length + weekendPreTeamDiscernments.length;
    const workshoppingCount = presentingTeamsManifest.filter(
      (m) =>
        m.status === 'writing_set_1' ||
        m.status === 'writing_set_2' ||
        m.status === 'writing_set_3'
    ).length;
    const activeTeamsCount = presentingTeamsManifest.filter(
      (m) => m.status === 'active_presenter'
    ).length;
    const outlineDocsCount = libraryDocuments.length;

    // Pillar 3: Community & Love Circles metrics
    const unbridgedGraduates = weekendGraduates.filter(
      (g) => g.bridgeStatus !== 'in_love_circle'
    ).length;
    const vigilHours = nextWeekend ? buildHydratedVigilGrid(nextWeekend.id, prayerVigilSlots) : [];
    const openVigilHours = vigilHours.filter((h) => !h.isCovered).length;
    const activeCareAlerts = pastoralCareAlerts.filter((a) => !a.isResolved).length;
    const upcomingJubilees = encounteredCouples.filter(
      (c) => getWeddingMilestone(c.weddingDate).milestone !== null
    ).length;
    const myLoveCircle =
      (myProfile?.loveCircleId
        ? loveCircles.find((lc) => lc.id === myProfile.loveCircleId)
        : null) ?? loveCircles[0] ?? null;

    // Pillar 4: Structure (3-Couple Portfolios) metrics
    const totalIncome = ledgerEntries
      .filter((e) => e.entryType === 'income')
      .reduce((acc, e) => acc + e.amount, 0);
    const totalExpense = ledgerEntries
      .filter((e) => e.entryType === 'expense')
      .reduce((acc, e) => acc + e.amount, 0);
    const netBalance = totalIncome - totalExpense;
    const treasuryHealthLabel =
      netBalance >= 50000 ? 'Healthy & Balanced' : netBalance >= 0 ? 'Balanced' : 'Needs Review';
    const auditedReportsCount = weekendFinancialReports.filter(
      (r) => r.status === 'audited_approved'
    ).length;
    const compliantAuditsCount = safeguardingAudits.filter((a) => a.isCompliant).length;
    const nextBoardMeeting = boardMeetings[0] ?? null;

    // Scheduler: next upcoming event
    const sortedEvents = [...communityEvents].sort((a, b) =>
      a.startDatetime.localeCompare(b.startDatetime)
    );
    const nextCommunityEvent = sortedEvents[0] ?? null;

    // Photos: latest album preview
    const latestPhoto = eventPhotos[0] ?? null;

    // ZET leadership metrics (strictly ZET-only anonymous gifts via filterWeekendGiftsForRole)
    const pendingZetApprovals =
      boardAccountClaims.filter((c) => c.status === 'pending').length +
      pillarSubmissions.filter((s) => s.status === 'pending').length;
    const zetVisibleGifts = isZet
      ? filterWeekendGiftsForRole(weekendGifts ?? [], activeRole)
      : [];
    const pendingAnonymousGiftsForZet = isZet
      ? zetVisibleGifts.filter((g) => g.isAnonymous && g.status === 'pledged').length
      : 0;
    const activeSatellitesCount = satelliteUnits.length;
    const invitingMomentumCount = (candidateReferrals ?? []).length;

    return {
      totalProfiles,
      claimedProfilesCount,
      unclaimedProfilesCount,
      distinctParishes,
      profileCompletenessPct,
      hasVoluntaryPhone,
      batchCandidates,
      batchCandidatesCount: batchCandidates.length,
      confirmedCandidates,
      pendingPrayerPairings,
      latestAdminReport,
      latestFinanceReport,
      preTeamsCount,
      workshoppingCount,
      activeTeamsCount,
      outlineDocsCount,
      unbridgedGraduates,
      openVigilHours,
      activeCareAlerts,
      upcomingJubilees,
      myLoveCircle,
      netBalance,
      treasuryHealthLabel,
      auditedReportsCount,
      compliantAuditsCount,
      totalAuditsCount: safeguardingAudits.length,
      nextBoardMeeting,
      nextCommunityEvent,
      latestPhoto,
      pendingZetApprovals,
      pendingAnonymousGiftsForZet,
      activeSatellitesCount,
      invitingMomentumCount,
    };
  }, [
    nextWeekend,
    communityProfiles,
    myProfile,
    candidates,
    candidatePrayerMatches,
    prayerCoupleOffers,
    weekendAdminReports,
    weekendFinancialReports,
    presentingTeamsManifest,
    weekendPreTeamDiscernments,
    libraryDocuments,
    weekendGraduates,
    prayerVigilSlots,
    pastoralCareAlerts,
    encounteredCouples,
    loveCircles,
    ledgerEntries,
    safeguardingAudits,
    boardMeetings,
    communityEvents,
    eventPhotos,
    boardAccountClaims,
    pillarSubmissions,
    weekendGifts,
    isZet,
    activeRole,
    satelliteUnits,
    candidateReferrals,
  ]);

  const permittedTileIds = useMemo(
    () => getPermittedHubTileIdsForRole(activeRole),
    [activeRole]
  );

  // Role-tailored pastoral welcome & mission summary inside the Left Hero Bento Tile
  const renderRoleWelcomeSummary = () => {
    if (isZet) {
      return (
        <div className="space-y-3 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#CB333B]">
              Zone Ecclesial Team · Ecclesial Heart &amp; Unity
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              nourish your heart before shepherding
            </h2>
            <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/85">
              {activeRole === 'zet_priest'
                ? 'Before tending to diocesan plans, pause with the Lord and guard your priestly heart and unity with our ZET Couple.'
                : 'Before tending to diocesan plans, pause and guard your own marriage and your unity with our ZET Priest.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-gray-100 pt-3 text-xs text-[#53565A] tabular-nums">
            <span>
              <strong className="font-semibold text-[#CB333B]">{live.pendingZetApprovals}</strong>{' '}
              pending approvals
            </span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span>
              <strong className="font-semibold text-[#53565A]">{live.distinctParishes}</strong>{' '}
              active parishes
            </span>
            {live.pendingAnonymousGiftsForZet > 0 && (
              <>
                <span aria-hidden="true" className="text-gray-300">·</span>
                <span className="font-medium text-[#A6780D]">
                  {live.pendingAnonymousGiftsForZet} ZET-only anonymous{' '}
                  {live.pendingAnonymousGiftsForZet === 1 ? 'gift' : 'gifts'}
                </span>
              </>
            )}
          </div>
        </div>
      );
    }

    if (activeRole === 'pillar_weekend') {
      const pct = Math.min(
        100,
        Math.round((live.confirmedCandidates / TARGET_COUPLES_CAPACITY) * 100)
      );
      return (
        <div className="space-y-3 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#CB333B]">
              Pillar 1 · The Weekend Preparation
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              preparing the table for new couples &amp; priests
            </h2>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#53565A] tabular-nums">
              <span>
                {nextWeekend ? formatWeekendName(nextWeekend.startDate) : 'Upcoming'} Weekend Invitations
              </span>
              <strong className="font-semibold text-[#CB333B]">
                {live.confirmedCandidates} / {TARGET_COUPLES_CAPACITY} Target
              </strong>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-[#CB333B] transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#53565A]/75 tabular-nums">
              {live.batchCandidatesCount} registered · {live.pendingPrayerPairings} awaiting 1:1 Prayer Couple
            </p>
          </div>
        </div>
      );
    }

    if (activeRole === 'pillar_teams') {
      return (
        <div className="space-y-3 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#007a82]">
              Pillar 2 · Teams &amp; Formation
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              keeping hearts burning in our presenting teams
            </h2>
            <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
              Accompany Pre-Teams in discernment, walk with workshopping couples, and care for active teams.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-gray-100 pt-3 text-xs text-[#53565A] tabular-nums">
            <span>
              <strong className="font-semibold">{live.preTeamsCount}</strong> pre-teams
            </span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span>
              <strong className="font-semibold text-[#A6780D]">{live.workshoppingCount}</strong> workshopping
            </span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span>
              <strong className="font-semibold text-[#007a82]">{live.activeTeamsCount}</strong> active teams
            </span>
          </div>
        </div>
      );
    }

    if (activeRole === 'pillar_community') {
      return (
        <div className="space-y-3 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-medium text-emerald-700">
              Pillar 3 · Community Home
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              welcoming graduates &amp; nourishing love circles
            </h2>
            <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
              Bridge newly encountered couples and priests into parish Love Circles, Salubong, and pastoral care.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-gray-100 pt-3 text-xs text-[#53565A] tabular-nums">
            <span>
              <strong className="font-semibold text-[#CB333B]">{live.unbridgedGraduates}</strong> graduates to welcome
            </span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span>
              <strong className="font-semibold">{loveCircles.length}</strong> Love Circles
            </span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span>
              <strong className="font-semibold text-[#A6780D]">{live.openVigilHours}</strong> open vigil hrs
            </span>
          </div>
        </div>
      );
    }

    if (
      activeRole === 'pillar_structure' ||
      activeRole === 'pillar_structure_secretariat' ||
      activeRole === 'pillar_structure_finance' ||
      activeRole === 'pillar_structure_governance'
    ) {
      const canSec = canEditStructurePortfolioOnHub(activeRole, 'secretariat');
      const canFin = canEditStructurePortfolioOnHub(activeRole, 'finance');
      const canGov = canEditStructurePortfolioOnHub(activeRole, 'governance');
      return (
        <div className="space-y-3 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#A6780D]">
              Pillar 4 · Organizing Our Love ({roleMeta.shortLabel})
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              three-couple stewardship home
            </h2>
          </div>
          <div className="grid grid-cols-1 min-[380px]:grid-cols-3 gap-2 border-t border-gray-100 pt-3 text-[11px] tabular-nums">
            <div className={canSec ? 'font-semibold text-[#53565A]' : 'text-[#53565A]/75'}>
              <p className="text-[#A6780D]">Secretariat</p>
              <p className="mt-0.5">{live.unclaimedProfilesCount} claim links</p>
            </div>
            <div className={canFin ? 'font-semibold text-[#53565A]' : 'text-[#53565A]/75'}>
              <p className="text-emerald-700">Finance</p>
              <p className="mt-0.5">
                {canFin ? formatPHP(live.netBalance) : live.treasuryHealthLabel}
              </p>
            </div>
            <div className={canGov ? 'font-semibold text-[#53565A]' : 'text-[#53565A]/75'}>
              <p className="text-[#CB333B]">Governance</p>
              <p className="mt-0.5">
                {live.compliantAuditsCount}/{live.totalAuditsCount} checks
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (activeRole === 'presenting_team') {
      return (
        <div className="space-y-3 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-medium text-[#007a82]">
              Presenting Team · Diocese of Parañaque
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              walking together to share our story
            </h2>
            <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
              Start with your daily 10/10 dialogue, then step into your assigned Weekend preparation or team hub.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-gray-100 pt-3 text-xs text-[#53565A] tabular-nums">
            <span>
              <strong className="font-semibold text-[#CB333B]">
                {live.confirmedCandidates}/{TARGET_COUPLES_CAPACITY}
              </strong>{' '}
              Weekend couples confirmed
            </span>
            <span aria-hidden="true" className="text-gray-300">·</span>
            <span>
              <strong className="font-semibold">{live.openVigilHours}</strong> open vigil hrs
            </span>
          </div>
        </div>
      );
    }

    // Encountered Member (Couples, Priests, & Religious)
    return (
      <div className="space-y-3 pt-1">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#CB333B]">
            WWME Philippines · Diocese of Parañaque
          </p>
          <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
            welcome home{myProfile?.displayName ? `, ${myProfile.displayName.toLowerCase()}` : ''}
          </h2>
          <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
            Stay rooted in your daily 10/10 dialogue, stay connected with your Love Circle, and pay forward the gift of the Weekend.
          </p>
        </div>
        {live.myLoveCircle && (
          <p className="border-t border-gray-100 pt-3 text-xs text-[#53565A]/80">
            Love Circle: <strong className="font-semibold text-[#53565A]">{live.myLoveCircle.name}</strong>
            {live.myLoveCircle.nextGatheringDate ? ` · Next gathering ${live.myLoveCircle.nextGatheringDate}` : ''}
          </p>
        )}
      </div>
    );
  };

  // Structured descriptor per Hub Spoke tile so Desktop (hidden md:flex) and
  // Mobile Quick Glance Modal share identical live micro-widgets and RBAC/privacy logic
  const getSpokeTileMeta = (tileId: HubSpokeTileId) => {
    switch (tileId) {
      case 'zet_shepherd':
        return {
          mobileTitle: "Shepherd's Glance",
          category: 'Zone Ecclesial Team · Four Pillars Overview',
          icon: <Crown className="h-5 w-5" />,
          iconContainerClass: 'bg-[#F0B323]/20 text-[#A6780D]',
          primaryHref: '/zet',
          primaryCtaLabel: "Open Shepherd's Dashboard",
          body: (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Pillar 1 · Weekend</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {live.confirmedCandidates}/{TARGET_COUPLES_CAPACITY} couples
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Pillar 2 · Teams</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {live.activeTeamsCount} active · {live.workshoppingCount} writing
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Pillar 3 · Community</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {loveCircles.length} circles · {live.unbridgedGraduates} new
                  </p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Pillar 4 · Structure</p>
                  <p className="mt-0.5 font-semibold text-emerald-700">
                    {formatPHP(live.netBalance)}
                  </p>
                </div>
              </div>
              {live.pendingAnonymousGiftsForZet > 0 && (
                <p className="flex items-center gap-1.5 rounded-xl bg-[#FFFDF4] px-3 py-2 text-xs text-[#A6780D]">
                  <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#D49A14]" />
                  <span>
                    <strong>{live.pendingAnonymousGiftsForZet}</strong> confidential ZET-only anonymous{' '}
                    {live.pendingAnonymousGiftsForZet === 1 ? 'gift' : 'gifts'} awaiting your private confirmation.
                  </span>
                </p>
              )}
            </div>
          ),
        };

      case 'zet_approvals':
        return {
          mobileTitle: 'ZET Approvals',
          category: 'ZET Discernment',
          icon: <ClipboardCheck className="h-5 w-5" />,
          iconContainerClass: 'bg-[#CB333B]/10 text-[#CB333B]',
          primaryHref: '/zet-approvals',
          primaryCtaLabel: 'Review ZET Approvals',
          body: (
            <div className="space-y-2">
              <p className="font-heading text-3xl font-semibold text-[#53565A] tabular-nums">
                {live.pendingZetApprovals}
              </p>
              <p className="text-sm font-montserrat-light text-[#53565A]/80">
                {live.pendingZetApprovals === 0
                  ? 'All Board claims and Pillar items are settled.'
                  : 'Board claims & Pillar submissions awaiting your sign-off.'}
              </p>
            </div>
          ),
        };

      case 'zet_growth_tools':
        return {
          mobileTitle: 'Diocesan Growth',
          category: 'How Our Community Is Growing',
          icon: <Sparkles className="h-5 w-5" />,
          iconContainerClass: 'bg-[#F0B323]/20 text-[#A6780D]',
          primaryHref: '/zet',
          primaryCtaLabel: 'Open Growth Overview',
          secondaryHref: '/audit-log',
          secondaryCtaLabel: 'View Change History',
          body: (
            <div className="space-y-2 text-sm text-[#53565A]/85 tabular-nums">
              <p>
                <strong className="font-semibold text-[#53565A]">{live.distinctParishes}</strong>{' '}
                parishes · <strong className="font-semibold text-[#53565A]">{live.activeSatellitesCount}</strong>{' '}
                Satellites walking together
              </p>
              <p>
                <strong className="font-semibold text-[#CB333B]">{live.invitingMomentumCount}</strong>{' '}
                community invitations shared across our diocese
              </p>
            </div>
          ),
        };

      case 'pillar_weekend': {
        const pct = Math.min(
          100,
          Math.round((live.confirmedCandidates / TARGET_COUPLES_CAPACITY) * 100)
        );
        return {
          mobileTitle: 'The Weekend Workspace',
          category: 'Pillar 1 · The Weekend',
          icon: <CalendarHeart className="h-5 w-5" />,
          iconContainerClass: 'bg-[#CB333B]/10 text-[#CB333B]',
          primaryHref: '/weekend',
          primaryCtaLabel: 'Enter Weekend Workspace',
          secondaryHref: '/weekend-admin-report',
          secondaryCtaLabel: 'Admin & Financial Reports',
          body: (
            <div className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs tabular-nums">
                <span className="font-medium text-[#53565A]">
                  {nextWeekend
                    ? `${formatWeekendName(nextWeekend.startDate)} Weekend`
                    : 'Upcoming Diocesan Weekend'}
                </span>
                <strong className="font-semibold text-[#CB333B]">
                  {live.batchCandidatesCount} Signed Up · {live.confirmedCandidates} / {TARGET_COUPLES_CAPACITY} Confirmed
                </strong>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-[#CB333B] transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              {/* Running List of Sign-Ups */}
              <div className="space-y-1.5 rounded-xl border border-gray-100 bg-[#FAF9F6] p-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#53565A]/80">
                  <span>Running List of Sign-Ups</span>
                  <span className="tabular-nums">{live.batchCandidatesCount} total</span>
                </div>
                {live.batchCandidates.length === 0 ? (
                  <p className="py-2 text-center text-xs text-[#53565A]/65">
                    No sign-ups recorded for this Weekend yet.
                  </p>
                ) : (
                  <ol className="divide-y divide-gray-200/70">
                    {live.batchCandidates.map((cand, idx) => {
                      const isPriest =
                        cand.applicantType === 'priest' ||
                        (!cand.wifeName.trim() && /^fr\.?\s/i.test(cand.husbandName.trim()));
                      const displayName = isPriest
                        ? cand.husbandName
                        : `${cand.husbandNickname || cand.husbandName} ❤️ ${cand.wifeNickname || cand.wifeName}`;
                      const feeBadge =
                        isPriest && cand.amountPaid === 0
                          ? { label: 'Sponsored Clergy', cls: 'bg-[#00A3AD]/12 text-[#007a82]' }
                          : cand.regFeeStatus === 'paid'
                            ? { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700' }
                            : cand.regFeeStatus === 'partial'
                              ? { label: 'Partial', cls: 'bg-amber-50 text-amber-800' }
                              : { label: 'Signed Up', cls: 'bg-white text-[#53565A]' };

                      return (
                        <li
                          key={cand.id}
                          className="flex items-center justify-between gap-2 py-1.5 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-[#53565A]">
                              <span className="mr-1.5 font-mono text-[11px] text-[#53565A]/55 tabular-nums">
                                {idx + 1}.
                              </span>
                              {displayName}
                              {isPriest && (
                                <span className="ml-1.5 inline-flex items-center rounded-full bg-[#CB333B]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#CB333B]">
                                  Priest
                                </span>
                              )}
                            </p>
                            <p className="truncate pl-4 text-[11px] text-[#53565A]/70">
                              {cand.homeParish || 'Diocese of Parañaque'}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border border-gray-200/80 px-2 py-0.5 text-[10px] font-semibold ${feeBadge.cls}`}
                          >
                            {feeBadge.label}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#53565A]/80 tabular-nums">
                <span>{live.pendingPrayerPairings} pending Prayer Couple pairings</span>
                <span aria-hidden="true" className="text-gray-300">·</span>
                <span>
                  Admin report:{' '}
                  <strong className="font-medium text-[#53565A]">
                    {live.latestAdminReport?.status
                      ? live.latestAdminReport.status.replace(/_/g, ' ')
                      : 'ready to draft'}
                  </strong>
                </span>
              </div>
            </div>
          ),
        };
      }

      case 'presenting_team_home':
        return {
          mobileTitle: 'Presenting Team Home',
          category: 'Assigned Ministry',
          icon: <HeartHandshake className="h-5 w-5" />,
          iconContainerClass: 'bg-[#00A3AD]/12 text-[#007a82]',
          primaryHref: '/team-portal',
          primaryCtaLabel: 'Open Presenting Team Home',
          body: (
            <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/85">
              View your assigned Weekend companions, talk schedules, volunteering opportunities, and team check-ins.
            </p>
          ),
        };

      case 'pillar_teams':
        return {
          mobileTitle: 'Teams & Formation',
          category: 'Pillar 2 · Teams & Formation',
          icon: <Flame className="h-5 w-5" />,
          iconContainerClass: 'bg-[#F0B323]/20 text-[#A6780D]',
          primaryHref: '/teams',
          primaryCtaLabel: 'Open Teams & Formation',
          secondaryHref: '/library',
          secondaryCtaLabel: `AO2019 Talk Outlines (${live.outlineDocsCount})`,
          body: (
            <div className="grid grid-cols-3 gap-3 tabular-nums">
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">Pre-Teams</p>
                <p className="mt-0.5 font-heading text-xl font-semibold text-[#53565A]">
                  {live.preTeamsCount}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">Workshopping</p>
                <p className="mt-0.5 font-heading text-xl font-semibold text-[#A6780D]">
                  {live.workshoppingCount}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">Active Teams</p>
                <p className="mt-0.5 font-heading text-xl font-semibold text-[#007a82]">
                  {live.activeTeamsCount}
                </p>
              </div>
            </div>
          ),
        };

      case 'pillar_community':
        return {
          mobileTitle: 'Community Home',
          category: 'Pillar 3 · Community Home',
          icon: <HeartHandshake className="h-5 w-5" />,
          iconContainerClass: 'bg-[#00A3AD]/12 text-[#007a82]',
          primaryHref: '/community',
          primaryCtaLabel: 'Enter Community Home',
          body: (
            <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">New Graduates</p>
                <p className="mt-0.5 font-semibold text-[#CB333B]">
                  {live.unbridgedGraduates} to welcome
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">Love Circles</p>
                <p className="mt-0.5 font-semibold text-[#53565A]">
                  {loveCircles.length} active
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">24-Hr Vigil</p>
                <p className="mt-0.5 font-semibold text-[#A6780D]">
                  {live.openVigilHours} open hrs
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/70">Jubilees &amp; Care</p>
                <p className="mt-0.5 font-semibold text-[#53565A]">
                  {live.upcomingJubilees} · {live.activeCareAlerts} notes
                </p>
              </div>
            </div>
          ),
        };

      case 'pillar_structure': {
        const canEditSec = canEditStructurePortfolioOnHub(activeRole, 'secretariat');
        const canEditFin = canEditStructurePortfolioOnHub(activeRole, 'finance');
        const canEditGov = canEditStructurePortfolioOnHub(activeRole, 'governance');
        const canSeeVault = canAccessConfidentialVault(activeRole);
        return {
          mobileTitle: 'Structure & Stewardship',
          category: 'Pillar 4 · Shared 3-Couple Home',
          icon: <Building2 className="h-5 w-5" />,
          iconContainerClass: 'bg-[#F0B323]/20 text-[#A6780D]',
          primaryHref: '/structure',
          primaryCtaLabel: 'Open Pillar 4 Home',
          secondaryHref: '/audit-log',
          secondaryCtaLabel: 'View Change History',
          body: (
            <div className="space-y-2.5 text-xs tabular-nums">
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3 space-y-0.5">
                <p className="font-semibold text-[#A6780D]">
                  Secretariat {canEditSec ? '· Your Care' : '· View'}
                </p>
                <p className="text-[#53565A]">
                  {live.unclaimedProfilesCount} unclaimed 7-day links ·{' '}
                  {live.nextBoardMeeting ? live.nextBoardMeeting.title : 'Minutes current'}
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3 space-y-0.5">
                <p className="font-semibold text-emerald-700">
                  Finance {canEditFin ? '· Your Care' : '· Summary'}
                </p>
                <p className="text-[#53565A]">
                  {canEditFin ? formatPHP(live.netBalance) : live.treasuryHealthLabel} ·{' '}
                  {live.auditedReportsCount} audited Weekend reports
                </p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3 space-y-0.5">
                <p className="font-semibold text-[#CB333B]">
                  Governance {canEditGov ? '· Your Care' : '· Status'}
                </p>
                <p className="text-[#53565A]">
                  {live.compliantAuditsCount}/{live.totalAuditsCount} Safe Env checks ·{' '}
                  {canSeeVault ? 'RA 10173 & Care File ready' : 'RA 10173 compliant'}
                </p>
              </div>
            </div>
          ),
        };
      }

      case 'roster':
        return {
          mobileTitle: 'Community Roster',
          category: 'Diocesan Directory',
          icon: <Users className="h-5 w-5" />,
          iconContainerClass: 'bg-[#00A3AD]/12 text-[#007a82]',
          primaryHref: '/roster',
          primaryCtaLabel: 'Go to Community Roster',
          body: (
            <div className="space-y-2">
              <p className="font-heading text-2xl font-semibold text-[#53565A] tabular-nums">
                {live.claimedProfilesCount}{' '}
                <span className="text-sm font-normal text-[#53565A]/70">
                  / {live.totalProfiles} claimed
                </span>
              </p>
              <p className="text-sm font-montserrat-light text-[#53565A]/80">
                Encountered couples, priests, and religious across {live.distinctParishes} Parañaque parishes.
              </p>
            </div>
          ),
        };

      case 'community_love_circle':
        return {
          mobileTitle: 'Love Circles',
          category: 'Community Life',
          icon: <Heart className="h-5 w-5" />,
          iconContainerClass: 'bg-[#CB333B]/10 text-[#CB333B]',
          primaryHref: '/community',
          primaryCtaLabel: 'Explore Love Circles',
          body: live.myLoveCircle ? (
            <div className="space-y-2 text-sm text-[#53565A]/85">
              <p className="font-heading font-semibold text-[#53565A]">
                {live.myLoveCircle.name}
              </p>
              <p className="text-xs font-montserrat-light text-[#53565A]/80">
                LCDJ: {live.myLoveCircle.currentLcdjTopic}
              </p>
              {live.myLoveCircle.nextGatheringDate && (
                <p className="text-xs font-medium text-emerald-700 tabular-nums">
                  Next gathering · {live.myLoveCircle.nextGatheringDate}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm font-montserrat-light text-[#53565A]/80">
              {loveCircles.length} active parish Love Circles walking together in daily dialogue and fellowship.
            </p>
          ),
        };

      case 'scheduler': {
        const eventDateLabel = live.nextCommunityEvent?.startDatetime
          ? live.nextCommunityEvent.startDatetime.slice(0, 10)
          : nextWeekend?.startDate ?? 'Upcoming';
        const daysAway = nextWeekend ? getDaysUntilWeekend(nextWeekend.startDate) : null;
        return {
          mobileTitle: 'Diocesan Scheduler',
          category: 'Diocesan Calendar',
          icon: <CalendarDays className="h-5 w-5" />,
          iconContainerClass: 'bg-[#F0B323]/20 text-[#A6780D]',
          primaryHref: '/scheduler',
          primaryCtaLabel: 'Open Diocesan Scheduler',
          body: (
            <div className="space-y-2 text-sm">
              <p className="font-heading font-semibold text-[#53565A]">
                {live.nextCommunityEvent?.title ??
                  (nextWeekend
                    ? `${formatWeekendName(nextWeekend.startDate)} Weekend`
                    : 'Diocesan Gatherings')}
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#53565A]/80 tabular-nums">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                <span>
                  {eventDateLabel}
                  {live.nextCommunityEvent?.venueName
                    ? ` · ${live.nextCommunityEvent.venueName}`
                    : nextWeekend
                      ? ` · ${nextWeekend.venueName}`
                      : ''}
                </span>
              </p>
              {daysAway !== null && daysAway >= 0 && (
                <p className="text-xs font-medium text-[#A6780D] tabular-nums">
                  Next Weekend in {daysAway} {daysAway === 1 ? 'day' : 'days'}
                </p>
              )}
            </div>
          ),
        };
      }

      case 'photos':
        return {
          mobileTitle: 'Photo Gallery',
          category: 'Shared Memories',
          icon: <Camera className="h-5 w-5" />,
          iconContainerClass: 'bg-[#F68D2E]/15 text-[#C8640B]',
          primaryHref: '/photos',
          primaryCtaLabel: 'Open Photo Albums',
          body: (
            <div className="space-y-2">
              <p className="font-heading text-2xl font-semibold text-[#53565A] tabular-nums">
                {eventPhotos.length}{' '}
                <span className="text-sm font-normal text-[#53565A]/70">
                  {eventPhotos.length === 1 ? 'photo' : 'photos'}
                </span>
              </p>
              <p className="text-sm font-montserrat-light text-[#53565A]/80">
                {live.latestPhoto
                  ? `Latest album: ${live.latestPhoto.eventLabel}`
                  : 'Weekend class photos, Salubong celebrations, and community reunions.'}
              </p>
            </div>
          ),
        };

      case 'my_profile':
        return {
          mobileTitle: isClergyOrReligious ? 'My Profile & Privacy' : 'Our Profile & Privacy',
          category: 'RA 10173 Controls',
          icon: <UserCog className="h-5 w-5" />,
          iconContainerClass: 'bg-[#53565A]/10 text-[#53565A]',
          primaryHref: '/my-profile',
          primaryCtaLabel: 'Manage Profile & Privacy',
          body: (
            <div className="space-y-2">
              <p className="font-heading text-2xl font-semibold text-[#53565A] tabular-nums">
                {live.profileCompletenessPct}%{' '}
                <span className="text-sm font-normal text-[#53565A]/70">complete</span>
              </p>
              <p className="flex items-center gap-1.5 text-xs text-[#007a82]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  {live.hasVoluntaryPhone
                    ? 'Opt-in mobile saved · Instant RA 10173 erasure ready'
                    : 'Data minimized · Email & In-App notifications only'}
                </span>
              </p>
            </div>
          ),
        };
    }
  };

  const getSpokeTileMetrics = (tileId: HubSpokeTileId): MobileLauncherMetric[] => {
    switch (tileId) {
      case 'zet_shepherd':
        return [
          { value: `${live.confirmedCandidates}/${TARGET_COUPLES_CAPACITY}`, label: 'Confirmed', tone: 'red' },
          { value: live.activeTeamsCount, label: 'Teams', tone: 'teal' },
        ];
      case 'zet_approvals':
        return [
          { value: live.pendingZetApprovals, label: 'Pending', tone: live.pendingZetApprovals > 0 ? 'red' : 'emerald' },
          ...(live.pendingAnonymousGiftsForZet > 0
            ? [{ value: live.pendingAnonymousGiftsForZet, label: 'ZET Gifts', tone: 'gold' as const }]
            : []),
        ];
      case 'zet_growth_tools':
        return [
          { value: live.activeSatellitesCount, label: 'Satellites', tone: 'teal' },
          { value: live.invitingMomentumCount, label: 'Referrals', tone: 'gold' },
        ];
      case 'pillar_weekend':
        return [
          { value: `${live.confirmedCandidates}/${TARGET_COUPLES_CAPACITY}`, label: 'Confirmed', tone: 'red' },
          { value: live.pendingPrayerPairings, label: 'Open Prayer Pairs', tone: 'gold' },
        ];
      case 'presenting_team_home':
        return [
          { value: nextWeekend ? formatWeekendName(nextWeekend.startDate) : 'Upcoming', label: 'Next', tone: 'teal' },
          { value: live.activeTeamsCount, label: 'Active Teams', tone: 'gold' },
        ];
      case 'pillar_teams':
        return [
          { value: live.activeTeamsCount, label: 'Active Teams', tone: 'teal' },
          { value: live.preTeamsCount, label: 'Pre-Teams', tone: 'gold' },
        ];
      case 'pillar_community':
        return [
          { value: loveCircles.length, label: 'Love Circles', tone: 'teal' },
          { value: live.unbridgedGraduates, label: 'Bridging', tone: 'gold' },
        ];
      case 'pillar_structure':
        return [
          { value: live.treasuryHealthLabel, label: 'Treasury', tone: 'emerald' },
          { value: live.unclaimedProfilesCount, label: 'Unclaimed', tone: 'gold' },
        ];
      case 'roster':
        return [
          { value: live.totalProfiles, label: 'Members', tone: 'teal' },
          { value: live.distinctParishes, label: 'Parishes', tone: 'default' },
        ];
      case 'community_love_circle':
        return [
          { value: live.myLoveCircle?.name ?? 'Join a Circle', label: 'Circle', tone: 'teal' },
          { value: loveCircles.length, label: 'Active', tone: 'gold' },
        ];
      case 'scheduler':
        return [
          { value: communityEvents.length, label: 'Events', tone: 'teal' },
          ...(nextWeekend
            ? [{ value: `${getDaysUntilWeekend(nextWeekend.startDate)}d`, label: 'Next Weekend', tone: 'red' as const }]
            : []),
        ];
      case 'photos':
        return [{ value: eventPhotos.length, label: 'Memories', tone: 'gold' }];
      case 'my_profile':
        return [
          { value: `${live.profileCompletenessPct}%`, label: 'Complete', tone: 'emerald' },
          { value: live.hasVoluntaryPhone ? 'Verified' : 'Optional Phone', label: 'RA 10173', tone: 'teal' },
        ];
      default:
        return [];
    }
  };

  // Render an individual Spoke Bento Tile by ID:
  // - Desktop (>= md): rich Bento card with full micro-widgets (status quo)
  // - Mobile (< md): minimalist Icon + Title + concise live metrics launcher deploying Quick Glance modal
  const renderSpokeTile = (tileId: HubSpokeTileId) => {
    const baseTileClass =
      'app-desktop-only-flex group hidden md:flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-3xl border border-gray-200/85 bg-white p-5 sm:p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CB333B]/45 hover:shadow-sm';
    const meta = getSpokeTileMeta(tileId);

    const mobileLauncher = (
      <MobileLauncherCard
        key={`${tileId}-mobile`}
        icon={meta.icon}
        iconContainerClass={meta.iconContainerClass}
        title={meta.mobileTitle}
        metrics={getSpokeTileMetrics(tileId)}
        onClick={() => setActiveMobileTileId(tileId)}
      />
    );

    let desktopCard: React.ReactNode = null;

    switch (tileId) {
      case 'zet_shepherd':
        desktopCard = (
          <Link
            key={tileId}
            href="/zet"
            className={`${baseTileClass} md:col-span-2`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#CB333B]">
                    Zone Ecclesial Team · Four Pillars Overview
                  </p>
                  <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                    Shepherd&apos;s Glance
                  </h3>
                </div>
                <Crown className="h-5 w-5 shrink-0 text-[#F0B323]" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-gray-100 pt-3 text-xs tabular-nums">
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Pillar 1 · Weekend</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {live.confirmedCandidates}/{TARGET_COUPLES_CAPACITY} couples
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Pillar 2 · Teams</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {live.activeTeamsCount} active · {live.workshoppingCount} writing
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Pillar 3 · Community</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {loveCircles.length} circles · {live.unbridgedGraduates} new
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Pillar 4 · Structure</p>
                  <p className="mt-0.5 font-semibold text-emerald-700">
                    {formatPHP(live.netBalance)}
                  </p>
                </div>
              </div>

              {live.pendingAnonymousGiftsForZet > 0 && (
                <p className="flex items-center gap-1.5 rounded-xl bg-[#FFFDF4] px-3 py-2 text-xs text-[#A6780D]">
                  <EyeOff className="h-3.5 w-3.5 shrink-0 text-[#D49A14]" />
                  <span>
                    <strong>{live.pendingAnonymousGiftsForZet}</strong> confidential ZET-only anonymous{' '}
                    {live.pendingAnonymousGiftsForZet === 1 ? 'gift' : 'gifts'} awaiting your private confirmation.
                  </span>
                </p>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#CB333B]">
              <span>Open Shepherd&apos;s Dashboard</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'zet_approvals':
        desktopCard = (
          <Link key={tileId} href="/zet-approvals" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#CB333B]">ZET Discernment</p>
                <ClipboardCheck className="h-5 w-5 shrink-0 text-[#CB333B]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                  ZET Approvals
                </h3>
                <p className="mt-2 font-heading text-3xl font-semibold text-[#53565A] tabular-nums">
                  {live.pendingZetApprovals}
                </p>
                <p className="mt-1 text-xs font-montserrat-light text-[#53565A]/75">
                  {live.pendingZetApprovals === 0
                    ? 'All Board claims and Pillar items are settled'
                    : 'Board claims & Pillar submissions awaiting sign-off'}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#CB333B]">
              <span>Review Queue</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'zet_growth_tools':
        desktopCard = (
          <div
            key={tileId}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              if ((e.target as HTMLElement)?.closest('a, button')) return;
              setActiveMobileTileId(tileId);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                if ((e.target as HTMLElement)?.closest('a, button')) return;
                e.preventDefault();
                setActiveMobileTileId(tileId);
              }
            }}
            className={`${baseTileClass} cursor-pointer`}
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#007a82]">Diocesan Growth</p>
                <Sparkles className="h-5 w-5 shrink-0 text-[#F0B323]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A]">
                  How Our Community Is Growing
                </h3>
                <div className="mt-2 space-y-1 text-xs text-[#53565A]/85 tabular-nums">
                  <p>
                    <strong className="font-semibold text-[#53565A]">{live.distinctParishes}</strong>{' '}
                    parishes · <strong className="font-semibold text-[#53565A]">{live.activeSatellitesCount}</strong>{' '}
                    Satellites
                  </p>
                  <p>
                    <strong className="font-semibold text-[#CB333B]">{live.invitingMomentumCount}</strong>{' '}
                    community invitations shared
                  </p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 text-xs font-semibold">
              <Link href="/zet" className="text-[#CB333B] hover:underline">
                Growth Overview
              </Link>
              <Link
                href="/audit-log"
                className="inline-flex items-center gap-1 text-[#53565A] hover:text-[#007a82]"
              >
                <History className="h-3.5 w-3.5" />
                Change History
              </Link>
            </div>
          </div>
        );
        break;

      case 'pillar_weekend': {
        const pct = Math.min(
          100,
          Math.round((live.confirmedCandidates / TARGET_COUPLES_CAPACITY) * 100)
        );
        desktopCard = (
          <div
            key={tileId}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              if ((e.target as HTMLElement)?.closest('a, button')) return;
              setActiveMobileTileId(tileId);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                if ((e.target as HTMLElement)?.closest('a, button')) return;
                e.preventDefault();
                setActiveMobileTileId(tileId);
              }
            }}
            className={`${baseTileClass} cursor-pointer md:col-span-2`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#CB333B]">
                    Pillar 1 · The Weekend
                  </p>
                  <Link
                    href="/weekend"
                    className="block font-heading text-base font-medium text-[#53565A] hover:text-[#CB333B] transition-colors"
                  >
                    The Weekend Workspace &amp; Admin Report
                  </Link>
                </div>
                <CalendarHeart className="h-5 w-5 shrink-0 text-[#CB333B]" />
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs tabular-nums">
                  <span className="font-medium text-[#53565A]">
                    {nextWeekend
                      ? `${formatWeekendName(nextWeekend.startDate)} Weekend`
                      : 'Upcoming Diocesan Weekend'}
                  </span>
                  <strong className="font-semibold text-[#CB333B]">
                    {live.batchCandidatesCount} Signed Up · {live.confirmedCandidates} / {TARGET_COUPLES_CAPACITY} Confirmed
                  </strong>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-[#CB333B] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Running List of Sign-Ups */}
                <div className="rounded-xl border border-gray-100 bg-[#FAF9F6] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#53565A]/80">
                    <span>Running List of Sign-Ups</span>
                    <Link
                      href="/weekend"
                      className="font-semibold text-[#CB333B] hover:underline tabular-nums"
                    >
                      Manage all ({live.batchCandidatesCount}) →
                    </Link>
                  </div>
                  {live.batchCandidates.length === 0 ? (
                    <p className="py-2 text-center text-xs text-[#53565A]/65">
                      No sign-ups recorded for this Weekend yet.
                    </p>
                  ) : (
                    <ol className="divide-y divide-gray-200/70">
                      {live.batchCandidates.map((cand, idx) => {
                        const isPriest =
                          cand.applicantType === 'priest' ||
                          (!cand.wifeName.trim() && /^fr\.?\s/i.test(cand.husbandName.trim()));
                        const displayName = isPriest
                          ? cand.husbandName
                          : `${cand.husbandNickname || cand.husbandName} ❤️ ${cand.wifeNickname || cand.wifeName}`;
                        const feeBadge =
                          isPriest && cand.amountPaid === 0
                            ? { label: 'Sponsored Clergy', cls: 'bg-[#00A3AD]/12 text-[#007a82]' }
                            : cand.regFeeStatus === 'paid'
                              ? { label: 'Paid', cls: 'bg-emerald-50 text-emerald-700' }
                              : cand.regFeeStatus === 'partial'
                                ? { label: 'Partial', cls: 'bg-amber-50 text-amber-800' }
                                : { label: 'Signed Up', cls: 'bg-white text-[#53565A]' };

                        return (
                          <li
                            key={cand.id}
                            className="flex items-center justify-between gap-2 py-1.5 text-xs"
                          >
                            <div className="min-w-0 flex-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="truncate font-semibold text-[#53565A]">
                                <span className="mr-1.5 font-mono text-[11px] text-[#53565A]/55 tabular-nums">
                                  {idx + 1}.
                                </span>
                                {displayName}
                              </span>
                              {isPriest && (
                                <span className="inline-flex items-center rounded-full bg-[#CB333B]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#CB333B]">
                                  Priest
                                </span>
                              )}
                              <span className="truncate text-[11px] text-[#53565A]/70">
                                · {cand.homeParish || 'Diocese of Parañaque'}
                              </span>
                            </div>
                            <span
                              className={`shrink-0 rounded-full border border-gray-200/80 px-2 py-0.5 text-[10px] font-semibold ${feeBadge.cls}`}
                            >
                              {feeBadge.label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#53565A]/80 tabular-nums">
                  <span>{live.pendingPrayerPairings} pending Prayer Couple pairings</span>
                  <span aria-hidden="true" className="text-gray-300">·</span>
                  <span>
                    Admin report:{' '}
                    <strong className="font-medium text-[#53565A]">
                      {live.latestAdminReport?.status
                        ? live.latestAdminReport.status.replace(/_/g, ' ')
                        : 'ready to draft'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs font-semibold">
              <Link
                href="/weekend"
                className="inline-flex items-center gap-1.5 text-[#CB333B] hover:underline"
              >
                Open Weekend Workspace
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/weekend-admin-report"
                className="inline-flex items-center gap-1.5 text-[#53565A] hover:text-[#CB333B]"
              >
                <FileText className="h-3.5 w-3.5 text-[#F0B323]" />
                Admin &amp; Financial Reports
              </Link>
            </div>
          </div>
        );
        break;
      }

      case 'presenting_team_home':
        desktopCard = (
          <Link key={tileId} href="/team-portal" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#007a82]">Assigned Ministry</p>
                <HeartHandshake className="h-5 w-5 shrink-0 text-[#00A3AD]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#007a82] transition-colors">
                  Presenting Team Home
                </h3>
                <p className="mt-1.5 text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
                  View your assigned Weekend companions, talk schedules, and team check-ins.
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#007a82]">
              <span>Open Team Home</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'pillar_teams':
        desktopCard = (
          <div
            key={tileId}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              if ((e.target as HTMLElement)?.closest('a, button')) return;
              setActiveMobileTileId(tileId);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                if ((e.target as HTMLElement)?.closest('a, button')) return;
                e.preventDefault();
                setActiveMobileTileId(tileId);
              }
            }}
            className={`${baseTileClass} cursor-pointer md:col-span-2`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#007a82]">
                    Pillar 2 · Teams &amp; Formation
                  </p>
                  <Link
                    href="/teams"
                    className="block font-heading text-base font-medium text-[#53565A] hover:text-[#007a82] transition-colors"
                  >
                    Formation &amp; Workshopper Stewardship
                  </Link>
                </div>
                <Flame className="h-5 w-5 shrink-0 text-[#F0B323]" />
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-gray-100 pt-3 tabular-nums">
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Pre-Teams</p>
                  <p className="mt-0.5 font-heading text-xl font-semibold text-[#53565A]">
                    {live.preTeamsCount}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Workshopping</p>
                  <p className="mt-0.5 font-heading text-xl font-semibold text-[#A6780D]">
                    {live.workshoppingCount}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Active Teams</p>
                  <p className="mt-0.5 font-heading text-xl font-semibold text-[#007a82]">
                    {live.activeTeamsCount}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs font-semibold">
              <Link
                href="/teams"
                className="inline-flex items-center gap-1.5 text-[#007a82] hover:underline"
              >
                Open Teams &amp; Formation
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/library"
                className="inline-flex items-center gap-1.5 text-[#53565A] hover:text-[#007a82]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#F0B323]" />
                AO2019 Talk Outlines ({live.outlineDocsCount})
              </Link>
            </div>
          </div>
        );
        break;

      case 'pillar_community':
        desktopCard = (
          <Link
            key={tileId}
            href="/community"
            className={`${baseTileClass} md:col-span-2`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-emerald-700">
                    Pillar 3 · Community Home
                  </p>
                  <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-emerald-700 transition-colors">
                    Welcoming Graduates, Love Circles &amp; Pastoral Care
                  </h3>
                </div>
                <HeartHandshake className="h-5 w-5 shrink-0 text-emerald-700" />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 border-t border-gray-100 pt-3 text-xs tabular-nums">
                <div>
                  <p className="text-[11px] text-[#53565A]/70">New Graduates</p>
                  <p className="mt-0.5 font-semibold text-[#CB333B]">
                    {live.unbridgedGraduates} to welcome
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Love Circles</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {loveCircles.length} active
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">24-Hr Vigil</p>
                  <p className="mt-0.5 font-semibold text-[#A6780D]">
                    {live.openVigilHours} open hrs
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#53565A]/70">Jubilees &amp; Care</p>
                  <p className="mt-0.5 font-semibold text-[#53565A]">
                    {live.upcomingJubilees} · {live.activeCareAlerts} notes
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-emerald-700">
              <span>Open Community Home</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'pillar_structure': {
        const canEditSec = canEditStructurePortfolioOnHub(activeRole, 'secretariat');
        const canEditFin = canEditStructurePortfolioOnHub(activeRole, 'finance');
        const canEditGov = canEditStructurePortfolioOnHub(activeRole, 'governance');
        const canSeeVault = canAccessConfidentialVault(activeRole);

        desktopCard = (
          <div
            key={tileId}
            role="button"
            tabIndex={0}
            onClick={(e) => {
              if ((e.target as HTMLElement)?.closest('a, button')) return;
              setActiveMobileTileId(tileId);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                if ((e.target as HTMLElement)?.closest('a, button')) return;
                e.preventDefault();
                setActiveMobileTileId(tileId);
              }
            }}
            className={`${baseTileClass} cursor-pointer md:col-span-2`}
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#A6780D]">
                    Pillar 4 · Shared 3-Couple Home
                  </p>
                  <Link
                    href="/structure"
                    className="block font-heading text-base font-medium text-[#53565A] hover:text-[#CB333B] transition-colors"
                  >
                    Organizing Our Love — Structure
                  </Link>
                </div>
                <Building2 className="h-5 w-5 shrink-0 text-[#F0B323]" />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 border-t border-gray-100 pt-3 text-xs tabular-nums">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#A6780D]">
                    Secretariat {canEditSec ? '· Your Care' : '· View'}
                  </p>
                  <p className="text-[#53565A]">
                    {live.unclaimedProfilesCount} unclaimed 7-day links
                  </p>
                  <p className="text-[11px] text-[#53565A]/70 truncate">
                    {live.nextBoardMeeting ? live.nextBoardMeeting.title : 'Minutes current'}
                  </p>
                </div>

                <div className="space-y-0.5">
                  <p className="font-semibold text-emerald-700">
                    Finance {canEditFin ? '· Your Care' : '· Summary'}
                  </p>
                  <p className="text-[#53565A]">
                    {canEditFin ? formatPHP(live.netBalance) : live.treasuryHealthLabel}
                  </p>
                  <p className="text-[11px] text-[#53565A]/70">
                    {live.auditedReportsCount} audited Weekend reports
                  </p>
                </div>

                <div className="space-y-0.5">
                  <p className="font-semibold text-[#CB333B]">
                    Governance {canEditGov ? '· Your Care' : '· Status'}
                  </p>
                  <p className="text-[#53565A]">
                    {live.compliantAuditsCount}/{live.totalAuditsCount} Safe Env checks
                  </p>
                  <p className="text-[11px] text-[#53565A]/70">
                    {canSeeVault ? 'RA 10173 & Care File ready' : 'RA 10173 compliant'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs font-semibold">
              <Link
                href="/structure"
                className="inline-flex items-center gap-1.5 text-[#CB333B] hover:underline"
              >
                Open Pillar 4 Home
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/audit-log"
                className="inline-flex items-center gap-1.5 text-[#53565A] hover:text-[#007a82]"
              >
                <History className="h-3.5 w-3.5" />
                Change History
              </Link>
            </div>
          </div>
        );
        break;
      }

      case 'roster':
        desktopCard = (
          <Link key={tileId} href="/roster" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#007a82]">Diocesan Directory</p>
                <Users className="h-5 w-5 shrink-0 text-[#00A3AD]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#007a82] transition-colors">
                  Community Roster
                </h3>
                <p className="mt-2 font-heading text-2xl font-semibold text-[#53565A] tabular-nums">
                  {live.claimedProfilesCount}{' '}
                  <span className="text-sm font-normal text-[#53565A]/70">
                    / {live.totalProfiles} claimed
                  </span>
                </p>
                <p className="mt-1 text-xs font-montserrat-light text-[#53565A]/75">
                  Across {live.distinctParishes} Parañaque parishes
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#007a82]">
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" />
                Search Roster
              </span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'community_love_circle':
        desktopCard = (
          <Link key={tileId} href="/community" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-emerald-700">Community Life</p>
                <Heart className="h-5 w-5 shrink-0 text-[#CB333B]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                  Love Circles
                </h3>
                {live.myLoveCircle ? (
                  <div className="mt-2 space-y-1 text-xs text-[#53565A]/85">
                    <p className="font-semibold text-[#53565A] truncate">
                      {live.myLoveCircle.name}
                    </p>
                    <p className="font-montserrat-light line-clamp-2 text-[#53565A]/80">
                      LCDJ: {live.myLoveCircle.currentLcdjTopic}
                    </p>
                    {live.myLoveCircle.nextGatheringDate && (
                      <p className="text-[11px] text-emerald-700 tabular-nums">
                        Next gathering · {live.myLoveCircle.nextGatheringDate}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs font-montserrat-light text-[#53565A]/75">
                    {loveCircles.length} active parish Love Circles walking together.
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-emerald-700">
              <span>Explore Circles</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'scheduler': {
        const eventDateLabel = live.nextCommunityEvent?.startDatetime
          ? live.nextCommunityEvent.startDatetime.slice(0, 10)
          : nextWeekend?.startDate ?? 'Upcoming';
        const daysAway = nextWeekend ? getDaysUntilWeekend(nextWeekend.startDate) : null;
        desktopCard = (
          <Link key={tileId} href="/scheduler" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#A6780D]">Diocesan Calendar</p>
                <CalendarDays className="h-5 w-5 shrink-0 text-[#F0B323]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#A6780D] transition-colors">
                  Diocesan Scheduler
                </h3>
                <p className="mt-2 text-xs font-semibold text-[#53565A] line-clamp-2">
                  {live.nextCommunityEvent?.title ??
                    (nextWeekend
                      ? `${formatWeekendName(nextWeekend.startDate)} Weekend`
                      : 'Diocesan Gatherings')}
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-[#53565A]/75 tabular-nums">
                  <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                  <span className="truncate">
                    {eventDateLabel}
                    {live.nextCommunityEvent?.venueName
                      ? ` · ${live.nextCommunityEvent.venueName}`
                      : nextWeekend
                        ? ` · ${nextWeekend.venueName}`
                        : ''}
                  </span>
                </p>
                {daysAway !== null && daysAway >= 0 && (
                  <p className="mt-1 text-[11px] text-[#A6780D] tabular-nums">
                    Next Weekend in {daysAway} {daysAway === 1 ? 'day' : 'days'}
                  </p>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#A6780D]">
              <span>View Calendar</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;
      }

      case 'photos':
        desktopCard = (
          <Link key={tileId} href="/photos" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#53565A]/75">Shared Memories</p>
                <Camera className="h-5 w-5 shrink-0 text-[#F68D2E]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                  Photo Gallery
                </h3>
                <p className="mt-2 font-heading text-2xl font-semibold text-[#53565A] tabular-nums">
                  {eventPhotos.length}{' '}
                  <span className="text-sm font-normal text-[#53565A]/70">
                    {eventPhotos.length === 1 ? 'photo' : 'photos'}
                  </span>
                </p>
                <p className="mt-1 text-xs font-montserrat-light text-[#53565A]/75 truncate">
                  {live.latestPhoto
                    ? `Latest: ${live.latestPhoto.eventLabel}`
                    : 'Weekend class photos, Salubong & reunions'}
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#53565A] group-hover:text-[#CB333B]">
              <span>Open Albums</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;

      case 'my_profile':
        desktopCard = (
          <Link key={tileId} href="/my-profile" className={baseTileClass}>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-xs font-medium text-[#CB333B]">RA 10173 Controls</p>
                <UserCog className="h-5 w-5 shrink-0 text-[#CB333B]" />
              </div>
              <div>
                <h3 className="font-heading text-base font-medium text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                  {isClergyOrReligious ? 'My Profile & Privacy' : 'Our Profile & Privacy'}
                </h3>
                <p className="mt-2 font-heading text-2xl font-semibold text-[#53565A] tabular-nums">
                  {live.profileCompletenessPct}%{' '}
                  <span className="text-sm font-normal text-[#53565A]/70">complete</span>
                </p>
                <p className="mt-1 flex items-center gap-1 text-[11px] text-[#007a82]">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {live.hasVoluntaryPhone
                      ? 'Opt-in mobile saved · Erasure ready'
                      : 'Data minimized · Email & In-App only'}
                  </span>
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs font-semibold text-[#CB333B]">
              <span>Manage Profile</span>
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        );
        break;
    }

    return (
      <div
        key={tileId}
        className={
          tileId === 'zet_shepherd' ||
          tileId === 'pillar_weekend' ||
          tileId === 'pillar_teams' ||
          tileId === 'pillar_community' ||
          tileId === 'pillar_structure'
            ? 'h-full min-w-0 md:col-span-2'
            : 'h-full min-w-0'
        }
      >
        {mobileLauncher}
        {desktopCard}
      </div>
    );
  };

  const activeMobileTileMeta = activeMobileTileId
    ? getSpokeTileMeta(activeMobileTileId)
    : null;

  // Member-tier roles (Presenting Team, Discerned Pre-Team, Encountered Member)
  // render the Unified 3-Tier Member Portal across all 4 responsive screen modes.
  if (activeRole === 'presenting_team' || activeRole === 'encountered_member') {
    return <UnifiedMemberPortalView />;
  }

  return (
    <div className="min-w-0 space-y-2.5 sm:space-y-5 lg:space-y-6">
      {/* ================================================================= */}
      {/* TOP FULL-WIDTH ORIGINAL WEEKEND BANNER                            */}
      {/* ================================================================= */}
      {myOriginalWeekend && (
        <OriginalWeekendBanner
          originalWeekend={myOriginalWeekend}
          profile={myProfile}
          onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
        />
      )}

      {/* ================================================================= */}
      {/* A. TOP HERO ROW (1 col on mobile/tablet/narrow sidebar, 7/5 xl)   */}
      {/* Left Column (Role Welcome) + Right 10/10 DQ Card                  */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 items-start gap-2.5 sm:gap-4 lg:gap-6 xl:grid-cols-12">
        {/* Left Hero Column: Role Welcome Card (minimalist bordered widget on phone/tablet, inline on desktop) */}
        <div className="flex min-w-0 flex-col gap-4 xl:col-span-7">
          <AdaptiveWidgetCard
            title={`welcome, ${myProfile?.displayName ?? roleMeta.shortLabel}`}
            category={`WWME DOP · ${roleMeta.shortLabel}`}
            subtitle="Tap for your role snapshot, quick links, and diocesan pulse"
            icon={<Heart className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent="gold"
            metrics={[
              ...(nextWeekend
                ? [
                    {
                      value: `${getDaysUntilWeekend(nextWeekend.startDate)}d`,
                      label: formatWeekendName(nextWeekend.startDate),
                      tone: 'red' as const,
                    },
                  ]
                : []),
              {
                value: `${live.confirmedCandidates}/${TARGET_COUPLES_CAPACITY}`,
                label: 'Confirmed',
                tone: 'teal',
              },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="rounded-3xl border border-gray-200/85 bg-white shadow-none"
          >
            <section
              aria-label="Role Welcome and Snapshot"
              className="min-w-0 overflow-hidden p-4 sm:p-6"
            >
              {renderRoleWelcomeSummary()}
            </section>
          </AdaptiveWidgetCard>
        </div>

        {/* Right Hero Column: Fixed 10/10 Dialogue Question Generator */}
        <section
          aria-label="Daily 10/10 Dialogue Question Generator"
          className="min-w-0 xl:col-span-5"
        >
          <DailyDialogueGeneratorCard myProfile={myProfile} />
        </section>
      </div>

      {/* ================================================================= */}
      {/* B & C. UNIVERSAL SUSTAIN CARD + ROLE-SCOPED BENTO SPOKE GRID      */}
      {/* ================================================================= */}
      <div className="grid grid-cols-1 gap-3 md:gap-4 md:grid-cols-2 xl:grid-cols-4 lg:gap-6">
        <div className="h-full min-w-0 md:col-span-2">
          <SustainWeekendCard profile={myProfile} bentoMode />
        </div>
        {permittedTileIds.map((tileId) => renderSpokeTile(tileId))}
      </div>

      {/* ================================================================= */}
      {/* D. PAST WEEKENDS ARCHIVE (GRID / LIST VIEW TOGGLE)                */}
      {/* ================================================================= */}
      <PastWeekendsDirectory
        canEdit={canEditWeekend}
        onSelectWeekend={(id) => setDetailWeekendId(id)}
      />

      {/* Mobile "Quick Glance" Modal for Hub Spoke Launchers */}
      <MobileQuickGlanceModal
        open={Boolean(activeMobileTileMeta)}
        onOpenChange={(open) => {
          if (!open) setActiveMobileTileId(null);
        }}
        title={activeMobileTileMeta?.mobileTitle ?? ''}
        category={activeMobileTileMeta?.category}
        icon={activeMobileTileMeta?.icon}
        iconContainerClass={activeMobileTileMeta?.iconContainerClass}
        primaryHref={activeMobileTileMeta?.primaryHref}
        primaryCtaLabel={activeMobileTileMeta?.primaryCtaLabel}
        secondaryHref={activeMobileTileMeta?.secondaryHref}
        secondaryCtaLabel={activeMobileTileMeta?.secondaryCtaLabel}
      >
        {activeMobileTileMeta?.body}
      </MobileQuickGlanceModal>

      {/* Original Weekend Detail Pop-Up (standardized top-right X, Esc & backdrop dismissible) */}
      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={canEditWeekend}
        onClose={() => setDetailWeekendId(null)}
      />
    </div>
  );
}
