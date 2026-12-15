'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  Plus,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { UniversalCardModal } from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { formatPHP, formatWeekendDateRange, formatWeekendName } from '@/lib/utils';
import { canAccessConfidentialVault } from '@/lib/rbac';
import { Pillar1Modals, type Pillar1ModalKey } from '@/components/weekend/Pillar1Modals';
import { Pillar2Modals, type Pillar2ModalKey } from '@/components/teams/Pillar2Modals';
import { Pillar3Modals, type Pillar3ModalKey } from '@/components/community/Pillar3Modals';
import type { WeekendBatch } from '@/types/communio';

export type BentoWorkspaceModalKey =
  | Pillar1ModalKey
  | Pillar2ModalKey
  | Pillar3ModalKey
  // ZET 2x2 Pillar Modals + Overview
  | 'zet_pillar_1'
  | 'zet_pillar_2'
  | 'zet_pillar_3'
  | 'zet_pillar_4'
  | 'zet_upcoming_weekend'
  // Pillar 1 2x2 + Overview (legacy aliases routed to Pillar1Modals)
  | 'p1_candidates'
  | 'p1_presenting_team'
  | 'p1_prayer_couples'
  | 'p1_calendar'
  | 'p1_staging'
  // Pillar 2 2x2 + Overview (legacy aliases routed to Pillar2Modals)
  | 'p2_pre_teams'
  | 'p2_workshopping'
  | 'p2_heartbeat'
  | 'p2_library'
  | 'p2_roster'
  // Pillar 3 2x2 + Overview (legacy aliases routed to Pillar3Modals)
  | 'p3_love_circles'
  | 'p3_bridging'
  | 'p3_pastoral_care'
  | 'p3_roster_photos'
  | 'p3_community_pulse'
  // Pillar 4 2x2 + Overview
  | 'p4_secretariat_claims'
  | 'p4_governance_care'
  | 'p4_audit_retention'
  | 'p4_finance_ledger'
  | 'p4_ledger_claims_overview'
  // Non-board read-only community overview (strictly ZERO financial data)
  | 'member_upcoming_weekend';

function resolvePillar1ModalKey(key: BentoWorkspaceModalKey): Pillar1ModalKey | null {
  if (
    key === 'pillar1_candidates_roster' ||
    key === 'p1_candidates' ||
    key === 'zet_pillar_1'
  ) {
    return 'pillar1_candidates_roster';
  }
  if (key === 'pillar1_presenting_team' || key === 'p1_presenting_team') {
    return 'pillar1_presenting_team';
  }
  if (key === 'pillar1_prayer_couples' || key === 'p1_prayer_couples') {
    return 'pillar1_prayer_couples';
  }
  if (
    key === 'pillar1_weekend_staging' ||
    key === 'p1_calendar' ||
    key === 'p1_staging' ||
    key === 'zet_upcoming_weekend'
  ) {
    return 'pillar1_weekend_staging';
  }
  return null;
}

function resolvePillar2ModalKey(key: BentoWorkspaceModalKey): Pillar2ModalKey | null {
  if (key === 'pillar2_awakening_hearts' || key === 'p2_pre_teams' || key === 'zet_pillar_2') {
    return 'pillar2_awakening_hearts';
  }
  if (key === 'pillar2_shaping_hearts' || key === 'p2_workshopping') {
    return 'pillar2_shaping_hearts';
  }
  if (key === 'pillar2_team_heartbeat' || key === 'p2_heartbeat' || key === 'p2_roster') {
    return 'pillar2_team_heartbeat';
  }
  if (key === 'pillar2_heart_of_the_weekend' || key === 'p2_library') {
    return 'pillar2_heart_of_the_weekend';
  }
  return null;
}

function resolvePillar3ModalKey(key: BentoWorkspaceModalKey): Pillar3ModalKey | null {
  if (
    key === 'pillar3_sharing_the_light' ||
    key === 'p3_love_circles' ||
    key === 'zet_pillar_3'
  ) {
    return 'pillar3_sharing_the_light';
  }
  if (key === 'pillar3_kindling_the_flame' || key === 'p3_bridging') {
    return 'pillar3_kindling_the_flame';
  }
  if (
    key === 'pillar3_warmth_of_community' ||
    key === 'p3_pastoral_care' ||
    key === 'p3_community_pulse'
  ) {
    return 'pillar3_warmth_of_community';
  }
  if (key === 'pillar3_living_memory' || key === 'p3_roster_photos') {
    return 'pillar3_living_memory';
  }
  return null;
}

interface BentoUnitWorkspaceModalProps {
  modalKey: BentoWorkspaceModalKey | null;
  onClose: () => void;
  nextWeekend: WeekendBatch | null;
  onOpenCalendarModal: () => void;
  onOpenWeekendDetail: (weekendId: string) => void;
}

