'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Flame,
  Heart,
  HeartHandshake,
  Home,
  Mail,
  MapPin,
  Plus,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { formatWeekendDateRange, formatWeekendName } from '@/lib/utils';
import { canAccessConfidentialVault } from '@/lib/rbac';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import { readLocalAdminReportDraft } from '@/lib/weekend-admin-report-firestore';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import { WeekendAdminReportBuilderModal } from '@/components/weekend/WeekendAdminReportBuilderModal';
import type { CandidatePipelineStage, WeekendBatch } from '@/types/communio';

export type Pillar1ModalKey =
  | 'pillar1_candidates_roster'
  | 'pillar1_presenting_team'
  | 'pillar1_prayer_couples'
  | 'pillar1_weekend_staging';

const AO2019_TALK_CHECKLIST = [
  { id: 't1', slot: 'Admin / Set 1', title: '1. Encounter with Self (Fri PM)' },
  { id: 't2', slot: 'Presenting Priest', title: '2. Sacrament of Matrimony / Holy Orders' },
  { id: 't3', slot: 'Set 2', title: '3. Awareness of Feelings (Sat AM)' },
  { id: 't4', slot: 'Admin / Set 1', title: '4. Listening & Dialogue Technique' },
  { id: 't5', slot: 'Set 3', title: '5. Loving & Trusting (Sat PM)' },
  { id: 't6', slot: 'Presenting Priest', title: '6. God’s Plan for Our Relationship' },
  { id: 't7', slot: 'Set 2', title: '7. Couple Prayer & Deepening (Sun AM)' },
  { id: 't8', slot: 'Set 3', title: '8. Living the Weekend / Community (Sun PM)' },
];

const WEEKEND_TIMETABLE = [
  { day: 'Fri', time: '6:30 PM', item: 'Check-In, Rooming & Opening Welcome' },
  { day: 'Fri', time: '8:00 PM', item: 'Talk 1: Encounter with Self & First Dialogue' },
  { day: 'Sat', time: '8:30 AM', item: 'Morning Prayer, Awareness of Feelings & Dialogue' },
  { day: 'Sat', time: '4:00 PM', item: 'Trust, Forgiveness & Evening Reconciliation' },
  { day: 'Sun', time: '9:30 AM', item: 'Love Letters / Palanca & Couple Prayer' },
  { day: 'Sun', time: '3:30 PM', item: 'Closing Eucharist & Salubong Community Welcome' },
];

function subscribeViewport(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VIEWPORT_MODE_EVENT, cb);
  window.addEventListener('resize', cb, { passive: true });
  return () => {
    window.removeEventListener(VIEWPORT_MODE_EVENT, cb);
    window.removeEventListener('resize', cb);
  };
}

function getIsPortraitSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const st = resolveActiveViewportState();
  return st.resolved === 'phone' || (st.resolved === 'tablet' && st.orientation === 'portrait');
}

function getServerPortraitSnapshot(): boolean {
  return false;
}

const MODAL_HEADER_META: Record<
  Pillar1ModalKey,
  {
    title: string;
    badge: string;
    subtitle: string;
    accentBorder: string;
    accentText: string;
    accentBg: string;
  }
> = {
  pillar1_candidates_roster: {
    title: 'answering the call',
    badge: 'Pillar 1 · Calm Teal Intake',
    subtitle: 'Candidates & Roster • Invitations, Intake & Care',
    accentBorder: 'border-[#00A3AD]/45',
    accentText: 'text-[#007a82]',
    accentBg: 'bg-[#00A3AD]',
  },
  pillar1_presenting_team: {
    title: 'guiding the journey',
    badge: 'Pillar 1 · Joyful Gold Formation',
    subtitle: 'Presenting Team • Couples, Priest & Talk Readiness',
    accentBorder: 'border-[#F0B323]/55',
    accentText: 'text-[#8C6400]',
    accentBg: 'bg-[#F0B323]',
  },
  pillar1_prayer_couples: {
    title: 'surrounding in love',
    badge: 'Pillar 1 · Coral-Rose Intercession',
    subtitle: 'Prayer Couples • 1:1 Pairs, Love Letters & Vigil',
    accentBorder: 'border-[#E06D5E]/45',
    accentText: 'text-[#B54638]',
    accentBg: 'bg-[#E06D5E]',
  },
  pillar1_weekend_staging: {
    title: 'sending forth',
    badge: 'Pillar 1 · Passionate Red Operations',
    subtitle: 'Weekend Staging • Salubong, Admin Report & Mission Handoff',
    accentBorder: 'border-[#CB333B]/45',
    accentText: 'text-[#CB333B]',
    accentBg: 'bg-[#CB333B]',
  },
};

export interface Pillar1ModalsProps {
  modalKey: Pillar1ModalKey | null;
  onClose: () => void;
  nextWeekend: WeekendBatch | null;
  onOpenCalendarModal: () => void;
  onOpenWeekendDetail: (weekendId: string) => void;
}

