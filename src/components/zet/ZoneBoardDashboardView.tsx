'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Building2,
  CalendarHeart,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Church,
  ClipboardCheck,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  FileSpreadsheet,
  Heart,
  HeartHandshake,
  History,
  KeyRound,
  Mail,
  Pencil,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
  Trash2,
  UserMinus,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { AssignBoardModal } from '@/components/zet/AssignBoardModal';
import { BoardNotificationSettingsCard } from '@/components/zet/BoardNotificationSettingsCard';
import { FinanceProofRetentionPanel } from '@/components/structure/FinanceProofRetentionPanel';
import { CloudReadinessCard } from '@/components/zet/CloudReadinessCard';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { PillarFlaggedEffortsStrip } from '@/components/sustain/PillarFlaggedEffortsStrip';
import { isMandateCurrentlyActive } from '@/lib/leadership-seed';
import {
  ZONE_BOARD_PORTFOLIOS,
  getZoneBoardPortfolioMeta,
} from '@/lib/zone-board';
import { filterWeekendGiftsForRole } from '@/lib/sustain-weekend-sync';
import { sanitizeLegacyPiiInFirestore } from '@/lib/firebase-sync';
import {
  cn,
  formatProfileDirectoryName,
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import type { BoardInvitation, ZoneBoardRole } from '@/types/communio';

interface ParishOutreachLog {
  id: string;
  parish: string;
  kind: 'Pulpit Witness' | 'Priest Visit' | 'Parish Contact Check-In';
  date: string;
  notes: string;
}

const INITIAL_PARISH_OUTREACH: ParishOutreachLog[] = [
  {
    id: 'po-1',
    parish: 'St. Andrew Cathedral Parish, Parañaque',
    kind: 'Pulpit Witness',
    date: '2026-02-22',
    notes: 'Couples shared 3-minute Sunday witness after three morning Masses; 4 couples inquired.',
  },
  {
    id: 'po-2',
    parish: 'Presentation of the Child Jesus Parish, BF Homes',
    kind: 'Priest Visit',
    date: '2026-03-08',
    notes: 'Courtesy coffee & prayer with Fr. Marco regarding clergy Weekend invitation.',
  },
  {
    id: 'po-3',
    parish: 'San Antonio de Padua Parish, Parañaque',
    kind: 'Parish Contact Check-In',
    date: '2026-03-19',
    notes: 'Parish Contact Couple welcomed two newly encountered families into their Love Circle.',
  },
];

export function ZoneBoardDashboardView() {
  const { isZET, role } = usePermissions();
  const boardPerms = useEntityPermissions('board_portfolio');
  const [activePortfolioRole, setActivePortfolioRole] = useUrlModalState('board_portfolio');

  // Store state across all Four Pillars (read-only pulse + ZET stewardship tools)
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const boardInvitations = useCommunioStore((s) => s.boardInvitations);
  const rescindBoardInvitation = useCommunioStore((s) => s.rescindBoardInvitation);
  const relieveBoardMember = useCommunioStore((s) => s.relieveBoardMember);
  const sanitizeLegacyPiiRecords = useCommunioStore((s) => s.sanitizeLegacyPiiRecords);
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const pastoralCareNotes = useCommunioStore((s) => s.pastoralCareNotes);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const satelliteUnits = useCommunioStore((s) => s.satelliteUnits);
  const candidateReferrals = useCommunioStore((s) => s.candidateReferrals);
  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const weekendGifts = useCommunioStore((s) => s.weekendGifts);

  const pendingApprovalsTotal = useMemo(
    () =>
      pillarSubmissions.filter((s) => s.status === 'pending').length +
      boardAccountClaims.filter((c) => c.status === 'pending').length,
    [pillarSubmissions, boardAccountClaims]
  );

  const pendingAnonymousGiftsForZet = useMemo(
    () =>
      isZET
        ? filterWeekendGiftsForRole(weekendGifts ?? [], role).filter(
            (g) => g.isAnonymous && g.status === 'pledged'
          ).length
        : 0,
    [isZET, weekendGifts, role]
  );

  // ZET Ecclesial Heart & Unity check-in state
  const [zetPrayerDate, setZetPrayerDate] = useState('2026-03-29');
  const [zetPrayerNote, setZetPrayerNote] = useState(
    'Evening prayer, 10/10 sharing, and unhurried meal together (ZET Couple + ZET Priest)'
  );
  const [editingPrayerModal, setEditingPrayerModal] = useState(false);

  // Outreach / Priest Visits log
  const [parishOutreach, setParishOutreach] =
    useState<ParishOutreachLog[]>(INITIAL_PARISH_OUTREACH);
  const [outreachModalOpen, setOutreachModalOpen] = useState(false);
  const [outreachParish, setOutreachParish] = useState('');
  const [outreachKind, setOutreachKind] =
    useState<ParishOutreachLog['kind']>('Priest Visit');
  const [outreachDate, setOutreachDate] = useState('2026-03-22');
  const [outreachNotes, setOutreachNotes] = useState('');

  // Collapsible Stewardship Tools Drawer (collapsed by default for calm daily nourishment)
  const [stewardshipOpen, setStewardshipOpen] = useState(false);

  // Existing Zone Board Admin states
  const [assignRole, setAssignRole] = useState<ZoneBoardRole | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    message: string;
    acceptUrl?: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sanitizingLegacy, setSanitizingLegacy] = useState(false);
  const [sanitizeSummary, setSanitizeSummary] = useState<{
    sanitizedCount: number;
    phonesRemoved: number;
    addressesRemoved: number;
    firestoreCount: number;
  } | null>(null);

  const activeZetCoupleName =
    ecclesialMandates.find(
      (m) => m.position === 'zet_couple' && isMandateCurrentlyActive(m)
    )?.leaderDisplayName || 'Jonathan ❤️ Eden Catalla';
  const activeZetPriestName =
    ecclesialMandates.find(
      (m) => m.position === 'zet_priest' && isMandateCurrentlyActive(m)
    )?.leaderDisplayName || 'Fr. Edgar Moron';

  const selectedPortfolio =
    ZONE_BOARD_PORTFOLIOS.find((pf) => pf.role === activePortfolioRole) ?? null;

  const findPortfolioHolder = (boardRole: ZoneBoardRole) => {
    const direct = communityProfiles.find((p) => p.activeBoardRole === boardRole);
    if (direct) return direct;
    if (boardRole === 'zet_priest') {
      const activeMandate = ecclesialMandates.find(
        (m) => m.position === 'zet_priest' && isMandateCurrentlyActive(m)
      );
      if (activeMandate) {
        return communityProfiles.find(
          (p) =>
            p.id === activeMandate.profileId ||
            p.displayName.toLowerCase() ===
              activeMandate.leaderDisplayName.toLowerCase()
        );
      }
    }
    return undefined;
  };

  // Shepherd's Glance & Growth Calculations
  const pulse = useMemo(() => {
    const nextWeekend = getNextUpcomingWeekend(weekends) ?? weekends[0] ?? null;
    const daysToNextWeekend = nextWeekend ? getDaysUntilWeekend(nextWeekend.startDate) : null;
    const nextWeekendCandidates = nextWeekend
      ? candidates.filter((c) => c.weekendId === nextWeekend.id)
      : [];
    const confirmedNextWeekend = nextWeekendCandidates.filter(
      (c) =>
        c.pipelineStage === 'confirmed' ||
        c.pipelineStage === 'deposit_paid' ||
        c.pipelineStage === 'room_assigned' ||
        c.pipelineStage === 'ready'
    ).length;
    const p1ThresholdAlert =
      nextWeekend !== null &&
      ((confirmedNextWeekend > 0 && confirmedNextWeekend < 5) ||
        (daysToNextWeekend !== null && daysToNextWeekend <= 21 && daysToNextWeekend >= 0));

    // Pillar 2
    const activeTeams = communityProfiles.filter((p) => p.memberStatus === 'presenter');
    const activeWorkshopping =
      rookieWeekendRecords.filter(
        (r) => r.evaluationStatus === 'assigned' || r.evaluationStatus === 'in_progress'
      ).length + deeperWeekendParticipants.length;
    const teamsNeedingRecharge = communityProfiles.filter(
      (p) => p.memberStatus === 'presenter' && !p.isClaimed
    ).length;

    // Pillar 3
    const welcomedInCircles = weekendGraduates.filter(
      (g) => g.bridgeStatus === 'in_love_circle' || g.reunionAttended
    ).length;
    const welcomeRatePct =
      weekendGraduates.length > 0
        ? Math.round((welcomedInCircles / weekendGraduates.length) * 100)
        : 100;
    const activeVigilSlots = nextWeekend
      ? prayerVigilSlots.filter((s) => s.weekendId === nextWeekend.id)
      : prayerVigilSlots;
    const vigilCoveredCount = activeVigilSlots.filter((s) =>
      Boolean(s.volunteerCouple?.trim())
    ).length;
    const salubongCount = nextWeekend
      ? sundayCommunityRsvps.filter((r) => r.weekendId === nextWeekend.id).length
      : sundayCommunityRsvps.length;
    const urgentPastoralCare = pastoralCareNotes.filter(
      (n) => !n.isResolved && (n.category === 'illness' || n.category === 'bereavement')
    );

    // Pillar 4
    const pendingFinanceAudits = weekendFinancialReports.filter(
      (r) => r.status === 'submitted' || r.status === 'certified_by_team'
    ).length;
    const pendingZetApprovals = pillarSubmissions.filter((s) => s.status === 'pending').length;
    const overdueGovernanceAudits = safeguardingAudits.filter((a) => !a.isCompliant).length;
    const nextBoardMeeting = [...boardMeetings].sort((a, b) =>
      b.meetingDate.localeCompare(a.meetingDate)
    )[0] ?? null;

    // Growth & Outreach
    const parishSet = new Set(
      communityProfiles.map((p) => p.homeParish?.trim()).filter(Boolean)
    );
    const activeContactParishes = parishSet.size;
    const activeReferrals = candidateReferrals.length;
    const activeLoveCirclesCount = loveCircles.length;

    return {
      nextWeekend,
      daysToNextWeekend,
      nextWeekendCandidates,
      confirmedNextWeekend,
      p1ThresholdAlert,
      activeTeamsCount: activeTeams.length,
      activeWorkshopping,
      teamsNeedingRecharge,
      welcomedInCircles,
      welcomeRatePct,
      vigilCoveredCount,
      vigilTotalCount: activeVigilSlots.length,
      salubongCount,
      urgentPastoralCare,
      pendingFinanceAudits,
      pendingZetApprovals,
      overdueGovernanceAudits,
      nextBoardMeeting,
      activeContactParishes,
      activeReferrals,
      activeLoveCirclesCount,
    };
  }, [
    weekends,
    candidates,
    communityProfiles,
    rookieWeekendRecords,
    deeperWeekendParticipants,
    weekendGraduates,
    prayerVigilSlots,
    sundayCommunityRsvps,
    pastoralCareNotes,
    weekendFinancialReports,
    pillarSubmissions,
    safeguardingAudits,
    boardMeetings,
    candidateReferrals,
    loveCircles,
  ]);

  const occupiedCount = ZONE_BOARD_PORTFOLIOS.filter((pf) =>
    Boolean(findPortfolioHolder(pf.role))
  ).length;
  const pendingInvites = boardInvitations.filter((inv) => inv.status === 'pending');
  const vacantCount = ZONE_BOARD_PORTFOLIOS.length - occupiedCount;
  const recentResponses = boardInvitations.filter(
    (inv) => inv.status === 'accepted' || inv.status === 'declined'
  );

  const copyLink = async (url: string, key: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleResendEmail = async (inv: BoardInvitation) => {
    const meta = getZoneBoardPortfolioMeta(inv.role);
    try {
      const res = await fetch('/api/invites/board', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: inv.coupleEmail,
          coupleName: inv.coupleDisplayName,
          roleLabel: meta.label,
          customMessage: inv.customMessage,
          invitedBy: inv.invitedBy,
          invitationToken: inv.invitationToken,
        }),
      });
      const data = (await res.json()) as { note?: string; acceptUrl?: string };
      setFeedbackBanner({
        message:
          data.note || `Invitation re-dispatched for ${inv.coupleDisplayName}.`,
        acceptUrl: data.acceptUrl || inv.acceptUrl,
      });
    } catch {
      setFeedbackBanner({
        message: `Direct acceptance link ready for ${inv.coupleDisplayName}.`,
        acceptUrl: inv.acceptUrl,
      });
    }
  };

  const handleSanitizeLegacyPii = async () => {
    setSanitizingLegacy(true);
    setSanitizeSummary(null);
    try {
      const localRes = sanitizeLegacyPiiRecords();
      const fsRes = await sanitizeLegacyPiiInFirestore(communityProfiles.map((p) => p.id));
      let apiRes = { sanitizedCount: 0, phonesRemoved: 0, addressesRemoved: 0 };
      try {
        const resp = await fetch('/api/zet/sanitize-legacy-pii', { method: 'POST' });
        if (resp.ok) {
          const json = (await resp.json()) as Partial<typeof apiRes>;
          apiRes = {
            sanitizedCount: Number(json.sanitizedCount ?? 0),
            phonesRemoved: Number(json.phonesRemoved ?? 0),
            addressesRemoved: Number(json.addressesRemoved ?? 0),
          };
        }
      } catch {
        // Offline fallback
      }
      setSanitizeSummary({
        sanitizedCount: localRes.sanitizedCount + apiRes.sanitizedCount,
        phonesRemoved:
          localRes.phonesRemoved + fsRes.phonesRemoved + apiRes.phonesRemoved,
        addressesRemoved:
          localRes.addressesRemoved + fsRes.addressesRemoved + apiRes.addressesRemoved,
        firestoreCount: fsRes.sanitizedCount,
      });
    } finally {
      setSanitizingLegacy(false);
    }
  };

  const handleAddOutreach = (e: FormEvent) => {
    e.preventDefault();
    if (!outreachParish.trim()) return;
    setParishOutreach((prev) => [
      {
        id: `po-${Date.now()}`,
        parish: outreachParish.trim(),
        kind: outreachKind,
        date: outreachDate,
        notes: outreachNotes.trim(),
      },
      ...prev,
    ]);
    setOutreachParish('');
    setOutreachNotes('');
    setOutreachModalOpen(false);
  };

  const isPriestView = role === 'zet_priest';

  return (
    <div className="space-y-8">
      {/* =================================================================== */}
      {/* 1. TOP — NOURISH FIRST (<RoleDashboardHero /> + Ecclesial Heart)    */}
      {/* =================================================================== */}
      <RoleDashboardHero
        ariaLabel="ZET Shepherd Dashboard Hero"
        heroGridClassName="p1-hero-grid"
        sustainBorderedWidget
        leftSlot={
          <AdaptiveWidgetCard
            title="zet approvals & confidential gifts"
            category="Zone Ecclesial Team · Nourish First"
            subtitle={`Ecclesial Heart · Next Prayer Check-In ${zetPrayerDate}`}
            icon={<Crown className="h-5 w-5" />}
            iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
            accent="gold"
            metrics={[
              {
                value: pendingApprovalsTotal,
                label: 'Approvals',
                tone: pendingApprovalsTotal > 0 ? 'red' : 'emerald',
              },
              ...(isZET
                ? [
                    {
                      value: pendingAnonymousGiftsForZet,
                      label: 'ZET Gifts',
                      tone: 'gold' as const,
                    },
                  ]
                : []),
              { value: zetPrayerDate, label: 'Prayer', tone: 'teal' },
            ]}
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <div className="rounded-2xl border border-[#F0B323]/45 bg-gradient-to-br from-[#FFFDF7] via-white to-[#FFF8F8] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                  <Crown className="h-3.5 w-3.5 text-[#F0B323]" />
                  Zone Ecclesial Team · Ecclesial Heart &amp; Approvals
                </p>
                <h1 className="font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                  ecclesial heart &amp; unity
                </h1>
              </div>
              {isZET && (
                <Link
                  href="/zet-approvals"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#CB333B]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#FFF5F5]"
                >
                  ZET Approvals ({pendingApprovalsTotal}) →
                </Link>
              )}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs leading-relaxed text-[#53565A]/85">
                {isPriestView
                  ? 'Before tending to diocesan plans, pause with the Lord and guard your priestly heart and unity with our ZET Couple. Our community is nourished first by the love we live.'
                  : 'Before tending to diocesan plans, pause and guard your own marriage and your unity with our ZET Priest. Every pillar flows from the love you nurture at home.'}
              </p>
            </div>

            {/* Active Ecclesial Team Pair */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CB333B]/25 bg-[#FFF7F7] px-3 py-1 font-semibold text-[#8A1C22]">
                <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                ZET Couple: {activeZetCoupleName}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 font-semibold text-[#53565A]">
                <Church className="h-3.5 w-3.5 text-[#F0B323]" />
                ZET Priest: {activeZetPriestName}
              </span>
            </div>

            {/* Next ZET Prayer Check-In & Upcoming Zone Board Meeting */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#F0B323]/50 bg-white p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold text-[#85620A]">
                    Next ZET Prayer &amp; Check-In
                  </p>
                  {isZET && (
                    <button
                      type="button"
                      onClick={() => setEditingPrayerModal(true)}
                      className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold text-[#CB333B] hover:underline"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  )}
                </div>
                <p className="font-heading text-base font-bold text-[#53565A] tabular-nums">
                  {zetPrayerDate}
                </p>
                <p className="text-[11px] leading-snug text-[#53565A]/75">{zetPrayerNote}</p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-1">
                <p className="text-[11px] font-semibold text-[#53565A]/75">
                  Upcoming Zone Board Gathering
                </p>
                <p className="font-heading text-base font-bold text-[#53565A] tabular-nums">
                  {pulse.nextBoardMeeting?.meetingDate || 'Scheduled soon'}
                </p>
                <p className="text-[11px] leading-snug text-[#53565A]/75">
                  {pulse.nextBoardMeeting
                    ? `${pulse.nextBoardMeeting.title} · ${pulse.nextBoardMeeting.venue}`
                    : 'Potluck fellowship & Four-Pillar discernment'}
                </p>
              </div>
            </div>
          </div>
          </AdaptiveWidgetCard>
        }
      />

      {/* Flagged Sustaining Efforts & Strictly ZET-Only Anonymous Gifts Inbox */}
      <PillarFlaggedEffortsStrip pillar="zet" />

      {/* =================================================================== */}
      {/* 2. MIDDLE — "SHEPHERD'S GLANCE" (4 CALM PILLAR CARDS)               */}
      {/* =================================================================== */}
      <AdaptiveWidgetCard
        title="how the four pillars are walking right now"
        category="Shepherd's Glance · Diocese of Parañaque"
        subtitle="A calm, loving overview of each pillar across our Diocese"
        icon={<Crown className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[{ value: 4, label: 'Pillars Active', tone: 'red' }]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      <section aria-label="Shepherd's Glance across the Four Pillars" className="space-y-4 p-4 lg:p-0">
        <div className="space-y-0.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
            Shepherd&apos;s Glance · Diocese of Parañaque
          </p>
          <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
            how the four pillars are walking right now
          </h2>
          <p className="text-xs text-[#53565A]/75">
            A calm, loving overview of each pillar—gentle nudges appear only when a couple,
            Weekend, or sign-off needs your shepherd&apos;s encouragement.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {/* Pillar 1: The Weekend */}
          <Link
            href="/weekend"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#CB333B]/50 hover:shadow-md"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-[#CB333B]" />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#CB333B]">
                  <CalendarHeart className="h-4 w-4" />
                  Pillar 1 · The Weekend
                </span>
                {pulse.p1ThresholdAlert && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                    <AlertCircle className="h-3 w-3" />
                    Gentle check
                  </span>
                )}
              </div>

              <div>
                <p className="font-heading text-base font-bold text-[#53565A]">
                  {pulse.nextWeekend
                    ? formatWeekendName(pulse.nextWeekend.startDate)
                    : 'Next Weekend'}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70 truncate">
                  {pulse.nextWeekend?.venueName || 'Venue TBA'} ·{' '}
                  {pulse.nextWeekend?.startDate || 'Date TBA'}
                </p>
              </div>

              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[#53565A]/75">Signed up / Target</span>
                  <span className="font-heading font-bold text-[#53565A] tabular-nums">
                    {pulse.confirmedNextWeekend} / 15
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className="h-full rounded-full bg-[#CB333B]"
                    style={{
                      width: `${Math.min(100, Math.round((pulse.confirmedNextWeekend / 15) * 100))}%`,
                    }}
                  />
                </div>
                {pulse.nextWeekendCandidates.length > 0 && (
                  <ol className="divide-y divide-gray-200/70 pt-1">
                    {pulse.nextWeekendCandidates.map((cand, idx) => {
                      const isPriest =
                        cand.applicantType === 'priest' ||
                        (!cand.wifeName.trim() && /^fr\.?\s/i.test(cand.husbandName.trim()));
                      const label = isPriest
                        ? cand.husbandName
                        : `${cand.husbandNickname || cand.husbandName} ❤️ ${cand.wifeNickname || cand.wifeName}`;
                      return (
                        <li
                          key={cand.id}
                          className="flex items-center justify-between gap-1.5 py-1 text-[11px]"
                        >
                          <span className="truncate font-medium text-[#53565A]">
                            <span className="mr-1 font-mono text-[10px] text-[#53565A]/55 tabular-nums">
                              {idx + 1}.
                            </span>
                            {label}
                          </span>
                          {isPriest && (
                            <span className="shrink-0 rounded-full bg-[#CB333B]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#CB333B]">
                              Priest
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] font-semibold text-[#53565A]/75 group-hover:text-[#CB333B]">
              <span>Open Pillar 1 Home</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>

          {/* Pillar 2: Teams */}
          <Link
            href="/teams"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-[#00A3AD]/60 hover:shadow-md"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-[#00A3AD]" />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#007a82]">
                  <Users className="h-4 w-4" />
                  Pillar 2 · Teams
                </span>
                {pulse.teamsNeedingRecharge > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFFDF7] border border-[#F0B323]/60 px-2 py-0.5 text-[10px] font-semibold text-[#85620A]">
                    Warm recharge
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
                  <p className="font-heading text-xl font-bold text-[#007a82] tabular-nums">
                    {pulse.activeTeamsCount}
                  </p>
                  <p className="text-[10px] text-[#53565A]/75">Active Teams</p>
                </div>
                <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
                  <p className="font-heading text-xl font-bold text-[#53565A] tabular-nums">
                    {pulse.activeWorkshopping}
                  </p>
                  <p className="text-[10px] text-[#53565A]/75">Deeper / Workshop</p>
                </div>
              </div>

              <p className="rounded-xl border border-gray-100 bg-[#FAFAF8] px-3 py-2 text-[11px] text-[#53565A]/80">
                {pulse.teamsNeedingRecharge > 0
                  ? `${pulse.teamsNeedingRecharge} presenting team${pulse.teamsNeedingRecharge === 1 ? '' : 's'} could enjoy a warm ZET check-in or enrichment invitation.`
                  : 'All presenting couples & priests are actively connected and nourished.'}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] font-semibold text-[#53565A]/75 group-hover:text-[#007a82]">
              <span>Open Pillar 2 Home</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>

          {/* Pillar 3: Community */}
          <Link
            href="/community"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-md"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-emerald-600" />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <HeartHandshake className="h-4 w-4" />
                  Pillar 3 · Community
                </span>
                {pulse.urgentPastoralCare.length > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF7F7] border border-[#CB333B]/30 px-2 py-0.5 text-[10px] font-semibold text-[#8A1C22]">
                    <PhoneCall className="h-3 w-3" />
                    Pastoral care
                  </span>
                )}
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#53565A]/75">Love Circle welcome rate</span>
                  <span className="font-heading font-bold text-emerald-700 tabular-nums">
                    {pulse.welcomeRatePct}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#53565A]/75">Vigil &amp; Salubong</span>
                  <span className="font-semibold text-[#53565A] tabular-nums">
                    {pulse.vigilCoveredCount}/{pulse.vigilTotalCount} hrs · {pulse.salubongCount}{' '}
                    RSVPs
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] px-3 py-2 text-[11px] text-[#53565A]/85">
                {pulse.urgentPastoralCare.length > 0 ? (
                  <span>
                    <strong>ZET call would encourage:</strong>{' '}
                    {pulse.urgentPastoralCare[0].memberDisplayName} (
                    {pulse.urgentPastoralCare[0].category})
                    {pulse.urgentPastoralCare.length > 1
                      ? ` + ${pulse.urgentPastoralCare.length - 1} more`
                      : ''}
                  </span>
                ) : (
                  <span>No urgent illness or bereavement care notes pending right now.</span>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] font-semibold text-[#53565A]/75 group-hover:text-emerald-700">
              <span>Open Pillar 3 Home</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>

          {/* Pillar 4: Structure (3 Status Indicators) */}
          <Link
            href="/structure"
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-amber-500/60 hover:shadow-md"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-amber-600" />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                  <Building2 className="h-4 w-4" />
                  Pillar 4 · Structure
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-[#FAFAF8] px-2.5 py-1.5">
                  <span className="font-medium text-[#53565A]">Secretariat</span>
                  <span
                    className={cn(
                      'text-[11px] font-semibold',
                      pulse.pendingZetApprovals > 0 ? 'text-amber-800' : 'text-emerald-700'
                    )}
                  >
                    {pulse.pendingZetApprovals > 0
                      ? `${pulse.pendingZetApprovals} ZET sign-off`
                      : 'Steady'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-[#FAFAF8] px-2.5 py-1.5">
                  <span className="font-medium text-[#53565A]">Finance</span>
                  <span
                    className={cn(
                      'text-[11px] font-semibold',
                      pulse.pendingFinanceAudits > 0 ? 'text-amber-800' : 'text-emerald-700'
                    )}
                  >
                    {pulse.pendingFinanceAudits > 0
                      ? `${pulse.pendingFinanceAudits} audit due`
                      : 'Balanced'}
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-[#FAFAF8] px-2.5 py-1.5">
                  <span className="font-medium text-[#53565A]">Governance &amp; Care</span>
                  <span
                    className={cn(
                      'text-[11px] font-semibold',
                      pulse.overdueGovernanceAudits > 0 ? 'text-amber-800' : 'text-emerald-700'
                    )}
                  >
                    {pulse.overdueGovernanceAudits > 0
                      ? `${pulse.overdueGovernanceAudits} review`
                      : 'Current'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-[11px] font-semibold text-[#53565A]/75 group-hover:text-amber-800">
              <span>Open Pillar 4 Home</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        </div>
      </section>
      </AdaptiveWidgetCard>

      {/* =================================================================== */}
      {/* 3. GROWTH & OUTREACH — "HOW OUR COMMUNITY IS GROWING"               */}
      {/* =================================================================== */}
      <AdaptiveWidgetCard
        title="how our community is growing"
        category="Growth & Mission Outreach"
        subtitle="Parish presence, priest friendships, satellite accompaniment, and NET story"
        icon={<Sprout className="h-5 w-5" />}
        iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
        accent="teal"
        metrics={[{ value: satelliteUnits.length, label: 'Satellites', tone: 'teal' }]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      <section aria-label="How Our Community Is Growing" className="space-y-4 p-4 lg:p-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
              Growth &amp; Mission Outreach
            </p>
            <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
              how our community is growing
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Celebrating parish presence, priest friendships, satellite accompaniment, inviting
              momentum, and our twice-yearly story shared with the National Ecclesial Team.
            </p>
          </div>
          {isZET && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setOutreachModalOpen(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              Log Parish / Priest Visit
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Card A: Parish Presence & Priest Relationships */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <Church className="h-4 w-4 text-[#CB333B]" />
                  Parish Presence &amp; Priest Relationships
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75 tabular-nums">
                  {pulse.activeContactParishes} parishes connected across Parañaque, Las Piñas
                  &amp; Muntinlupa
                </p>
              </div>
              <span className="rounded-full bg-[#FFF7F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#CB333B] tabular-nums">
                {parishOutreach.length} recent touchpoints
              </span>
            </div>

            <div className="space-y-2">
              {parishOutreach.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[#53565A]">{item.parish}</p>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82] border border-gray-200">
                      {item.kind}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#53565A]/80">{item.notes}</p>
                  <p className="mt-1 font-mono text-[10px] text-[#53565A]/60 tabular-nums">
                    {item.date}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Card B: Satellites & Expansion */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <Sprout className="h-4 w-4 text-emerald-700" />
                  Satellites &amp; Mission Expansion
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75">
                  Neighboring dioceses and parishes gently accompanied by our Zone Ecclesial Team.
                </p>
              </div>
              <Link
                href="/structure"
                className="text-xs font-semibold text-[#007a82] hover:underline"
              >
                Manage →
              </Link>
            </div>

            {satelliteUnits.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-xs text-[#53565A]/70">
                Mentored satellite units will appear here as mission territories grow.
              </p>
            ) : (
              <div className="space-y-2">
                {satelliteUnits.slice(0, 3).map((sat) => (
                  <div
                    key={sat.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#53565A]">{sat.unitName}</p>
                      <p className="mt-0.5 text-[11px] text-[#53565A]/75">
                        {sat.motherZone} · Lead: {sat.coordinatingCoupleName}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-emerald-800 border border-emerald-200">
                      {sat.status.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card C: Inviting Momentum */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <Sparkles className="h-4 w-4 text-[#F0B323]" />
                  Inviting Momentum
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75">
                  Celebrating couples and priests lovingly invited by members across our community.
                </p>
              </div>
              <span className="rounded-full bg-[#FFFDF7] border border-[#F0B323]/60 px-2.5 py-0.5 text-xs font-bold text-[#85620A] tabular-nums">
                {pulse.activeReferrals} referral{pulse.activeReferrals === 1 ? '' : 's'}
              </span>
            </div>

            {candidateReferrals.length === 0 ? (
              <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A]/75">
                Every &ldquo;Invite a Couple or Priest&rdquo; referral submitted by encountered
                members is celebrated here so ZET can affirm our inviters.
              </p>
            ) : (
              <div className="space-y-1.5">
                {candidateReferrals.slice(0, 3).map((ref) => (
                  <div
                    key={ref.id}
                    className="flex items-center justify-between rounded-xl border border-gray-100 bg-[#FAFAF8] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#53565A]">
                        {ref.prospectType === 'couple'
                          ? [ref.husbandName, ref.wifeName].filter(Boolean).join(' & ') ||
                            'Invited Couple'
                          : ref.clergyName || 'Invited Priest / Religious'}
                      </p>
                      <p className="text-[11px] text-[#53565A]/70">
                        Invited by {ref.referringName}
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold capitalize text-[#53565A] border border-gray-200">
                      {ref.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card D: Semiannual NET Report Readiness */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <FileSpreadsheet className="h-4 w-4 text-[#00A3AD]" />
                  Semiannual NET Report Readiness
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75">
                  Live highlights from all four pillars ready for our twice-yearly report to the
                  National Ecclesial Team.
                </p>
              </div>
              <Link
                href="/structure"
                className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-[#FAFAF8] px-3 py-1.5 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
              >
                Compile Report
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-center text-xs">
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
                <p className="font-heading text-lg font-bold text-[#CB333B] tabular-nums">
                  {weekends.length}
                </p>
                <p className="text-[10px] text-[#53565A]/70">Weekends</p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
                <p className="font-heading text-lg font-bold text-[#007a82] tabular-nums">
                  {pulse.activeTeamsCount}
                </p>
                <p className="text-[10px] text-[#53565A]/70">Active Teams</p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
                <p className="font-heading text-lg font-bold text-emerald-700 tabular-nums">
                  {pulse.activeLoveCirclesCount}
                </p>
                <p className="text-[10px] text-[#53565A]/70">Love Circles</p>
              </div>
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-2.5">
                <p className="font-heading text-lg font-bold text-amber-800 tabular-nums">
                  {satelliteUnits.length}
                </p>
                <p className="text-[10px] text-[#53565A]/70">Satellites</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      </AdaptiveWidgetCard>

      {/* =================================================================== */}
      {/* 4. COLLAPSIBLE "STEWARDSHIP TOOLS" DRAWER (Heavy Admin Tucked Away) */}
      {/* =================================================================== */}
      <AdaptiveWidgetCard
        title="stewardship tools & zone board"
        category="Zone Ecclesial Team · Stewardship"
        subtitle="ZET approvals, Board seats, Claim Links, Audit Logs & PII tools"
        icon={<Wrench className="h-5 w-5" />}
        iconContainerClass="bg-[#53565A] text-[#F0B323]"
        accent="gold"
        metrics={[
          { value: `${occupiedCount}/${ZONE_BOARD_PORTFOLIOS.length}`, label: 'Board Seats', tone: 'gold' },
          { value: 'ZET', label: 'Tools', tone: 'teal' },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      {({ isInModal }) => (
      <section
        aria-label="Stewardship Tools Drawer"
        className="rounded-2xl border border-gray-200 bg-white overflow-hidden"
      >
        {!isInModal && (
        <button
          type="button"
          onClick={() => setStewardshipOpen((prev) => !prev)}
          aria-expanded={stewardshipOpen}
          className="flex w-full cursor-pointer items-center justify-between gap-4 bg-[#FAFAF8] px-5 py-4 text-left transition-colors hover:bg-gray-100/70"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#53565A] text-[#F0B323]">
              <Wrench className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-heading text-base font-medium lowercase text-[#53565A]">
                stewardship tools &amp; zone board administration
              </h2>
              <p className="text-xs text-[#53565A]/75">
                ZET Approvals, Zone Board Composition &amp; Nominations ({occupiedCount}/
                {ZONE_BOARD_PORTFOLIOS.length} seats), 7-Day Claim Link overrides, System Audit
                Logs, Legacy PII Sanitization &amp; Leadership Transmission.
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#53565A]">
            {stewardshipOpen ? (
              <>
                Hide tools
                <ChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                Open tools
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </span>
        </button>
        )}

        {(isInModal || stewardshipOpen) && (
          <div className="space-y-6 border-t border-gray-200 p-5 sm:p-6">
            {/* Quick Admin Navigation Tiles */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/zet-approvals"
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs transition-colors hover:border-[#CB333B]"
              >
                <div className="flex items-center gap-2.5">
                  <ClipboardCheck className="h-4 w-4 text-[#CB333B]" />
                  <div>
                    <p className="font-semibold text-[#53565A]">ZET Approvals</p>
                    <p className="text-[11px] text-[#53565A]/70 tabular-nums">
                      {pulse.pendingZetApprovals} pending review
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#53565A]/50" />
              </Link>

              <Link
                href="/roster"
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs transition-colors hover:border-[#00A3AD]"
              >
                <div className="flex items-center gap-2.5">
                  <KeyRound className="h-4 w-4 text-[#00A3AD]" />
                  <div>
                    <p className="font-semibold text-[#53565A]">7-Day Claim Links</p>
                    <p className="text-[11px] text-[#53565A]/70">Roster &amp; claim overrides</p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#53565A]/50" />
              </Link>

              <Link
                href="/audit-log"
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs transition-colors hover:border-[#F0B323]"
              >
                <div className="flex items-center gap-2.5">
                  <History className="h-4 w-4 text-amber-700" />
                  <div>
                    <p className="font-semibold text-[#53565A]">System Audit Logs</p>
                    <p className="text-[11px] text-[#53565A]/70">Tamper-evident history</p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#53565A]/50" />
              </Link>

              <Link
                href="/leadership/hall-of-servants"
                className="flex items-center justify-between rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 text-xs transition-colors hover:border-emerald-500"
              >
                <div className="flex items-center gap-2.5">
                  <Award className="h-4 w-4 text-emerald-700" />
                  <div>
                    <p className="font-semibold text-[#53565A]">Leadership Transmission</p>
                    <p className="text-[11px] text-[#53565A]/70">Mandates &amp; handover prep</p>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#53565A]/50" />
              </Link>
            </div>

            {/* Feedback Banner for Board Nominations */}
            {feedbackBanner && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 p-4 text-xs text-emerald-950 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                    {feedbackBanner.message}
                  </p>
                  <button
                    type="button"
                    onClick={() => setFeedbackBanner(null)}
                    className="cursor-pointer text-[11px] font-semibold text-emerald-800 hover:underline"
                  >
                    Dismiss
                  </button>
                </div>
                {feedbackBanner.acceptUrl && (
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="flex-1 truncate rounded-lg bg-white px-2.5 py-1.5 text-[11px] text-[#53565A] border border-emerald-200">
                      {feedbackBanner.acceptUrl}
                    </code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyLink(feedbackBanner.acceptUrl!, 'banner')}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {copiedId === 'banner' ? 'Copied!' : 'Copy Link'}
                    </Button>
                    <a
                      href={feedbackBanner.acceptUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-800"
                    >
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Zone Board Composition & Portfolio Nominations */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                    Zone Board Composition &amp; Servant Leader Nominations
                  </h3>
                  <p className="text-xs text-[#53565A]/75 tabular-nums">
                    {occupiedCount} active · {pendingInvites.length} pending acceptance ·{' '}
                    {vacantCount} open for discernment
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {ZONE_BOARD_PORTFOLIOS.map((portfolio) => {
                  const holder = findPortfolioHolder(portfolio.role);
                  const pendingInvite = boardInvitations.find(
                    (inv) => inv.role === portfolio.role && inv.status === 'pending'
                  );
                  const isOccupied = Boolean(holder);
                  const isPending = !isOccupied && Boolean(pendingInvite);
                  const isPriestSeat = portfolio.role === 'zet_priest';

                  return (
                    <Card
                      key={portfolio.role}
                      accentStrip={portfolio.accentStrip}
                      className={cn('group flex flex-col justify-between', CLICKABLE_CARD_CLASS)}
                      onClick={() => setActivePortfolioRole(portfolio.role)}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between gap-2">
                          <CardTitle className="text-sm">
                            {portfolio.icon} {portfolio.label}
                          </CardTitle>
                          <span
                            className={cn(
                              'shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold',
                              isOccupied
                                ? 'bg-emerald-100 text-emerald-800'
                                : isPending
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-gray-100 text-[#53565A]/75'
                            )}
                          >
                            {isOccupied ? 'Active' : isPending ? 'Pending' : 'Open'}
                          </span>
                        </div>
                        <CardDescription className="text-[11px]">
                          {portfolio.description}
                        </CardDescription>
                      </CardHeader>

                      <CardContent className="space-y-3 pt-1 text-xs">
                        {isOccupied && holder ? (
                          <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-2.5">
                            <p className="font-semibold text-[#53565A]">
                              {formatProfileDirectoryName(holder)}
                            </p>
                            <p className="text-[11px] text-[#53565A]/70">
                              {holder.homeParish || 'Diocese of Parañaque'}
                            </p>
                          </div>
                        ) : isPending && pendingInvite ? (
                          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-2.5">
                            <p className="flex items-center gap-1 font-semibold text-amber-950">
                              <Clock className="h-3.5 w-3.5 text-amber-700" />
                              {pendingInvite.coupleDisplayName}
                            </p>
                            <p className="text-[11px] text-amber-900/75">
                              Awaiting prayerful acceptance
                            </p>
                          </div>
                        ) : (
                          <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-2.5 text-[11px] text-[#53565A]/70">
                            Open for ZET discernment &amp; nomination
                          </p>
                        )}

                        <div
                          className="flex flex-wrap items-center gap-2 border-t border-gray-100 pt-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {isOccupied && holder ? (
                            isZET ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setAssignRole(portfolio.role)}
                                  className="flex-1"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  Reassign
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `Relieve ${formatProfileDirectoryName(holder)} from ${portfolio.label}?`
                                      )
                                    ) {
                                      relieveBoardMember(holder.id, undefined, portfolio.role);
                                    }
                                  }}
                                  className="border-red-200 text-[#CB333B] hover:bg-red-50"
                                >
                                  <UserMinus className="h-3.5 w-3.5" />
                                  Relieve
                                </Button>
                              </>
                            ) : (
                              <CardViewDetailsCue label="View portfolio" />
                            )
                          ) : isPending && pendingInvite ? (
                            isZET ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleResendEmail(pendingInvite)}
                                  className="flex-1"
                                >
                                  <Mail className="h-3.5 w-3.5 text-[#00A3AD]" />
                                  Resend
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => rescindBoardInvitation(pendingInvite.id)}
                                  className="border-red-200 text-[#CB333B] hover:bg-red-50"
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  Rescind
                                </Button>
                              </>
                            ) : (
                              <CardViewDetailsCue label="View details" />
                            )
                          ) : isZET ? (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => setAssignRole(portfolio.role)}
                              className="w-full"
                            >
                              <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                              {isPriestSeat
                                ? 'Invite Priest to ZET Board'
                                : 'Nominate Couple to Board'}
                            </Button>
                          ) : (
                            <CardViewDetailsCue label="View portfolio" />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Recent Board Discernment Responses */}
            {recentResponses.length > 0 && (
              <Card accentStrip="yellow">
                <CardHeader>
                  <CardTitle className="text-sm">Recent Board Discernment Responses</CardTitle>
                  <CardDescription className="text-xs">
                    Accepted and declined Zone Board invitations shared with the ZET.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {recentResponses.slice(0, 6).map((inv) => {
                    const meta = getZoneBoardPortfolioMeta(inv.role);
                    return (
                      <div
                        key={inv.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <EntityTagButton
                            variant="red"
                            size="sm"
                            showChevron
                            target={{
                              kind: 'profile',
                              profileId: inv.profileId,
                              displayName: inv.coupleDisplayName,
                            }}
                          >
                            {inv.coupleDisplayName}
                          </EntityTagButton>
                          <span className="text-[11px] text-[#53565A]/80">
                            {meta.icon} {meta.label}
                          </span>
                        </div>
                        <span
                          className={cn(
                            'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                            inv.status === 'accepted'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-[#CB333B]'
                          )}
                        >
                          {inv.status === 'accepted' ? '🕊️ Accepted' : 'Declined'}
                        </span>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* ZET-Only RA 10173 Legacy PII Sanitization Utility */}
            {isZET && (
              <Card accentStrip="teal">
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        <ShieldCheck className="h-4 w-4 text-[#00A3AD]" />
                        RA 10173 Legacy PII Sanitization
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Purges any unconsented residential addresses or phone numbers in community
                        records and Firestore <code>/private/details</code>.
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      variant="teal"
                      disabled={sanitizingLegacy}
                      onClick={handleSanitizeLegacyPii}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {sanitizingLegacy ? 'Sanitizing...' : 'Sanitize Legacy PII'}
                    </Button>
                  </div>
                </CardHeader>
                {sanitizeSummary && (
                  <CardContent className="text-xs">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-emerald-950">
                      Sanitization complete: <strong>{sanitizeSummary.sanitizedCount}</strong>{' '}
                      local/cloud &amp; <strong>{sanitizeSummary.firestoreCount}</strong> Firestore
                      record(s) swept — <strong>{sanitizeSummary.phonesRemoved}</strong> phone(s)
                      and <strong>{sanitizeSummary.addressesRemoved}</strong> address(es) removed.
                    </div>
                  </CardContent>
                )}
              </Card>
            )}

            {/* ZET-Only RA 10173 Finance Receipt & GCash Proof Retention Purge */}
            {isZET && <FinanceProofRetentionPanel compact />}

            {/* Cloud Readiness & Notification Settings */}
            <CloudReadinessCard />
            <BoardNotificationSettingsCard />
          </div>
        )}
      </section>
      )}
      </AdaptiveWidgetCard>

      {/* =================================================================== */}
      {/* MODALS (Standardized top-right ✕, Esc & backdrop dismissible)       */}
      {/* =================================================================== */}
      <UniversalCardModal
        open={editingPrayerModal}
        onOpenChange={setEditingPrayerModal}
        title="Schedule ZET Prayer & Check-In"
        entityCategory="Ecclesial Heart & Unity"
        canEdit={false}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setEditingPrayerModal(false);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">
              Next Ecclesial Team Prayer / Check-In Date
            </label>
            <Input
              type="date"
              required
              value={zetPrayerDate}
              onChange={(e) => setZetPrayerDate(e.target.value)}
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">
              Prayer Focus / Gathering Note
            </label>
            <Textarea
              rows={3}
              value={zetPrayerNote}
              onChange={(e) => setZetPrayerNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingPrayerModal(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Check-In
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={outreachModalOpen}
        onOpenChange={setOutreachModalOpen}
        title="Log Parish Presence or Priest Visit"
        entityCategory="Growth & Outreach"
        canEdit={false}
      >
        <form onSubmit={handleAddOutreach} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Parish / Community</label>
            <Input
              required
              value={outreachParish}
              onChange={(e) => setOutreachParish(e.target.value)}
              placeholder="e.g., Mary Help of Christians Parish, Better Living"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Outreach Kind</label>
              <select
                value={outreachKind}
                onChange={(e) =>
                  setOutreachKind(e.target.value as ParishOutreachLog['kind'])
                }
                className="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#53565A]"
              >
                <option value="Priest Visit">Priest Visit</option>
                <option value="Pulpit Witness">Pulpit Witness</option>
                <option value="Parish Contact Check-In">Parish Contact Check-In</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Date</label>
              <Input
                type="date"
                required
                value={outreachDate}
                onChange={(e) => setOutreachDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Pastoral Notes</label>
            <Textarea
              rows={3}
              required
              value={outreachNotes}
              onChange={(e) => setOutreachNotes(e.target.value)}
              placeholder="Share warm highlights, parish priest response, or next steps..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOutreachModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Outreach Note
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      {/* Universal Pop-Up for Zone Board Portfolio Details */}
      {(() => {
        const holder = selectedPortfolio ? findPortfolioHolder(selectedPortfolio.role) : undefined;
        const pendingInvite = selectedPortfolio
          ? boardInvitations.find(
              (inv) => inv.role === selectedPortfolio.role && inv.status === 'pending'
            )
          : undefined;
        const isPriestSeat = selectedPortfolio?.role === 'zet_priest';

        return (
          <UniversalCardModal
            open={Boolean(selectedPortfolio)}
            onOpenChange={(open) => !open && setActivePortfolioRole(null)}
            modalType="board_portfolio"
            entityId={selectedPortfolio?.role}
            entityCategory={`Zone Board • ${selectedPortfolio?.pillarGroup ?? 'Diocese of Parañaque'}`}
            title={
              selectedPortfolio
                ? `${selectedPortfolio.icon} ${selectedPortfolio.label}`
                : 'board portfolio'
            }
            subtitle={selectedPortfolio?.description}
            canEdit={boardPerms.canEdit}
            onStartEdit={
              selectedPortfolio
                ? () => {
                    const targetRole = selectedPortfolio.role;
                    setActivePortfolioRole(null);
                    setAssignRole(targetRole);
                  }
                : undefined
            }
            editLabel={
              holder ? 'Modify / Reassign' : isPriestSeat ? 'Invite Priest' : 'Nominate Couple'
            }
          >
            {selectedPortfolio && (
              <div className="space-y-4 text-xs">
                {holder ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                      Current Servant Leader
                    </p>
                    <p className="font-semibold text-[#53565A]">
                      {formatProfileDirectoryName(holder)} ·{' '}
                      {holder.homeParish || 'Diocese of Parañaque'}
                    </p>
                  </div>
                ) : pendingInvite ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                      Pending Discernment Invitation
                    </p>
                    <p className="font-semibold text-[#53565A]">
                      {pendingInvite.coupleDisplayName}
                    </p>
                  </div>
                ) : (
                  <p className="rounded-xl border border-dashed border-slate-300 bg-[#FAFAF8] p-4 text-[#53565A]/80">
                    This Zone Board portfolio is currently open for prayerful discernment and
                    nomination by the Zone Ecclesial Team.
                  </p>
                )}
              </div>
            )}
          </UniversalCardModal>
        );
      })()}

      {/* Board Assignment & Advisory Qualification Modal */}
      <AssignBoardModal
        open={Boolean(assignRole)}
        onClose={() => setAssignRole(null)}
        role={assignRole}
        onInvitationSent={(inv, note) => {
          setFeedbackBanner({
            message: note,
            acceptUrl: inv.acceptUrl,
          });
        }}
        onDirectAssigned={(memberName, roleLabel) => {
          setFeedbackBanner({
            message: `${memberName} has been assigned directly as ${roleLabel} on the ZET & Zone Board.`,
          });
        }}
      />
    </div>
  );
}