const MODAL_META: Record<
  Exclude<BentoWorkspaceModalKey, Pillar1ModalKey | Pillar2ModalKey | Pillar3ModalKey>,
  {
    title: string;
    category: string;
    subtitle: string;
    href: string;
    ctaLabel: string;
  }
> = {
  zet_pillar_1: {
    title: 'pillar 1 — weekend experience',
    category: 'Zone Ecclesial Team · Direct Oversight',
    subtitle: 'Candidates, presenting team assignments, prayer couples, and Weekend calendar.',
    href: '/weekend',
    ctaLabel: 'Open Full Pillar 1 Workspace',
  },
  zet_pillar_2: {
    title: 'pillar 2 — teams & formation',
    category: 'Zone Ecclesial Team · Direct Oversight',
    subtitle: 'Pre-Team discernment, Deeper Weekend pipeline, workshopping, and AO2019 outlines.',
    href: '/teams',
    ctaLabel: 'Open Full Pillar 2 Workspace',
  },
  zet_pillar_3: {
    title: 'pillar 3 — community life',
    category: 'Zone Ecclesial Team · Direct Oversight',
    subtitle: 'Love Circles, 4th-night bridging, pastoral care alerts, and shared memories.',
    href: '/community',
    ctaLabel: 'Open Full Pillar 3 Workspace',
  },
  zet_pillar_4: {
    title: 'pillar 4 — structure & finance',
    category: 'Zone Ecclesial Team · Direct Oversight',
    subtitle: 'Diocesan treasury, secretariat claims, safeguarding governance, and RA 10173 audit trail.',
    href: '/structure',
    ctaLabel: 'Open Full Pillar 4 Workspace',
  },
  zet_upcoming_weekend: {
    title: 'upcoming weekend overview',
    category: 'Zone Ecclesial Team · Readiness Pulse',
    subtitle: 'Live candidate capacity, presenting team roster, and 24-hour prayer vigil status.',
    href: '/weekend',
    ctaLabel: 'Open Weekend Staging',
  },
  p1_candidates: {
    title: 'candidates & roster',
    category: 'Pillar 1 · The Weekend Experience',
    subtitle: 'Manage Weekend candidate couples, check-ins, and quick registration.',
    href: '/weekend',
    ctaLabel: 'Open Full Candidates Desk',
  },
  p1_presenting_team: {
    title: 'presenting team',
    category: 'Pillar 1 · The Weekend Experience',
    subtitle: 'Confirmed Presenting Couples (Sets 1–3) and Presenting Priest for the upcoming Weekend.',
    href: '/weekend',
    ctaLabel: 'Manage Presenting Team',
  },
  p1_prayer_couples: {
    title: 'prayer couples',
    category: 'Pillar 1 · The Weekend Experience',
    subtitle: '1:1 Prayer Couple pairings and 24-hour prayer vigil intercessor coverage.',
    href: '/weekend',
    ctaLabel: 'Open Prayer Couple Desk',
  },
  p1_calendar: {
    title: 'weekend calendar',
    category: 'Pillar 1 · The Weekend Experience',
    subtitle: 'Diocesan Original Weekend schedule, venues, and batch dates.',
    href: '/weekend-scheduler',
    ctaLabel: 'Open Weekend Scheduler',
  },
  p1_staging: {
    title: 'upcoming weekend staging',
    category: 'Pillar 1 · Live Preparation',
    subtitle: 'Candidate readiness, Presenting Team slots, and Prayer Couple pairing progress.',
    href: '/weekend',
    ctaLabel: 'Open Staging Workspace',
  },
  p2_pre_teams: {
    title: 'pre-teams',
    category: 'Pillar 2 · Teams & Formation',
    subtitle: 'Discerned couples progressing through KO1, KO2, and National NET Deeper Weekend.',
    href: '/teams/pre-teams',
    ctaLabel: 'Open Pre-Team Discernment',
  },
  p2_workshopping: {
    title: 'workshopping',
    category: 'Pillar 2 · Teams & Formation',
    subtitle: 'Active talk-writing sessions, workshopper pairings, and Rookie readiness.',
    href: '/teams',
    ctaLabel: 'Open Workshopping Tracker',
  },
  p2_heartbeat: {
    title: 'team heartbeat',
    category: 'Pillar 2 · Teams & Formation',
    subtitle: 'Active commissioned presenters, priest pipeline, and availability check-ins.',
    href: '/teams',
    ctaLabel: 'Open Team Heartbeat',
  },
  p2_library: {
    title: 'outlines & library',
    category: 'Pillar 2 · Teams & Formation',
    subtitle: 'Official WWME AO2019 talk outlines for Couples (Sets 1–3) and Presenting Priests.',
    href: '/library',
    ctaLabel: 'Open Outlines & Library',
  },
  p2_roster: {
    title: 'presenting teams roster',
    category: 'Pillar 2 · Active Presenters',
    subtitle: 'Active commissioned couples, Priests, and Rookie pipeline across the Diocese.',
    href: '/teams',
    ctaLabel: 'Open Teams & Formation',
  },
  p3_love_circles: {
    title: 'love circles & baby dj',
    category: 'Pillar 3 · Community Life',
    subtitle: 'Active parish Love Circles, host couples, and Baby Dialogue Journey gatherings.',
    href: '/community',
    ctaLabel: 'Open Love Circles Hub',
  },
  p3_bridging: {
    title: 'bridging & 4th-night',
    category: 'Pillar 3 · Community Life',
    subtitle: 'New Weekend graduates welcomed into 4th-night reunions and parish Love Circles.',
    href: '/community',
    ctaLabel: 'Open Bridging Tracker',
  },
  p3_pastoral_care: {
    title: 'pastoral care & alerts',
    category: 'Pillar 3 · Community Life',
    subtitle: 'Gentle accompaniment for bereaved, ill, or celebrating encountered families.',
    href: '/community',
    ctaLabel: 'Open Pastoral Care Desk',
  },
  p3_roster_photos: {
    title: 'roster & photos',
    category: 'Pillar 3 · Community Life',
    subtitle: 'Diocesan Community Directory and shared Weekend & Salubong photo albums.',
    href: '/roster',
    ctaLabel: 'Open Community Roster',
  },
  p3_community_pulse: {
    title: 'bridging & community pulse',
    category: 'Pillar 3 · Accompaniment Overview',
    subtitle: 'Live graduate welcoming, 4th-night attendance, and active Love Circle health.',
    href: '/community',
    ctaLabel: 'Open Community Home',
  },
  p4_secretariat_claims: {
    title: 'secretariat & claims',
    category: 'Pillar 4 · Organizing Our Love',
    subtitle: 'Board account claims, 7-day claim invites, and Diocesan Board meeting minutes.',
    href: '/structure',
    ctaLabel: 'Open Secretariat Workspace',
  },
  p4_governance_care: {
    title: 'governance & care',
    category: 'Pillar 4 · Organizing Our Love',
    subtitle: 'Vatican Dicastery & Asian Secretariat safeguarding checklists and compliance.',
    href: '/structure',
    ctaLabel: 'Open Governance & Care',
  },
  p4_audit_retention: {
    title: 'audit log & retention',
    category: 'Pillar 4 · Organizing Our Love',
    subtitle: 'Tamper-evident change log and RA 10173 data retention & receipt purge discipline.',
    href: '/audit-log',
    ctaLabel: 'Open Change History',
  },
  p4_finance_ledger: {
    title: 'finance pulse & ledger',
    category: 'Pillar 4 · Diocesan Treasury',
    subtitle: 'Manual treasury ledger, cash/GCash/bank balances, and monthly reconciliation.',
    href: '/structure',
    ctaLabel: 'Open Diocesan Treasury',
  },
  p4_ledger_claims_overview: {
    title: 'financial ledger & claims queue',
    category: 'Pillar 4 · Structure Overview',
    subtitle: 'Reconciled diocesan balance, pending board claims, and active 7-day onboarding links.',
    href: '/structure',
    ctaLabel: 'Open Structure Home',
  },
  member_upcoming_weekend: {
    title: 'upcoming weekend',
    category: 'WWME Diocese of Parañaque · Community Snapshot',
    subtitle: 'Pray for, accompany, and welcome our next Original Marriage Encounter Weekend.',
    href: '/scheduler',
    ctaLabel: 'Open Diocesan Calendar',
  },
};