export function Pillar1Modals({
  modalKey,
  onClose,
  nextWeekend,
  onOpenCalendarModal,
  onOpenWeekendDetail,
}: Pillar1ModalsProps) {
  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    getServerPortraitSnapshot
  );

  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const updateCandidatePipelineStage = useCommunioStore((s) => s.updateCandidatePipelineStage);
  const updateCandidateRoom = useCommunioStore((s) => s.updateCandidateRoom);
  const toggleCandidatePalanca = useCommunioStore((s) => s.toggleCandidatePalanca);
  const toggleCandidatePrayerMatchFlag = useCommunioStore(
    (s) => s.toggleCandidatePrayerMatchFlag
  );
  const graduateCandidateToDirectory = useCommunioStore((s) => s.graduateCandidateToDirectory);
  const updateWeekendMinorDetails = useCommunioStore((s) => s.updateWeekendMinorDetails);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const matchPrayerCoupleOffer = useCommunioStore((s) => s.matchPrayerCoupleOffer);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const addPortalNotification = useCommunioStore((s) => s.addPortalNotification);

  const canSeeFinancial = canAccessConfidentialVault(activeRole);

  const activeWeekend = useMemo<WeekendBatch | null>(() => {
    if (nextWeekend) return nextWeekend;
    const upcoming = [...weekends]
      .filter((w) => w.status !== 'completed')
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
    return upcoming[0] ?? weekends[0] ?? null;
  }, [nextWeekend, weekends]);

  const wkCandidates = useMemo(
    () => (activeWeekend ? candidates.filter((c) => c.weekendId === activeWeekend.id) : []),
    [candidates, activeWeekend]
  );

  const wkPrayerOffers = useMemo(
    () =>
      activeWeekend
        ? (prayerCoupleOffers ?? []).filter((o) => o.weekendId === activeWeekend.id)
        : [],
    [prayerCoupleOffers, activeWeekend]
  );

  const coveredVigilHours = useMemo(() => {
    if (!activeWeekend) return 0;
    return new Set(
      prayerVigilSlots
        .filter((s) => s.weekendId === activeWeekend.id && s.confirmed)
        .map((s) => s.slotHour ?? s.timeSlot)
    ).size;
  }, [prayerVigilSlots, activeWeekend]);

  // Modal 1: Candidates & Roster local state
  const [candSearch, setCandSearch] = useState('');
  const [candFilter, setCandFilter] = useState<'all' | 'confirmed' | 'inquired' | 'clergy' | 'assisted'>('all');
  const [selectedCandId, setSelectedCandId] = useState<string | null>(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickHusband, setQuickHusband] = useState('');
  const [quickWife, setQuickWife] = useState('');
  const [quickParish, setQuickParish] = useState('');
  const [m1StatusMsg, setM1StatusMsg] = useState<string | null>(null);
  const [sheetsSyncing, setSheetsSyncing] = useState(false);

  // Modal 2: Presenting Team local state
  const [teamFilter, setTeamFilter] = useState<'all' | 'couples' | 'priest' | 'talks'>('all');
  const [talkReadyIds, setTalkReadyIds] = useState<string[]>(['t1', 't2', 't4']);
  const [teamStatusMsg, setTeamStatusMsg] = useState<string | null>(null);

  // Modal 3: Prayer Couples local state
  const [prayerSearch, setPrayerSearch] = useState('');
  const [prayerFilter, setPrayerFilter] = useState<'all' | 'unmatched' | 'letters_pending'>('all');
  const [welcomeCallsDone, setWelcomeCallsDone] = useState<Record<string, boolean>>({});
  const [prayerStatusMsg, setPrayerStatusMsg] = useState<string | null>(null);

  // Modal 4: Weekend Calendar & Staging local state
  const [stagingTab, setStagingTab] = useState<'schedule' | 'rooming' | 'salubong' | 'handoff'>(
    'schedule'
  );
  const [reportBuilderOpen, setReportBuilderOpen] = useState(false);
  const [handoffStatusMsg, setHandoffStatusMsg] = useState<string | null>(null);

  if (!modalKey) return null;

  const meta = MODAL_HEADER_META[modalKey];
  const weekendTitle = activeWeekend
    ? `${formatWeekendName(activeWeekend.startDate)} · ${activeWeekend.venueName || 'Villa Silvina'}`
    : 'No active Weekend scheduled';

  const notify = (setter: (v: string | null) => void, msg: string) => {
    setter(msg);
    window.setTimeout(() => setter(null), 3500);
  };

  // Filtered candidates for Modal 1
  const filteredCandidates = wkCandidates.filter((c) => {
    const q = candSearch.trim().toLowerCase();
    const matchesQ =
      !q ||
      c.husbandName.toLowerCase().includes(q) ||
      c.wifeName.toLowerCase().includes(q) ||
      (c.homeParish || '').toLowerCase().includes(q);
    if (!matchesQ) return false;
    if (candFilter === 'confirmed') return c.pipelineStage === 'confirmed' || c.checkedIn;
    if (candFilter === 'inquired') return c.pipelineStage === 'inquired';
    if (candFilter === 'clergy') return c.applicantType === 'priest' || c.applicantType === 'religious';
    if (candFilter === 'assisted') return canSeeFinancial && Boolean(c.needsFinancialAssistance);
    return true;
  });

  const activeSelectedCand =
    wkCandidates.find((c) => c.id === selectedCandId) ?? filteredCandidates[0] ?? null;

  const confirmedCount = wkCandidates.filter(
    (c) => c.pipelineStage === 'confirmed' || c.checkedIn
  ).length;
  const clergyCount = wkCandidates.filter(
    (c) => c.applicantType === 'priest' || c.applicantType === 'religious'
  ).length;
  const assistedCount = wkCandidates.filter((c) => Boolean(c.needsFinancialAssistance)).length;
  const liveInDefault = activeWeekend
    ? resolveWeekendMode(activeWeekend).startsWith('live_in')
    : true;
  const liveInCount = wkCandidates.filter((c) =>
    c.roomNumber ? c.roomNumber.toUpperCase() !== 'N/A' : liveInDefault
  ).length;
  const liveOutCount = Math.max(0, wkCandidates.length - liveInCount);

  const handleQuickAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWeekend || !quickHusband.trim() || !quickWife.trim()) return;
    addCandidate({
      weekendId: activeWeekend.id,
      applicantType: 'couple',
      husbandName: quickHusband.trim(),
      husbandNickname: quickHusband.trim().split(' ')[0],
      wifeName: quickWife.trim(),
      wifeNickname: quickWife.trim().split(' ')[0],
      contactNumber: '',
      homeParish: quickParish.trim() || 'Diocese of Parañaque',
      weddingAnniversary: '',
      dietaryRestrictions: 'None',
      medicalMobilityNotes: '',
      roomNumber: 'TBD',
      regFeeStatus: 'pending',
      amountPaid: 0,
      palancaReceived: false,
      pipelineStage: 'confirmed',
      sponsorCouple: '',
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
    });
    setQuickHusband('');
    setQuickWife('');
    setQuickParish('');
    setShowQuickAdd(false);
    notify(setM1StatusMsg, 'Candidate couple added to Weekend roster.');
  };

  const handleSheetsSync = async () => {
    if (!activeWeekend || sheetsSyncing) return;
    setSheetsSyncing(true);
    try {
      const res = await fetch('/api/sheets/registrations', {
        method: 'GET',
        credentials: 'same-origin',
      });
      if (res.ok) {
        notify(setM1StatusMsg, 'Master Directory (Form responses 1) is synced.');
      } else {
        notify(setM1StatusMsg, 'Open Full Weekend Workspace to authenticate Google Sheets.');
      }
    } catch {
      notify(setM1StatusMsg, 'Unable to reach Google Sheets sync endpoint.');
    } finally {
      setSheetsSyncing(false);
    }
  };

  const handleExportRosterCsv = () => {
    if (wkCandidates.length === 0) {
      notify(setM1StatusMsg, 'No candidates to export yet.');
      return;
    }
    const rows = [
      ['Husband', 'Wife', 'Parish', 'Stage', 'Room'],
      ...wkCandidates.map((c) => [
        c.husbandName,
        c.wifeName,
        c.homeParish || '',
        c.pipelineStage,
        c.roomNumber || 'TBD',
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wwme-roster-${activeWeekend?.startDate || 'weekend'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(setM1StatusMsg, 'Roster exported to CSV.');
  };

  const handleFinanceHandoff = () => {
    if (!canSeeFinancial || !activeWeekend) return;
    addPortalNotification({
      recipientRoles: ['pillar_structure', 'zet_couple'],
      eventType: 'general',
      title: `Pillar 4 Finance Handoff — ${formatWeekendName(activeWeekend.startDate)}`,
      message: `Pillar 1 flagged ${assistedCount} assisted couple(s) and ${confirmedCount} confirmed attendees for stewardship review.`,
      weekendCode: formatWeekendName(activeWeekend.startDate),
      href: '/structure/finance/weekends',
      channelsDispatched: ['in_app'],
    });
    notify(setM1StatusMsg, 'Finance handoff sent to Pillar 4 & ZET.');
  };

  // Modal 2 helpers
  const activePresenters = communityProfiles.filter(
    (p) => p.entityType === 'couple' && /presenting|commissioned|team/i.test(p.memberStatus || '')
  );
  const activePriests = communityProfiles.filter((p) => p.entityType === 'clergy_religious');
  const rookieNames = activeWeekend
    ? rookieWeekendRecords
        .filter((r) => r.weekendId === activeWeekend.id)
        .map((r) => formatCoupleName(r.presentingCoupleName))
    : [];
  const teamSlots = activeWeekend
    ? [
        {
          key: 'adminCouple' as const,
          roleLabel: 'Admin Presenting Couple (Set 1)',
          kind: 'couple' as const,
          name: activeWeekend.adminCouple || activeWeekend.presentingCouple1 || '',
          talks: ['t1', 't4'],
        },
        {
          key: 'presentingCouple2' as const,
          roleLabel: 'Presenting Couple 2 (Set 2)',
          kind: 'couple' as const,
          name: activeWeekend.presentingCouple2 || '',
          talks: ['t3', 't7'],
        },
        {
          key: 'presentingCouple3' as const,
          roleLabel: 'Presenting Couple 3 (Set 3)',
          kind: 'couple' as const,
          name: activeWeekend.presentingCouple3 || '',
          talks: ['t5', 't8'],
        },
        {
          key: 'presentingPriest' as const,
          roleLabel: 'Presenting Priest',
          kind: 'priest' as const,
          name: activeWeekend.presentingPriest || '',
          talks: ['t2', 't6'],
        },
      ]
    : [];
  const assignedSlotsCount = teamSlots.filter((s) => Boolean(s.name.trim())).length;

  // Modal 3 helpers (Strict First-Names-Only Privacy!)
  const firstNamesOnly = (h: string, w: string, hNick?: string, wNick?: string) => {
    const hFirst = (hNick || h.split(/\s+/)[0] || 'Husband').trim();
    const wFirst = (wNick || w.split(/\s+/)[0] || 'Wife').trim();
    return `${hFirst} ❤️ ${wFirst}`;
  };

  const pairingRows = wkCandidates.map((cand) => {
    const matchedOffer = wkPrayerOffers.find((o) => o.matchedCandidateId === cand.id) ?? null;
    const firstLabel = firstNamesOnly(
      cand.husbandName,
      cand.wifeName,
      cand.husbandNickname,
      cand.wifeNickname
    );
    return {
      cand,
      firstLabel,
      matchedOffer,
      welcomeDone: Boolean(welcomeCallsDone[cand.id]),
    };
  });

  const matchedPairsCount = pairingRows.filter((r) => Boolean(r.matchedOffer)).length;
  const matchPct =
    wkCandidates.length > 0 ? Math.round((matchedPairsCount / wkCandidates.length) * 100) : 0;
  const lettersCollected = wkCandidates.filter((c) => c.palancaReceived).length;
  const welcomeDoneCount = pairingRows.filter((r) => r.welcomeDone).length;

  const filteredPairings = pairingRows.filter((r) => {
    const q = prayerSearch.trim().toLowerCase();
    if (
      q &&
      !r.firstLabel.toLowerCase().includes(q) &&
      !(r.matchedOffer?.prayerCoupleName || '').toLowerCase().includes(q)
    ) {
      return false;
    }
    if (prayerFilter === 'unmatched') return !r.matchedOffer;
    if (prayerFilter === 'letters_pending') return !r.cand.palancaReceived;
    return true;
  });

  const handleAutoMatchPrayerPairs = () => {
    const unmatchedOffers = wkPrayerOffers.filter((o) => !o.matchedCandidateId);
    const unmatchedCands = pairingRows.filter((r) => !r.matchedOffer);
    let count = 0;
    for (let i = 0; i < Math.min(unmatchedOffers.length, unmatchedCands.length); i++) {
      matchPrayerCoupleOffer(
        unmatchedOffers[i].id,
        unmatchedCands[i].cand.id,
        unmatchedCands[i].firstLabel
      );
      count++;
    }
    notify(
      setPrayerStatusMsg,
      count > 0
        ? `Auto-matched ${count} Prayer Couple pair(s) (first names only).`
        : 'All available Prayer Couple offers are already paired.'
    );
  };

  // Modal 4 helpers
  const daysToGo = activeWeekend
    ? Math.max(
        0,
        Math.ceil(
          (new Date(`${activeWeekend.startDate}T00:00:00`).getTime() - Date.now()) /
            (1000 * 60 * 60 * 24)
        )
      )
    : 0;
  const roomsAssignedCount = wkCandidates.filter(
    (c) => c.roomNumber && c.roomNumber !== 'TBD' && c.roomNumber !== 'N/A'
  ).length;
  const salubongCount = wkPrayerOffers.filter((o) => o.canAttendSalubong).length;
  const adminReportStatus = activeWeekend
    ? readLocalAdminReportDraft(activeWeekend.id)?.status ?? 'draft'
    : 'draft';

  const handleGraduateAllToPillar3 = () => {
    const targetCircleId = loveCircles[0]?.id ?? 'lc-default';
    let graduated = 0;
    for (const c of wkCandidates) {
      if (!c.graduatedToDirectory) {
        graduateCandidateToDirectory(c.id, targetCircleId);
        graduated++;
      }
    }
    notify(
      setHandoffStatusMsg,
      graduated > 0
        ? `Handed off ${graduated} graduate couple(s) to Pillar 3 Kindling the Flame (4th-Night & Bridging).`
        : 'All candidates are already handed off to Pillar 3 Kindling the Flame.'
    );
  };

  return (
    <>
      <Dialog.Root
        modal={false}
        open={Boolean(modalKey)}
        onOpenChange={(isOpen) => {
          if (!isOpen) onClose();
        }}
      >
        <Dialog.Portal>
          <div
            data-modal-overlay="true"
            aria-hidden="true"
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm"
          />
          <Dialog.Content
            onInteractOutside={(e) => e.preventDefault()}
            data-universal-modal="true"
            className={
              isPortrait
                ? 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-1.5rem)] max-w-lg max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl'
                : 'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[92vw] max-w-5xl max-h-[88svh] flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl'
            }
          >
            {/* Slim Sticky Header */}
            <div className="relative shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white px-4 py-2.5 sm:px-6 sm:py-3.5">
              <div className="flex items-start justify-between gap-2 min-w-0">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className={`text-[10px] font-semibold uppercase tracking-wider truncate ${meta.accentText}`}>
                    {meta.badge}
                  </p>
                  <Dialog.Title className="font-heading text-base sm:text-xl font-medium lowercase text-[#1A1C1E] leading-tight truncate">
                    {meta.title}
                  </Dialog.Title>
                  <Dialog.Description className="text-xs text-[#53565A] truncate">
                    {meta.subtitle} · {weekendTitle}
                  </Dialog.Description>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close modal"
                    className="inline-flex min-h-[44px] min-w-[44px] -mr-2 -mt-1 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B]"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </Dialog.Close>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-4 py-3 sm:px-6 sm:py-4 space-y-3">
              {/* ================= MODAL 1: CANDIDATES & ROSTER ================= */}
              {modalKey === 'pillar1_candidates_roster' && (
                <>
                  {/* 4 Compact Stat Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                      <p className="text-[10px] font-medium text-[#007a82]">Confirmed</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {confirmedCount} <span className="text-[10px] font-normal text-[#53565A]">({liveInCount} in/{liveOutCount} out)</span>
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                      <p className="text-[10px] font-medium text-[#53565A]">Priest / Clergy</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{clergyCount}</p>
                    </div>
                    {canSeeFinancial ? (
                      <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5">
                        <p className="text-[10px] font-medium text-[#8C6400]">Assisted</p>
                        <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">{assistedCount}</p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                        <p className="text-[10px] font-medium text-[#53565A]">Checked In</p>
                        <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                          {wkCandidates.filter((c) => c.checkedIn).length}
                        </p>
                      </div>
                    )}
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                      <p className="text-[10px] font-medium text-emerald-800">Sheets Synced</p>
                      <p className="text-base font-semibold text-emerald-900">Form responses 1</p>
                    </div>
                  </div>

                  {m1StatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {m1StatusMsg}
                    </div>
                  )}

                  {/* Single-Row Inline Toolbar */}
                  <div className="flex items-center gap-1.5">
                    <div className="relative min-w-0 flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={candSearch}
                        onChange={(e) => setCandSearch(e.target.value)}
                        placeholder="Search candidates..."
                        className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs text-[#1A1C1E] focus:border-[#00A3AD] focus:outline-none"
                      />
                    </div>
                    <select
                      aria-label="Filter candidates"
                      value={candFilter}
                      onChange={(e) => setCandFilter(e.target.value as typeof candFilter)}
                      className="h-9 shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#53565A] focus:outline-none"
                    >
                      <option value="all">All</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="inquired">Inquired</option>
                      <option value="clergy">Clergy</option>
                      {canSeeFinancial && <option value="assisted">Assisted</option>}
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowQuickAdd((p) => !p)}
                      className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>

                  {showQuickAdd && (
                    <form
                      onSubmit={handleQuickAddCandidate}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3 sm:grid-cols-4"
                    >
                      <input
                        type="text"
                        required
                        value={quickHusband}
                        onChange={(e) => setQuickHusband(e.target.value)}
                        placeholder="Husband Name *"
                        className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        required
                        value={quickWife}
                        onChange={(e) => setQuickWife(e.target.value)}
                        placeholder="Wife Name *"
                        className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                      />
                      <input
                        type="text"
                        value={quickParish}
                        onChange={(e) => setQuickParish(e.target.value)}
                        placeholder="Parish / Notes"
                        className="min-h-[40px] rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                      />
                      <button
                        type="submit"
                        className="min-h-[40px] cursor-pointer rounded-lg bg-[#00A3AD] px-3 text-xs font-semibold text-white hover:bg-[#00868e]"
                      >
                        Save Couple
                      </button>
                    </form>
                  )}

                  {isPortrait ? (
                    <div className="space-y-2">
                      {filteredCandidates.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                          No candidates match your filter.
                        </p>
                      ) : (
                        filteredCandidates.map((c) => {
                          const isClergy = c.applicantType === 'priest' || c.applicantType === 'religious';
                          return (
                            <div
                              key={c.id}
                              className="rounded-xl border border-gray-200 bg-white p-3 space-y-1.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="min-w-0 flex-1 text-sm font-semibold text-[#1A1C1E] break-words">
                                  {isClergy ? c.husbandName : formatCoupleName(c.husbandName, c.wifeName)}
                                </p>
                                <span className="shrink-0 rounded-full border border-[#00A3AD]/35 bg-[#F2FBFB] px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                                  {c.pipelineStage}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#53565A]">
                                <span>{c.homeParish || 'Diocese of Parañaque'}</span>
                                <span>· Room: {c.roomNumber || 'TBD'}</span>
                                {c.contactNumber && <span>· {c.contactNumber}</span>}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                {isClergy && (
                                  <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-800">
                                    Clergy
                                  </span>
                                )}
                                {canSeeFinancial && c.regFeeStatus === 'paid' && (
                                  <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                    Paid
                                  </span>
                                )}
                                {canSeeFinancial && c.needsFinancialAssistance && (
                                  <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                    Assisted
                                  </span>
                                )}
                                {c.pipelineStage !== 'confirmed' && (
                                  <button
                                    type="button"
                                    onClick={() => updateCandidatePipelineStage(c.id, 'confirmed')}
                                    className="ml-auto inline-flex h-8 cursor-pointer items-center rounded-lg bg-[#00A3AD] px-2.5 text-[11px] font-semibold text-white"
                                  >
                                    Confirm
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-12 gap-5">
                      <div className="col-span-8 overflow-hidden rounded-xl border border-gray-200 bg-white">
                        <div className="max-h-[48vh] overflow-y-auto divide-y divide-gray-100">
                          {filteredCandidates.map((c) => {
                            const isSelected = activeSelectedCand?.id === c.id;
                            const isClergy = c.applicantType === 'priest' || c.applicantType === 'religious';
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setSelectedCandId(c.id)}
                                className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left text-xs transition-colors ${
                                  isSelected ? 'bg-[#F2FBFB]' : 'hover:bg-[#FAF9F6]'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="truncate font-semibold text-[#1A1C1E]">
                                    {isClergy ? c.husbandName : formatCoupleName(c.husbandName, c.wifeName)}
                                  </p>
                                  <p className="truncate text-[11px] text-[#53565A]">
                                    {c.homeParish || 'Diocese of Parañaque'} · Room {c.roomNumber || 'TBD'}
                                  </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  {canSeeFinancial && c.needsFinancialAssistance && (
                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                                      Assisted
                                    </span>
                                  )}
                                  {canSeeFinancial && c.regFeeStatus === 'paid' && (
                                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                      Paid
                                    </span>
                                  )}
                                  <span className="rounded-full border border-[#00A3AD]/35 bg-white px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                                    {c.pipelineStage}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Right Pane: Live Detail & Status Editor */}
                      <div className="col-span-4 rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 space-y-3">
                        {activeSelectedCand ? (
                          <>
                            <div>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
                                Attendee Inspector
                              </p>
                              <p className="mt-0.5 text-sm font-semibold text-[#1A1C1E] break-words">
                                {formatCoupleName(
                                  activeSelectedCand.husbandName,
                                  activeSelectedCand.wifeName
                                )}
                              </p>
                              <p className="text-[11px] text-[#53565A]">
                                {activeSelectedCand.contactNumber || 'No phone on file'}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[11px] font-semibold text-[#53565A]">
                                Pipeline Stage
                              </label>
                              <select
                                value={activeSelectedCand.pipelineStage}
                                onChange={(e) =>
                                  updateCandidatePipelineStage(
                                    activeSelectedCand.id,
                                    e.target.value as CandidatePipelineStage
                                  )
                                }
                                className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                              >
                                <option value="inquired">Inquired</option>
                                <option value="invited_sponsor">Invited / Sponsor</option>
                                <option value="confirmed">Confirmed</option>
                                <option value="deposit_paid">Deposit Paid</option>
                                <option value="room_assigned">Room Assigned</option>
                                <option value="ready">Ready</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="block text-[11px] font-semibold text-[#53565A]">
                                Room / Housing (use N/A for Live-Out)
                              </label>
                              <input
                                type="text"
                                value={activeSelectedCand.roomNumber}
                                onChange={(e) =>
                                  updateCandidateRoom(activeSelectedCand.id, e.target.value)
                                }
                                className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
                              />
                            </div>
                            {canSeeFinancial && (
                              <button
                                type="button"
                                onClick={handleFinanceHandoff}
                                className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#F0B323]/60 bg-[#FFF7E0] px-3 text-xs font-semibold text-[#7A5800] hover:bg-[#F0B323]/25"
                              >
                                <Wallet className="h-3.5 w-3.5" />
                                Trigger Finance Handoff
                              </button>
                            )}
                          </>
                        ) : (
                          <p className="text-xs text-[#53565A]">Select a candidate to inspect.</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* ================= MODAL 2: PRESENTING TEAM ================= */}
              {modalKey === 'pillar1_presenting_team' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-2.5">
                      <p className="text-[10px] font-medium text-[#8C6400]">Team Assigned</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {assignedSlotsCount}/4 Slots
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                      <p className="text-[10px] font-medium text-[#53565A]">Admin Couple</p>
                      <p className="truncate text-xs font-semibold text-[#1A1C1E]">
                        {activeWeekend?.adminCouple
                          ? formatCoupleName(activeWeekend.adminCouple)
                          : 'TBA'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                      <p className="text-[10px] font-medium text-[#007a82]">Talks Ready</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {talkReadyIds.length}/{AO2019_TALK_CHECKLIST.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5">
                      <p className="text-[10px] font-medium text-[#CB333B]">Rookie Alert</p>
                      <p className="truncate text-xs font-semibold text-[#1A1C1E]">
                        {rookieNames.length > 0 ? rookieNames[0] : 'None flagged'}
                      </p>
                    </div>
                  </div>

                  {teamStatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {teamStatusMsg}
                    </div>
                  )}

                  {isPortrait && (
                    <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto py-0.5">
                      {(
                        [
                          ['all', 'All Team'],
                          ['couples', 'Couples'],
                          ['priest', 'Priest'],
                          ['talks', 'Talk Checklist'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setTeamFilter(k)}
                          className={`h-8 shrink-0 cursor-pointer rounded-full px-3 text-xs font-medium whitespace-nowrap ${
                            teamFilter === k
                              ? 'bg-[#F0B323] text-slate-900 font-semibold'
                              : 'border border-gray-200 bg-white text-[#53565A]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className={isPortrait ? 'space-y-3' : 'grid grid-cols-12 gap-5'}>
                    {(!isPortrait || teamFilter !== 'talks') && (
                      <div className={isPortrait ? 'space-y-2' : 'col-span-6 space-y-2.5'}>
                        {teamSlots
                          .filter((s) => {
                            if (!isPortrait || teamFilter === 'all') return true;
                            if (teamFilter === 'couples') return s.kind === 'couple';
                            return s.kind === 'priest';
                          })
                          .map((slot) => {
                            const options =
                              slot.kind === 'couple' ? activePresenters : activePriests;
                            return (
                              <div
                                key={slot.key}
                                className="rounded-xl border border-gray-200 bg-white p-3 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-[11px] font-semibold text-[#8C6400]">
                                    {slot.roleLabel}
                                  </p>
                                  <span className="rounded-full bg-[#FFFDF4] border border-[#F0B323]/40 px-2 py-0.5 text-[10px] font-medium text-[#8C6400]">
                                    {slot.talks.length} AO 2019 Talks
                                  </span>
                                </div>
                                <p className="text-sm font-semibold text-[#1A1C1E]">
                                  {slot.name ? formatCoupleName(slot.name) : 'Open Slot · TBA'}
                                </p>
                                {activeWeekend && options.length > 0 && (
                                  <select
                                    aria-label={`Assign ${slot.roleLabel}`}
                                    value=""
                                    onChange={(e) => {
                                      if (!e.target.value) return;
                                      updateWeekendMinorDetails(activeWeekend.id, {
                                        [slot.key]: e.target.value,
                                        ...(slot.key === 'adminCouple'
                                          ? { presentingCouple1: e.target.value }
                                          : {}),
                                      });
                                      notify(
                                        setTeamStatusMsg,
                                        `Assigned ${formatCoupleName(e.target.value)} to ${slot.roleLabel}.`
                                      );
                                    }}
                                    className="h-9 w-full rounded-lg border border-gray-200 bg-[#FAF9F6] px-2.5 text-xs text-[#53565A]"
                                  >
                                    <option value="">Swap / Assign from Pillar 2 Roster…</option>
                                    {options.map((p) => (
                                      <option key={p.id} value={p.displayName}>
                                        {formatCoupleName(p.displayName)}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    )}

                    {(!isPortrait || teamFilter === 'talks') && (
                      <div className={isPortrait ? 'space-y-2' : 'col-span-6 space-y-2'}>
                        <p className="text-xs font-semibold text-[#1A1C1E]">
                          AO 2019 Talk Readiness &amp; Rehearsal Checklist
                        </p>
                        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                          {AO2019_TALK_CHECKLIST.map((t) => {
                            const ready = talkReadyIds.includes(t.id);
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() =>
                                  setTalkReadyIds((prev) =>
                                    prev.includes(t.id)
                                      ? prev.filter((x) => x !== t.id)
                                      : [...prev, t.id]
                                  )
                                }
                                className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-xs hover:bg-[#FAF9F6]"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-[#1A1C1E] truncate">{t.title}</p>
                                  <p className="text-[10px] text-[#53565A]">{t.slot}</p>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                    ready
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'bg-amber-50 text-amber-800'
                                  }`}
                                >
                                  {ready ? 'Ready ✓' : 'Preparing'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ================= MODAL 3: PRAYER COUPLES ================= */}
              {modalKey === 'pillar1_prayer_couples' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="rounded-xl border border-[#E06D5E]/40 bg-[#FFF5F3] p-2.5">
                      <p className="text-[10px] font-medium text-[#B54638]">Pairs Matched</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {matchedPairsCount}/{wkCandidates.length} ({matchPct}%)
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                      <p className="text-[10px] font-medium text-[#53565A]">Love Letters</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {lettersCollected}/{wkCandidates.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                      <p className="text-[10px] font-medium text-[#007a82]">Vigil Hours</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {coveredVigilHours}/24 hrs
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5">
                      <p className="text-[10px] font-medium text-emerald-800">Welcome Calls</p>
                      <p className="text-base font-semibold text-emerald-900 tabular-nums">
                        {welcomeDoneCount}/{wkCandidates.length}
                      </p>
                    </div>
                  </div>

                  {prayerStatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {prayerStatusMsg}
                    </div>
                  )}

                  {/* Inline Search + Filter Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="relative min-w-[160px] flex-1">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={prayerSearch}
                        onChange={(e) => setPrayerSearch(e.target.value)}
                        placeholder="Search first names..."
                        className="h-8 w-full rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                      />
                    </div>
                    <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                      {(
                        [
                          ['all', 'All Pairs'],
                          ['unmatched', 'Unmatched'],
                          ['letters_pending', 'Letters Pending'],
                        ] as const
                      ).map(([k, label]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setPrayerFilter(k)}
                          className={`h-8 shrink-0 cursor-pointer rounded-full px-2.5 text-xs font-medium whitespace-nowrap ${
                            prayerFilter === k
                              ? 'bg-[#E06D5E] text-white'
                              : 'border border-gray-200 bg-white text-[#53565A]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={isPortrait ? 'space-y-2' : 'grid grid-cols-12 gap-5'}>
                    <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                      {filteredPairings.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                          No candidate pairs match this filter.
                        </p>
                      ) : (
                        filteredPairings.map(({ cand, firstLabel, matchedOffer, welcomeDone }) => (
                          <div
                            key={cand.id}
                            className="rounded-xl border border-gray-200 bg-white p-3 space-y-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-[#1A1C1E]">{firstLabel}</p>
                              <span className="text-[11px] font-medium text-[#B54638]">
                                {matchedOffer
                                  ? `Prayer: ${formatCoupleName(matchedOffer.prayerCoupleName)}`
                                  : 'Unmatched'}
                              </span>
                            </div>
                            {wkPrayerOffers.length > 0 && !matchedOffer && (
                              <select
                                aria-label={`Assign prayer couple for ${firstLabel}`}
                                value=""
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  matchPrayerCoupleOffer(e.target.value, cand.id, firstLabel);
                                }}
                                className="h-8 w-full rounded-lg border border-gray-200 bg-[#FAF9F6] px-2 text-xs"
                              >
                                <option value="">Assign Prayer Couple…</option>
                                {wkPrayerOffers.map((o) => (
                                  <option key={o.id} value={o.id}>
                                    {formatCoupleName(o.prayerCoupleName)}
                                  </option>
                                ))}
                              </select>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleCandidatePalanca(cand.id)}
                                className={`h-8 cursor-pointer rounded-lg px-2.5 text-[11px] font-medium ${
                                  cand.palancaReceived
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'border border-gray-200 bg-white text-[#53565A]'
                                }`}
                              >
                                {cand.palancaReceived ? 'Letters Received ✓' : 'Mark Letters'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setWelcomeCallsDone((p) => ({ ...p, [cand.id]: !p[cand.id] }))
                                }
                                className={`h-8 cursor-pointer rounded-lg px-2.5 text-[11px] font-medium ${
                                  welcomeDone
                                    ? 'bg-[#F2FBFB] text-[#007a82] border border-[#00A3AD]/35'
                                    : 'border border-gray-200 bg-white text-[#53565A]'
                                }`}
                              >
                                {welcomeDone ? 'Welcome Call ✓' : 'Welcome Call'}
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {!isPortrait && (
                      <div className="col-span-5 rounded-xl border border-[#E06D5E]/30 bg-[#FFF5F3]/60 p-4 space-y-3">
                        <p className="text-xs font-semibold text-[#B54638]">
                          24-Hour Weekend Prayer Vigil &amp; Palanca Summary
                        </p>
                        <p className="text-xs text-[#53565A] leading-relaxed">
                          Candidate privacy is strictly enforced: Prayer Couples only ever see{' '}
                          <strong>first names</strong> ({firstNamesOnly('Juan', 'Maria')}).
                        </p>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span>1:1 Pairs Matched</span>
                            <strong>{matchPct}%</strong>
                          </div>
                          <div className="flex justify-between">
                            <span>Love Letters / Palanca</span>
                            <strong>
                              {lettersCollected} / {wkCandidates.length}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span>24h Vigil Slots</span>
                            <strong>{coveredVigilHours} / 24 hrs</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleAutoMatchPrayerPairs}
                          className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-3 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Auto-Match Unpaired Couples
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* ================= MODAL 4: WEEKEND CALENDAR & STAGING ================= */}
              {modalKey === 'pillar1_weekend_staging' && (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                    <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5">
                      <p className="text-[10px] font-medium text-[#CB333B]">Countdown</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {daysToGo} Days
                      </p>
                    </div>
                    <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5">
                      <p className="text-[10px] font-medium text-[#53565A]">Rooms Assigned</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {roomsAssignedCount}/{wkCandidates.length}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5">
                      <p className="text-[10px] font-medium text-[#007a82]">Salubong Team</p>
                      <p className="text-base font-semibold text-[#1A1C1E] tabular-nums">
                        {salubongCount} RSVPs
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5">
                      <p className="text-[10px] font-medium text-[#8C6400]">Admin Report</p>
                      <p className="text-xs font-semibold capitalize text-[#1A1C1E]">
                        {adminReportStatus.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>

                  {handoffStatusMsg && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
                      {handoffStatusMsg}
                    </div>
                  )}

                  {/* Sleek 4-Tab Bar */}
                  <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-xl bg-slate-100 p-1">
                    {(
                      [
                        ['schedule', 'Schedule'],
                        ['rooming', 'Rooming & Tags'],
                        ['salubong', 'Salubong'],
                        ['handoff', 'Report & Handoff'],
                      ] as const
                    ).map(([tabKey, label]) => (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => setStagingTab(tabKey)}
                        className={`h-8 flex-1 shrink-0 cursor-pointer rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-all ${
                          stagingTab === tabKey
                            ? 'bg-[#CB333B] text-white shadow-xs'
                            : 'text-[#53565A] hover:text-[#CB333B]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className={isPortrait ? 'space-y-3' : 'grid grid-cols-12 gap-5'}>
                    <div className={isPortrait ? 'space-y-2.5' : 'col-span-7 space-y-3'}>
                      {stagingTab === 'schedule' && (
                        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                          {WEEKEND_TIMETABLE.map((row) => (
                            <div
                              key={row.item}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="shrink-0 rounded-md bg-[#FFF5F5] px-2 py-0.5 text-[10px] font-semibold text-[#CB333B]">
                                  {row.day}
                                </span>
                                <span className="truncate font-medium text-[#1A1C1E]">
                                  {row.item}
                                </span>
                              </div>
                              <span className="shrink-0 text-[11px] text-[#53565A] tabular-nums">
                                {row.time}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}

                      {stagingTab === 'rooming' && (
                        <div className="space-y-2">
                          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                            {wkCandidates.slice(0, 8).map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-[#1A1C1E]">
                                    {formatCoupleName(c.husbandName, c.wifeName)}
                                  </p>
                                  <p className="truncate text-[10px] text-[#53565A]">
                                    Dietary: {c.dietaryRestrictions || 'None'}
                                  </p>
                                </div>
                                <input
                                  type="text"
                                  aria-label={`Room for ${c.husbandName}`}
                                  value={c.roomNumber}
                                  onChange={(e) => updateCandidateRoom(c.id, e.target.value)}
                                  className="h-8 w-20 rounded-lg border border-gray-200 px-2 text-center text-xs"
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {stagingTab === 'salubong' && (
                        <div className="space-y-2">
                          {wkCandidates.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-gray-200 p-4 text-center text-xs text-[#53565A]">
                              No candidates scheduled for Salubong yet.
                            </p>
                          ) : (
                            wkCandidates.map((c) => (
                              <div
                                key={c.id}
                                className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs"
                              >
                                <span className="font-semibold text-[#1A1C1E]">
                                  {formatCoupleName(c.husbandName, c.wifeName)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleCandidatePrayerMatchFlag(
                                      c.id,
                                      'confirmedAttendingSalubong'
                                    )
                                  }
                                  className={`h-8 cursor-pointer rounded-lg px-2.5 text-[11px] font-semibold ${
                                    c.graduatedToDirectory
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : 'border border-gray-200 text-[#53565A]'
                                  }`}
                                >
                                  {c.graduatedToDirectory ? 'Graduated ✓' : 'Welcome Ready'}
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {stagingTab === 'handoff' && isPortrait && (
                        <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-3.5 space-y-2.5 text-xs">
                          <p className="font-semibold text-[#CB333B]">
                            Post-Weekend Admin Report &amp; Kindling the Flame Handoff
                          </p>
                          <p className="text-[#53565A] leading-relaxed">
                            Compile the 4-step Weekend Admin Report with Presenting Team &amp; Priest
                            inputs, then hand off graduates to Pillar 3&apos;s{' '}
                            <strong>Kindling the Flame</strong> (4th-Night &amp; Bridging).
                          </p>
                        </div>
                      )}
                    </div>

                    {!isPortrait && (
                      <div className="col-span-5 rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5]/60 p-4 space-y-3">
                        <p className="text-xs font-semibold text-[#CB333B]">
                          Post-Weekend Completion &amp; Mission Handoff
                        </p>
                        <p className="text-xs text-[#53565A] leading-relaxed">
                          Launch the 4-step Weekend Admin Report Builder or transfer graduated couples
                          and priests to Pillar 3&apos;s <strong>Kindling the Flame</strong>{' '}
                          (4th-Night &amp; Bridging).
                        </p>
                        <button
                          type="button"
                          onClick={() => setReportBuilderOpen(true)}
                          className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-3 text-xs font-semibold text-white hover:bg-[#B02A31]"
                        >
                          <FileText className="h-4 w-4" />
                          Open 4-Step Admin Report Builder
                        </button>
                        <button
                          type="button"
                          onClick={handleGraduateAllToPillar3}
                          className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#00A3AD] bg-white px-3 text-xs font-semibold text-[#007a82] hover:bg-[#F2FBFB]"
                        >
                          <HeartHandshake className="h-4 w-4" />
                          Hand Off to Kindling the Flame (Pillar 3)
                        </button>
                        {activeWeekend && (
                          <div className="flex items-center justify-between pt-1 text-[11px]">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenCalendarModal();
                              }}
                              className="cursor-pointer font-semibold text-[#53565A] underline"
                            >
                              Full Month Calendar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenWeekendDetail(activeWeekend.id);
                              }}
                              className="cursor-pointer font-semibold text-[#CB333B] underline"
                            >
                              Weekend Dossier →
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-4 py-2.5 sm:px-6 safe-pb">
              {modalKey === 'pillar1_candidates_roster' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleExportRosterCsv}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleSheetsSync}
                      disabled={sheetsSyncing}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800"
                    >
                      <FileSpreadsheet className="h-3.5 w-3.5" />
                      <span>{sheetsSyncing ? 'Syncing…' : 'Sheets Sync'}</span>
                    </button>
                  </div>
                  {canSeeFinancial && (
                    <button
                      type="button"
                      onClick={handleFinanceHandoff}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 text-xs font-semibold text-white hover:bg-[#00868e]"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      <span>Finance Handoff</span>
                    </button>
                  )}
                </div>
              )}

              {modalKey === 'pillar1_presenting_team' && (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    href="/teams"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 text-xs font-semibold text-[#53565A]"
                  >
                    Open Pillar 2 Roster
                  </Link>
                  <Link
                    href="/library"
                    onClick={onClose}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#F0B323] px-4 text-xs font-semibold text-slate-900"
                  >
                    AO 2019 Talk Outlines
                  </Link>
                </div>
              )}

              {modalKey === 'pillar1_prayer_couples' && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleAutoMatchPrayerPairs}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-4 text-xs font-semibold text-white hover:bg-[#c85b4c]"
                  >
                    <Sparkles className="h-4 w-4" />
                    Auto-Match / Assign Prayer Pairs
                  </button>
                </div>
              )}

              {modalKey === 'pillar1_weekend_staging' && (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {activeWeekend && (
                    <Link
                      href={`/weekends/${activeWeekend.id}/nametags`}
                      onClick={onClose}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A]"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Nametags</span>
                    </Link>
                  )}
                  <div className="flex items-center gap-1.5 ml-auto">
                    <button
                      type="button"
                      onClick={() => setReportBuilderOpen(true)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white hover:bg-[#B02A31]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Admin Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGraduateAllToPillar3}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#00A3AD] bg-white px-3 text-xs font-semibold text-[#007a82]"
                    >
                      <HeartHandshake className="h-3.5 w-3.5" />
                      <span>Handoff P3</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <WeekendAdminReportBuilderModal
        open={reportBuilderOpen}
        onClose={() => setReportBuilderOpen(false)}
        weekendId={activeWeekend?.id ?? null}
      />
    </>
  );
}