export function BentoUnitWorkspaceModal({
  modalKey,
  onClose,
  nextWeekend,
  onOpenCalendarModal,
  onOpenWeekendDetail,
}: BentoUnitWorkspaceModalProps) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const eventPhotos = useCommunioStore((s) => s.eventPhotos);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const addLedgerEntry = useCommunioStore((s) => s.addLedgerEntry);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const pillarInvitations = useCommunioStore((s) => s.pillarInvitations);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const boardMeetings = useCommunioStore((s) => s.boardMeetings);

  // Quick-add candidate form state (Pillar 1 modal)
  const [quickHusband, setQuickHusband] = useState('');
  const [quickWife, setQuickWife] = useState('');
  const [quickParish, setQuickParish] = useState('');
  const [quickSavedMsg, setQuickSavedMsg] = useState<string | null>(null);

  // Quick manual transaction logger (Pillar 4 Finance modal — zero bank APIs)
  const [txType, setTxType] = useState<'income' | 'expense'>('income');
  const [txDesc, setTxDesc] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txMethod, setTxMethod] = useState<'cash' | 'gcash' | 'bank_transfer' | 'check'>('gcash');
  const [txSavedMsg, setTxSavedMsg] = useState<string | null>(null);

  const canSeeFinance = canAccessConfidentialVault(activeRole);

  const nextWeekendCandidates = useMemo(
    () => (nextWeekend ? candidates.filter((c) => c.weekendId === nextWeekend.id) : []),
    [candidates, nextWeekend]
  );

  const nextWeekendPrayerOffers = useMemo(
    () => (nextWeekend ? (prayerCoupleOffers ?? []).filter((o) => o.weekendId === nextWeekend.id) : []),
    [prayerCoupleOffers, nextWeekend]
  );

  const coveredVigilCount = useMemo(() => {
    if (!nextWeekend) return 0;
    const uniqueHours = new Set(
      prayerVigilSlots
        .filter((s) => s.weekendId === nextWeekend.id && s.confirmed)
        .map((s) => s.slotHour)
    );
    return uniqueHours.size;
  }, [prayerVigilSlots, nextWeekend]);

  const activeLedgerBalance = useMemo(() => {
    return ledgerEntries
      .filter((e) => e.status !== 'voided')
      .reduce((acc, e) => acc + (e.entryType === 'income' ? e.amount : -e.amount), 0);
  }, [ledgerEntries]);

  if (!modalKey) return null;
  const resolvedP1Key = resolvePillar1ModalKey(modalKey);
  if (resolvedP1Key) {
    return (
      <Pillar1Modals
        modalKey={resolvedP1Key}
        onClose={onClose}
        nextWeekend={nextWeekend}
        onOpenCalendarModal={onOpenCalendarModal}
        onOpenWeekendDetail={onOpenWeekendDetail}
      />
    );
  }
  const resolvedP2Key = resolvePillar2ModalKey(modalKey);
  if (resolvedP2Key) {
    return <Pillar2Modals modalKey={resolvedP2Key} onClose={onClose} />;
  }
  const resolvedP3Key = resolvePillar3ModalKey(modalKey);
  if (resolvedP3Key) {
    return <Pillar3Modals modalKey={resolvedP3Key} onClose={onClose} />;
  }
  const meta =
    MODAL_META[
      modalKey as Exclude<BentoWorkspaceModalKey, Pillar1ModalKey | Pillar2ModalKey | Pillar3ModalKey>
    ];

  const handleQuickAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nextWeekend || !quickHusband.trim() || !quickWife.trim()) return;
    addCandidate({
      weekendId: nextWeekend.id,
      applicantType: 'couple',
      husbandName: quickHusband.trim(),
      husbandNickname: quickHusband.trim().split(' ')[0],
      wifeName: quickWife.trim(),
      wifeNickname: quickWife.trim().split(' ')[0],
      contactNumber: '',
      homeParish: quickParish.trim() || 'Diocese of Parañaque',
      weddingAnniversary: '',
      dietaryRestrictions: '',
      medicalMobilityNotes: '',
      roomNumber: '',
      regFeeStatus: 'pending',
      amountPaid: 0,
      palancaReceived: false,
      pipelineStage: 'confirmed',
      sponsorCouple: 'Direct Hub Registration',
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
    });
    setQuickSavedMsg(
      `${formatCoupleName(quickHusband.trim(), quickWife.trim())} added to ${formatWeekendName(nextWeekend.startDate)}.`
    );
    setQuickHusband('');
    setQuickWife('');
    setQuickParish('');
  };

  const handleQuickLogTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(txAmount);
    if (!txDesc.trim() || !Number.isFinite(numeric) || numeric <= 0) return;
    addLedgerEntry({
      weekendId: nextWeekend?.id ?? 'diocesan-general',
      entryType: txType,
      category: txType === 'income' ? 'pillar_1_weekend' : 'pillar_4_admin',
      description: txDesc.trim(),
      amount: numeric,
      paymentMethod: txMethod,
      recordedAt: new Date().toISOString(),
    });
    setTxSavedMsg(`Logged ${txType === 'income' ? 'Inflow' : 'Outflow'} of ${formatPHP(numeric)}.`);
    setTxDesc('');
    setTxAmount('');
  };

  const renderContent = () => {
    // 1. PILLAR 1 / ZET PILLAR 1 / UPCOMING WEEKEND VIEWS
    if (
      modalKey === 'zet_pillar_1' ||
      modalKey === 'zet_upcoming_weekend' ||
      modalKey === 'p1_candidates' ||
      modalKey === 'p1_staging'
    ) {
      return (
        <div className="space-y-4">
          {nextWeekend && (
            <div className="grid grid-cols-3 gap-2 keep-cols">
              <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3">
                <p className="text-[11px] font-medium text-[#007a82]">Candidates</p>
                <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                  {nextWeekendCandidates.length} / 15
                </p>
              </div>
              <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-3">
                <p className="text-[11px] font-medium text-[#8C6400]">Vigil Hours</p>
                <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                  {coveredVigilCount} / 24
                </p>
              </div>
              <div className="rounded-xl border border-[#CB333B]/25 bg-[#FFF5F5] p-3">
                <p className="text-[11px] font-medium text-[#CB333B]">Prayer Pairs</p>
                <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                  {nextWeekendPrayerOffers.length}
                </p>
              </div>
            </div>
          )}

          {/* Quick Add Couple Form */}
          {nextWeekend && (
            <form
              onSubmit={handleQuickAddCandidate}
              className="space-y-2.5 rounded-2xl border border-gray-200 bg-[#FAF9F6] p-3.5"
            >
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1C1E]">
                <Plus className="h-3.5 w-3.5 text-[#00A3AD]" />
                Quick Add Candidate Couple ({formatWeekendName(nextWeekend.startDate)})
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  value={quickHusband}
                  onChange={(e) => setQuickHusband(e.target.value)}
                  placeholder="Husband Name"
                  className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#1A1C1E]"
                />
                <input
                  type="text"
                  required
                  value={quickWife}
                  onChange={(e) => setQuickWife(e.target.value)}
                  placeholder="Wife Name"
                  className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#1A1C1E]"
                />
                <input
                  type="text"
                  value={quickParish}
                  onChange={(e) => setQuickParish(e.target.value)}
                  placeholder="Home Parish"
                  className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#1A1C1E]"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                {quickSavedMsg ? (
                  <p className="text-xs font-semibold text-emerald-700">{quickSavedMsg}</p>
                ) : (
                  <span className="text-[11px] text-[#53565A]">
                    Adds directly to Weekend staging roster.
                  </span>
                )}
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Couple
                </button>
              </div>
            </form>
          )}

          {/* Live Candidates List */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#1A1C1E]">
              Registered Candidates ({nextWeekendCandidates.length})
            </p>
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {nextWeekendCandidates.length === 0 ? (
                <p className="p-3.5 text-xs text-[#53565A]">
                  No candidate couples registered yet for this batch.
                </p>
              ) : (
                nextWeekendCandidates.slice(0, 8).map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1A1C1E]">
                        {formatCoupleName(c.husbandName, c.wifeName)}
                      </p>
                      <p className="truncate text-[11px] text-[#53565A]">
                        {c.homeParish || 'Diocese of Parañaque'} · {c.pipelineStage}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      {c.checkedIn ? 'Checked In' : 'Confirmed'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      );
    }

    if (modalKey === 'p1_presenting_team') {
      const slots = nextWeekend
        ? [
            { label: '1st Set (Presenting Couple)', name: nextWeekend.presentingCouple1 },
            { label: '2nd Set (Presenting Couple)', name: nextWeekend.presentingCouple2 },
            { label: '3rd Set / Mentor Couple', name: nextWeekend.presentingCouple3 },
            { label: 'Presenting Priest', name: nextWeekend.presentingPriest },
          ]
        : [];
      return (
        <div className="space-y-3">
          {nextWeekend && (
            <p className="text-xs font-medium text-[#53565A]">
              Assigned Team for{' '}
              <strong className="text-[#1A1C1E]">{formatWeekendName(nextWeekend.startDate)}</strong>{' '}
              ({formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate)})
            </p>
          )}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {slots.map((slot) => (
              <div
                key={slot.label}
                className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 space-y-1"
              >
                <p className="text-[11px] font-semibold text-[#007a82]">{slot.label}</p>
                <p className="text-sm font-semibold text-[#1A1C1E] break-words">
                  {slot.name ? formatCoupleName(slot.name) : 'Open Slot · Awaiting Assignment'}
                </p>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (modalKey === 'p1_prayer_couples') {
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5 keep-cols">
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-3">
              <p className="text-[11px] font-medium text-[#8C6400]">1:1 Prayer Offers</p>
              <p className="text-xl font-semibold text-[#1A1C1E] tabular-nums">
                {nextWeekendPrayerOffers.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3">
              <p className="text-[11px] font-medium text-[#007a82]">24h Vigil Covered</p>
              <p className="text-xl font-semibold text-[#1A1C1E] tabular-nums">
                {coveredVigilCount} / 24 hrs
              </p>
            </div>
          </div>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {nextWeekendPrayerOffers.length === 0 ? (
              <p className="p-3.5 text-xs text-[#53565A]">
                No Prayer Couple offers logged yet for this Weekend.
              </p>
            ) : (
              nextWeekendPrayerOffers.slice(0, 8).map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1A1C1E]">
                      {formatCoupleName(o.prayerCoupleName)}
                    </p>
                    <p className="truncate text-[11px] text-[#53565A]">
                      {o.matchedCandidateFirstNames
                        ? `Paired with ${formatCoupleName(o.matchedCandidateFirstNames)}`
                        : 'Ready for candidate pairing'}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {o.canAttendSalubong ? 'Salubong ✓' : 'Praying'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (modalKey === 'p1_calendar') {
      const sortedWeekends = [...weekends].sort((a, b) => a.startDate.localeCompare(b.startDate));
      return (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCalendarModal();
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
            >
              <CalendarDays className="h-4 w-4" />
              Open Full Month Calendar
            </button>
          </div>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {sortedWeekends.slice(0, 8).map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => {
                  onClose();
                  onOpenWeekendDetail(w.id);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs hover:bg-[#FAF9F6]"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1A1C1E]">
                    {formatWeekendName(w.startDate)} Weekend
                  </p>
                  <p className="truncate text-[11px] text-[#53565A]">
                    {formatWeekendDateRange(w.startDate, w.endDate)} · {w.venueName || 'Venue TBA'}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-gray-200 bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#53565A]">
                  {w.status.replace('_', ' ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      );
    }

    // 2. PILLAR 2 / ZET PILLAR 2 VIEWS
    if (
      modalKey === 'zet_pillar_2' ||
      modalKey === 'p2_pre_teams' ||
      modalKey === 'p2_workshopping' ||
      modalKey === 'p2_heartbeat' ||
      modalKey === 'p2_roster'
    ) {
      const activePresenters = presentingTeamsManifest.filter(
        (m) => m.status === 'active_presenter'
      );
      const inFormation = presentingTeamsManifest.filter(
        (m) => m.status !== 'active_presenter' && m.status !== 'de_teamed'
      );
      const priestsInRoster = presentingTeamsManifest.filter((m) => m.entityType === 'priest');
      const listToShow =
        modalKey === 'p2_pre_teams' || modalKey === 'p2_workshopping'
          ? inFormation
          : activePresenters.length > 0
            ? activePresenters
            : presentingTeamsManifest;

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 keep-cols">
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-3">
              <p className="text-[11px] font-medium text-[#8C6400]">Active Teams</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {activePresenters.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3">
              <p className="text-[11px] font-medium text-[#007a82]">Pre-Teams</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {inFormation.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-3">
              <p className="text-[11px] font-medium text-[#CB333B]">Priests</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {priestsInRoster.length}
              </p>
            </div>
          </div>

          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {listToShow.length === 0 ? (
              <p className="p-3.5 text-xs text-[#53565A]">
                No presenting team records in this stage yet.
              </p>
            ) : (
              listToShow.slice(0, 8).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1A1C1E]">
                      {formatCoupleName(m.displayName)}
                    </p>
                    <p className="truncate text-[11px] text-[#53565A]">
                      {m.homeParish}
                      {m.assignedWorkshopperCouple
                        ? ` · Workshopper: ${formatCoupleName(m.assignedWorkshopperCouple)}`
                        : ''}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#F0B323]/55 bg-[#FFFDF4] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#8C6400]">
                    {m.status.replace(/_/g, ' ')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    if (modalKey === 'p2_library') {
      return (
        <div className="space-y-3">
          <p className="text-xs text-[#53565A]">
            Official WWME Philippines AO2019 Talk Outlines &amp; Formation Documents (
            {libraryDocuments.length} items).
          </p>
          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
            {libraryDocuments.slice(0, 8).map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[#1A1C1E]">{doc.title}</p>
                  <p className="truncate text-[11px] text-[#53565A]">
                    {doc.category} · {doc.versionLabel || 'AO2019'}
                  </p>
                </div>
                <BookOpen className="h-4 w-4 shrink-0 text-[#00A3AD]" />
              </div>
            ))}
          </div>
        </div>
      );
    }

    // 3. PILLAR 3 / ZET PILLAR 3 VIEWS
    if (
      modalKey === 'zet_pillar_3' ||
      modalKey === 'p3_love_circles' ||
      modalKey === 'p3_bridging' ||
      modalKey === 'p3_pastoral_care' ||
      modalKey === 'p3_roster_photos' ||
      modalKey === 'p3_community_pulse'
    ) {
      const unresolvedAlerts = pastoralCareAlerts.filter((a) => !a.isResolved);
      const bridgedCount = weekendGraduates.filter((g) => g.bridgeStatus === 'in_love_circle').length;

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 keep-cols">
            <div className="rounded-xl border border-[#E06D5E]/35 bg-[#FFF6F4] p-3">
              <p className="text-[11px] font-medium text-[#B84A39]">Love Circles</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {loveCircles.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3">
              <p className="text-[11px] font-medium text-[#007a82]">Bridged Grads</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {bridgedCount} / {weekendGraduates.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-3">
              <p className="text-[11px] font-medium text-[#CB333B]">Care Alerts</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {unresolvedAlerts.length}
              </p>
            </div>
          </div>

          {modalKey === 'p3_pastoral_care' ? (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {unresolvedAlerts.length === 0 ? (
                <p className="p-3.5 text-xs text-[#53565A]">
                  All pastoral care follow-ups are currently cared for.
                </p>
              ) : (
                unresolvedAlerts.slice(0, 6).map((a) => (
                  <div key={a.id} className="px-3.5 py-2.5 text-xs space-y-0.5">
                    <p className="font-semibold text-[#1A1C1E]">
                      {formatCoupleName(a.coupleDisplayName)}
                    </p>
                    <p className="text-[11px] text-[#53565A]">{a.message}</p>
                  </div>
                ))
              )}
            </div>
          ) : modalKey === 'p3_bridging' ? (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {weekendGraduates.slice(0, 8).map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1A1C1E]">
                      {formatCoupleName(g.coupleDisplayName)}
                    </p>
                    <p className="truncate text-[11px] text-[#53565A]">
                      {g.weekendLabel} · {g.homeParish}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    {g.reunionAttended ? '4th Night ✓' : 'Welcoming'}
                  </span>
                </div>
              ))}
            </div>
          ) : modalKey === 'p3_roster_photos' ? (
            <div className="grid grid-cols-2 gap-2.5 keep-cols">
              <Link
                href="/roster"
                onClick={onClose}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 hover:border-[#CB333B]"
              >
                <Users className="h-5 w-5 text-[#CB333B]" />
                <div className="mt-2">
                  <p className="text-sm font-semibold text-[#1A1C1E] tabular-nums">
                    {communityProfiles.length} Profiles
                  </p>
                  <p className="text-[11px] text-[#53565A]">Community Directory →</p>
                </div>
              </Link>
              <Link
                href="/photos"
                onClick={onClose}
                className="flex flex-col justify-between rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 hover:border-[#00A3AD]"
              >
                <Camera className="h-5 w-5 text-[#00A3AD]" />
                <div className="mt-2">
                  <p className="text-sm font-semibold text-[#1A1C1E] tabular-nums">
                    {eventPhotos.length} Photos
                  </p>
                  <p className="text-[11px] text-[#53565A]">Shared Memories Gallery →</p>
                </div>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {loveCircles.slice(0, 6).map((lc) => (
                <div
                  key={lc.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-[#1A1C1E]">{lc.name}</p>
                    <p className="truncate text-[11px] text-[#53565A]">
                      Host: {formatCoupleName(lc.leaderCouple)} · {lc.parishCluster}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FFF6F4] px-2 py-0.5 text-[10px] font-semibold text-[#B84A39]">
                    {lc.meetingCadence}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }

    // 4. PILLAR 4 / ZET PILLAR 4 VIEWS (STRICTLY GUARDED BY RBAC)
    if (
      modalKey === 'zet_pillar_4' ||
      modalKey === 'p4_secretariat_claims' ||
      modalKey === 'p4_governance_care' ||
      modalKey === 'p4_audit_retention' ||
      modalKey === 'p4_finance_ledger' ||
      modalKey === 'p4_ledger_claims_overview'
    ) {
      const pendingClaims = boardAccountClaims.filter((c) => c.status === 'pending');
      const activeInvites = (pillarInvitations ?? []).filter((i) => i.status === 'pending');
      const compliantChecks = safeguardingAudits.filter((s) => s.isCompliant).length;

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 keep-cols">
            {canSeeFinance ? (
              <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-3">
                <p className="text-[11px] font-medium text-[#CB333B]">Treasury Net</p>
                <p className="truncate text-base font-semibold text-[#1A1C1E] tabular-nums">
                  {formatPHP(activeLedgerBalance)}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-[11px] font-medium text-[#53565A]">Meetings</p>
                <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                  {boardMeetings.length}
                </p>
              </div>
            )}
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-3">
              <p className="text-[11px] font-medium text-[#8C6400]">Pending Claims</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {pendingClaims.length}
              </p>
            </div>
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3">
              <p className="text-[11px] font-medium text-[#007a82]">7-Day Invites</p>
              <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {activeInvites.length}
              </p>
            </div>
          </div>

          {/* Quick Manual Transaction Logger for Finance / ZET */}
          {canSeeFinance &&
            (modalKey === 'p4_finance_ledger' ||
              modalKey === 'p4_ledger_claims_overview' ||
              modalKey === 'zet_pillar_4') && (
              <form
                onSubmit={handleQuickLogTransaction}
                className="space-y-2.5 rounded-2xl border border-gray-200 bg-[#FAF9F6] p-3.5"
              >
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1C1E]">
                  <Wallet className="h-3.5 w-3.5 text-[#CB333B]" />
                  Quick Manual Treasury Entry (Zero Bank APIs)
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 keep-cols">
                  <select
                    aria-label="Transaction Type"
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
                    className="min-h-[42px] rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-semibold text-[#1A1C1E]"
                  >
                    <option value="income">Inflow (+)</option>
                    <option value="expense">Outflow (-)</option>
                  </select>
                  <select
                    aria-label="Payment Method"
                    value={txMethod}
                    onChange={(e) =>
                      setTxMethod(e.target.value as 'cash' | 'gcash' | 'bank_transfer' | 'check')
                    }
                    className="min-h-[42px] rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-semibold text-[#1A1C1E]"
                  >
                    <option value="gcash">GCash</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="check">Check</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder="Amount (Php)"
                    className="min-h-[42px] rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#1A1C1E] tabular-nums"
                  />
                  <input
                    type="text"
                    required
                    value={txDesc}
                    onChange={(e) => setTxDesc(e.target.value)}
                    placeholder="Description"
                    className="min-h-[42px] rounded-xl border border-gray-200 bg-white px-3 text-xs text-[#1A1C1E]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  {txSavedMsg ? (
                    <p className="text-xs font-semibold text-emerald-700">{txSavedMsg}</p>
                  ) : (
                    <span className="text-[11px] text-[#53565A]">
                      Attach receipts &amp; reconcile in full Structure Treasury view.
                    </span>
                  )}
                  <button
                    type="submit"
                    className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white hover:bg-[#B02A31]"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Record Entry
                  </button>
                </div>
              </form>
            )}

          {modalKey === 'p4_governance_care' && (
            <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1C1E]">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Safeguarding Compliance: {compliantChecks} / {safeguardingAudits.length} Verified
              </p>
              <div className="space-y-1.5">
                {safeguardingAudits.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-xs text-[#53565A]"
                  >
                    <span className="truncate">{item.checklistItem}</span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.isCompliant
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {item.isCompliant ? 'Compliant ✓' : 'Pending'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {modalKey === 'p4_audit_retention' && (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {auditLogs.length === 0 ? (
                <p className="p-3.5 text-xs text-[#53565A]">
                  Tamper-evident audit log active. Recent changes appear here automatically.
                </p>
              ) : (
                auditLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="px-3.5 py-2.5 text-xs">
                    <p className="font-semibold text-[#1A1C1E]">{log.action}</p>
                    <p className="text-[11px] text-[#53565A]">
                      {log.tab_name ?? log.entity_type} · {log.changed_by}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}

          {(modalKey === 'p4_secretariat_claims' ||
            modalKey === 'p4_ledger_claims_overview') && (
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {pendingClaims.length === 0 ? (
                <p className="p-3.5 text-xs text-[#53565A]">
                  No pending board account claims in the queue.
                </p>
              ) : (
                pendingClaims.slice(0, 5).map((claim) => (
                  <div
                    key={claim.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1A1C1E]">
                        {formatCoupleName(claim.applicantName)}
                      </p>
                      <p className="truncate text-[11px] text-[#53565A]">
                        {claim.claimedRole.replace(/_/g, ' ')} · {claim.homeParish}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      Pending Review
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      );
    }

    // 5. NON-BOARD READ-ONLY UPCOMING WEEKEND SNAPSHOT (ZERO FINANCIAL DATA)
    return (
      <div className="space-y-4">
        {nextWeekend ? (
          <>
            <div className="rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-4 space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
                Next Diocesan Original Weekend
              </p>
              <h3 className="font-heading text-lg font-medium text-[#1A1C1E]">
                {formatWeekendName(nextWeekend.startDate)} Weekend
              </h3>
              <p className="text-xs text-[#53565A]">
                {formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate)} ·{' '}
                {nextWeekend.venueName || 'Diocese of Parañaque'}
              </p>
              {nextWeekend.theme && (
                <p className="text-xs italic text-[#53565A]">&ldquo;{nextWeekend.theme}&rdquo;</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 keep-cols">
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-[11px] font-medium text-[#53565A]">24-Hour Vigil</p>
                <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                  {coveredVigilCount} / 24 hours covered
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-[11px] font-medium text-[#53565A]">Prayer Pairs</p>
                <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                  {nextWeekendPrayerOffers.length} couples praying
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-[#53565A]">
            Check the Diocesan Calendar for the next scheduled Original Marriage Encounter Weekend.
          </p>
        )}
      </div>
    );
  };

  return (
    <UniversalCardModal
      open={Boolean(modalKey)}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      modalType="hub-workspace"
      entityId={modalKey}
      entityCategory={meta.category}
      title={meta.title}
      subtitle={meta.subtitle}
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#1A1C1E]"
          >
            Close
          </button>
          <Link
            href={meta.href}
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
          >
            <span>{meta.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {renderContent()}
    </UniversalCardModal>
  );
}
