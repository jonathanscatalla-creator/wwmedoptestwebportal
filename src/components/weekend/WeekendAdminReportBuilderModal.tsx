'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Archive,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCopy,
  FileText,
  Heart,
  Laptop,
  Lock,
  MessageSquarePlus,
  Printer,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { formatPHP, formatWeekendDateRange, formatWeekendName } from '@/lib/utils';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import { resolveWeekendMode } from '@/lib/weekend-modes';
import { DEFAULT_WEEKEND_VENUE_NAME } from '@/lib/venues';
import {
  archiveWeekendAdminReportBuilder,
  readLocalAdminReportDraft,
  saveWeekendAdminReportBuilder,
  subscribeWeekendAdminReportBuilder,
  type AdminReportBuilderDraft,
  type PastWeekendArchiveSummary,
  type TeamContributorKey,
  type TeamInputEntry,
} from '@/lib/weekend-admin-report-firestore';
import type { WeekendBatch } from '@/types/communio';

type ReportScreenMode = 'phone' | 'tablet-portrait' | 'tablet-landscape' | 'desktop';
type StepNumber = 1 | 2 | 3 | 4;

const STEP_META: Array<{ step: StepNumber; shortLabel: string; title: string }> = [
  { step: 1, shortLabel: '1. Attendance', title: 'Attendance & Roster Summary' },
  { step: 2, shortLabel: '2. Team & Talks', title: 'Presenting Team, Talks & Spiritual Support' },
  { step: 3, shortLabel: '3. Reflections', title: 'Collaborative Narrative Reflections' },
  { step: 4, shortLabel: '4. Sign-Off', title: 'Financial Handoff, Sign-Off & Archive' },
];

const TEAM_CONTRIBUTOR_LABELS: Record<TeamContributorKey, string> = {
  admin_couple: 'Admin Couple',
  couple_2: 'Couple 2',
  couple_3: 'Couple 3',
  presenting_priest: 'Presenting Priest',
};

const INPUT_SECTION_LABELS: Record<TeamInputEntry['section'], string> = {
  venue_logistics: 'Venue, Food & Logistics',
  talks_pastoral: 'Talks, Pastoral & Spiritual Highlights',
  priest_notes: "Presenting Priest's Pastoral & Liturgical Notes",
  recommendations: 'Recommendations for Next Weekend & Board',
};

function subscribeViewportMode(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VIEWPORT_MODE_EVENT, callback);
  window.addEventListener('resize', callback, { passive: true });
  return () => {
    window.removeEventListener(VIEWPORT_MODE_EVENT, callback);
    window.removeEventListener('resize', callback);
  };
}

function getViewportScreenModeSnapshot(): ReportScreenMode {
  if (typeof window === 'undefined') return 'desktop';
  const state = resolveActiveViewportState();
  if (state.resolved === 'phone') return 'phone';
  if (state.resolved === 'tablet') {
    return state.orientation === 'portrait' ? 'tablet-portrait' : 'tablet-landscape';
  }
  return 'desktop';
}

function getServerScreenModeSnapshot(): ReportScreenMode {
  return 'desktop';
}

export interface WeekendAdminReportBuilderModalProps {
  open: boolean;
  onClose: () => void;
  weekendId: string | null;
}

export function WeekendAdminReportBuilderModal({
  open,
  onClose,
  weekendId,
}: WeekendAdminReportBuilderModalProps) {
  const weekends = useCommunioStore((s) => s.weekends);
  const selectedWeekend = useMemo<WeekendBatch | null>(() => {
    if (weekendId) {
      const exact = weekends.find((w) => w.id === weekendId);
      if (exact) return exact;
    }
    return weekends[0] ?? null;
  }, [weekends, weekendId]);

  if (!open || !selectedWeekend) return null;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-xs" />
        <Dialog.Content
          aria-describedby="weekend-admin-report-builder-desc"
          data-universal-modal="true"
          className="fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-1.5rem)] max-w-5xl max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl focus:outline-none"
        >
          <WeekendAdminReportBuilderInner
            key={selectedWeekend.id}
            weekend={selectedWeekend}
            onClose={onClose}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface InnerProps {
  weekend: WeekendBatch;
  onClose: () => void;
}

function WeekendAdminReportBuilderInner({ weekend, onClose }: InnerProps) {
  const screenMode = useSyncExternalStore(
    subscribeViewportMode,
    getViewportScreenModeSnapshot,
    getServerScreenModeSnapshot
  );
  const isPortraitMode = screenMode === 'phone' || screenMode === 'tablet-portrait';

  const activeRole = useCommunioStore((s) => s.activeRole);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const candidates = useCommunioStore((s) => s.candidates);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const addPortalNotification = useCommunioStore((s) => s.addPortalNotification);
  const updateWeekendStatus = useCommunioStore((s) => s.updateWeekendStatus);

  const myProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId) ?? null,
    [communityProfiles, claimedProfileId]
  );

  // Role & strict financial privacy guards
  const isZet = activeRole === 'zet_couple' || activeRole === 'zet_priest';
  const isPillar1 = activeRole === 'pillar_weekend';
  const isPillar4Finance = activeRole === 'pillar_structure_finance';
  const isOversightRole = isZet || isPillar1;
  // STRICT FINANCIAL ISOLATION: hidden from Presenting Couples & Presenting Priests (including Admin Presenting Couple)
  const canSeeFinancialHandoff = isPillar1 || isPillar4Finance || isZet;

  const actorLabel = useMemo(() => {
    if (myProfile?.displayName) return formatCoupleName(myProfile.displayName);
    if (authEmail) return authEmail;
    return activeRole.replace(/_/g, ' ');
  }, [myProfile, authEmail, activeRole]);

  // Auto-resolve Presenting Team & Admin Presenting Couple from active Weekend + weekendTeams
  const resolvedTeam = useMemo(() => {
    const teamRows = weekendTeams.filter((t) => t.weekendId === weekend.id);
    const findByRole = (needle: RegExp) =>
      teamRows.find((t) => needle.test(t.roleType))?.coupleOrPriestName || '';

    const rawAdmin =
      weekend.adminCouple ||
      weekend.presentingCouple3 ||
      findByRole(/coordinators|set_3/i) ||
      weekend.presentingCouple1 ||
      'Admin Presenting Couple TBA';
    const rawCouple2 =
      weekend.presentingCouple2 ||
      findByRole(/set_2/i) ||
      'Presenting Couple 2 TBA';
    const rawCouple3 =
      weekend.presentingCouple3 ||
      findByRole(/set_3/i) ||
      'Presenting Couple 3 TBA';
    const rawPriest =
      weekend.presentingPriest ||
      findByRole(/presenting_priest|priest/i) ||
      'Presenting Priest TBA';

    // Identify Pillar 1 Lead from active ecclesial mandates
    const pillar1Mandate = ecclesialMandates.find(
      (m) => m.position === 'pillar_weekend' && !m.endDate
    );
    const pillar1Lead = pillar1Mandate?.leaderDisplayName
      ? formatCoupleName(pillar1Mandate.leaderDisplayName)
      : 'Pillar 1 Weekend Coordinators';

    // Check Rookie Weekend milestones for this Weekend
    const rookieNames = rookieWeekendRecords
      .filter((r) => r.weekendId === weekend.id)
      .map((r) => formatCoupleName(r.presentingCoupleName));

    return {
      adminCoupleName: formatCoupleName(rawAdmin),
      couple2Name: formatCoupleName(rawCouple2),
      couple3Name: formatCoupleName(rawCouple3),
      presentingPriestName: rawPriest.trim(),
      pillar1LeadName: pillar1Lead,
      rookieNames,
    };
  }, [weekend, weekendTeams, ecclesialMandates, rookieWeekendRecords]);

  // Auto-compiled metrics from active Weekend state
  const autoMetrics = useMemo(() => {
    const wkCandidates = candidates.filter((c) => c.weekendId === weekend.id);
    const confirmedList = wkCandidates.filter(
      (c) => c.pipelineStage === 'confirmed' || c.checkedIn
    );
    const effectiveList = confirmedList.length > 0 ? confirmedList : wkCandidates;

    const coupleList = effectiveList.filter((c) => c.applicantType !== 'priest' && c.applicantType !== 'religious');
    const clergyList = effectiveList.filter((c) => c.applicantType === 'priest' || c.applicantType === 'religious');

    const resolvedMode = resolveWeekendMode(weekend);
    const isLiveInDefault = resolvedMode.startsWith('live_in');
    const liveInCouples = coupleList.filter((c) =>
      c.roomNumber ? c.roomNumber.toUpperCase() !== 'N/A' : isLiveInDefault
    ).length;
    const liveOutCouples = Math.max(0, coupleList.length - liveInCouples);

    const graduates = weekendGraduates.filter((g) => g.weekendId === weekend.id);
    const salubongGraduatedCouples =
      graduates.length > 0 ? graduates.length : coupleList.length;

    const sponsorshipsCount = wkCandidates.filter(
      (c) => Boolean(c.needsFinancialAssistance)
    ).length;

    const offers = (prayerCoupleOffers ?? []).filter((o) => o.weekendId === weekend.id);
    const matchedOffers = offers.filter((o) => Boolean(o.matchedCandidateId || o.matchedCandidateFirstNames)).length;
    const prayerCoverageCount = matchedOffers > 0 ? matchedOffers : offers.length;
    const prayerCoveragePct =
      coupleList.length > 0
        ? Math.min(100, Math.round((prayerCoverageCount / coupleList.length) * 100))
        : prayerCoverageCount > 0
          ? 100
          : 0;

    const vigilHoursCovered = new Set(
      prayerVigilSlots
        .filter((s) => s.weekendId === weekend.id && s.confirmed)
        .map((s) => s.slotHour ?? s.timeSlot)
    ).size;

    // Financial handoff metrics (only ever rendered when canSeeFinancialHandoff === true)
    const finReport = weekendFinancialReports.find((r) => r.weekendId === weekend.id) ?? null;
    const collectedFeesFromCandidates = wkCandidates.reduce((sum, c) => sum + (c.amountPaid || 0), 0);
    const finCashTotal = finReport
      ? finReport.cash1000Pcs * 1000 +
        finReport.cash500Pcs * 500 +
        finReport.cash200Pcs * 200 +
        finReport.cash100Pcs * 100 +
        finReport.cash50Pcs * 50 +
        finReport.cash20Pcs * 20 +
        finReport.checks.reduce((s, ch) => s + ch.amount, 0)
      : 0;
    const totalFeesCollected =
      finCashTotal > 0
        ? finCashTotal
        : collectedFeesFromCandidates + (weekend.anonymousOfferingCollected ?? 0);
    const verifiedPaymentsCount = wkCandidates.filter(
      (c) => c.regFeeStatus === 'paid' || c.regFeeStatus === 'partial'
    ).length;
    const reconciliationStatus = finReport
      ? finReport.status.replace(/_/g, ' ')
      : weekend.sundayTakeReportStatus === 'submitted_to_finance'
        ? 'submitted to finance'
        : 'pending reconciliation';

    return {
      confirmedCouples: coupleList.length,
      liveInCouples,
      liveOutCouples,
      priestsReligiousCount: clergyList.length,
      salubongGraduatedCouples,
      sponsorshipsCount,
      prayerCoverageCount,
      prayerCoveragePct,
      vigilHoursCovered,
      totalFeesCollected,
      verifiedPaymentsCount,
      reconciliationStatus,
    };
  }, [
    candidates,
    weekend,
    weekendGraduates,
    prayerCoupleOffers,
    prayerVigilSlots,
    weekendFinancialReports,
  ]);

  const buildInitialDraft = useCallback((): AdminReportBuilderDraft => {
    const cached = readLocalAdminReportDraft(weekend.id);
    if (cached) {
      return {
        ...cached,
        adminCoupleName: formatCoupleName(cached.adminCoupleName || resolvedTeam.adminCoupleName),
        couple2Name: formatCoupleName(cached.couple2Name || resolvedTeam.couple2Name),
        couple3Name: formatCoupleName(cached.couple3Name || resolvedTeam.couple3Name),
        presentingPriestName: cached.presentingPriestName || resolvedTeam.presentingPriestName,
        pillar1LeadName: formatCoupleName(cached.pillar1LeadName || resolvedTeam.pillar1LeadName),
      };
    }
    return {
      weekendId: weekend.id,
      status: 'draft',
      adminCoupleId: `admin-${weekend.id}`,
      adminCoupleName: resolvedTeam.adminCoupleName,
      couple2Name: resolvedTeam.couple2Name,
      couple3Name: resolvedTeam.couple3Name,
      presentingPriestName: resolvedTeam.presentingPriestName,
      pillar1LeadName: resolvedTeam.pillar1LeadName,
      attendanceOverrideEnabled: false,
      overrideConfirmedCouples: null,
      overridePriestsReligious: null,
      overrideSalubongGraduated: null,
      postWeekendRosterNote: '',
      ao2019TalkDeliveryStatus: 'full_ao2019',
      venueFoodLogistics: '',
      talksPastoralHighlights: '',
      priestPastoralLiturgicalNotes: '',
      recommendationsForNextWeekend: '',
      teamInputs: [],
      oversightNotes: '',
      signedOffTeamNames: [],
      updatedAt: new Date().toISOString(),
      updatedBy: actorLabel,
    };
  }, [weekend.id, resolvedTeam, actorLabel]);

  const [draft, setDraft] = useState<AdminReportBuilderDraft>(buildInitialDraft);
  const [activeStep, setActiveStep] = useState<StepNumber>(1);
  const [openAccordionStep, setOpenAccordionStep] = useState<StepNumber>(1);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Collaborative team input composer state
  const [inputContributor, setInputContributor] = useState<TeamContributorKey>(
    activeRole === 'zet_priest' ? 'presenting_priest' : 'couple_2'
  );
  const [inputSection, setInputSection] = useState<TeamInputEntry['section']>('talks_pastoral');
  const [inputNoteText, setInputNoteText] = useState('');
  const [loggedOnBehalf, setLoggedOnBehalf] = useState(false);

  const debounceRef = useRef<number | null>(null);

  // Subscribe to live Firestore updates on `weekendAdminReports/{weekendId}`
  useEffect(() => {
    const unsub = subscribeWeekendAdminReportBuilder(weekend.id, (remote) => {
      setDraft((prev) => {
        if (remote.updatedAt && prev.updatedAt && remote.updatedAt < prev.updatedAt) {
          return prev;
        }
        return remote;
      });
    });
    return () => {
      unsub();
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, [weekend.id]);

  const persistDraftNow = useCallback(
    async (nextDraft: AdminReportBuilderDraft, notice?: string) => {
      setSaving(true);
      const stamped: AdminReportBuilderDraft = {
        ...nextDraft,
        updatedAt: new Date().toISOString(),
        updatedBy: actorLabel,
      };
      setDraft(stamped);
      const res = await saveWeekendAdminReportBuilder(stamped);
      setSaving(false);
      if (notice) {
        setSaveBanner(
          res.persistedToFirestore
            ? notice
            : `${notice} (saved locally — will sync when online)`
        );
        window.setTimeout(() => setSaveBanner(null), 3500);
      }
    },
    [actorLabel]
  );

  const scheduleAutoSave = useCallback(
    (nextDraft: AdminReportBuilderDraft) => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        debounceRef.current = null;
        void saveWeekendAdminReportBuilder({
          ...nextDraft,
          updatedAt: new Date().toISOString(),
          updatedBy: actorLabel,
        });
      }, 900);
    },
    [actorLabel]
  );

  const updateDraftField = <K extends keyof AdminReportBuilderDraft>(
    key: K,
    value: AdminReportBuilderDraft[K]
  ) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      scheduleAutoSave(next);
      return next;
    });
  };

  const handleFieldBlur = () => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    void saveWeekendAdminReportBuilder({
      ...draft,
      updatedAt: new Date().toISOString(),
      updatedBy: actorLabel,
    });
  };

  const contributorNameForKey = (key: TeamContributorKey): string => {
    if (key === 'admin_couple') return draft.adminCoupleName;
    if (key === 'couple_2') return draft.couple2Name;
    if (key === 'couple_3') return draft.couple3Name;
    return draft.presentingPriestName;
  };

  const handleAddTeamInput = () => {
    const trimmed = inputNoteText.trim();
    if (!trimmed) return;
    const entry: TeamInputEntry = {
      id: `ti-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      contributorKey: inputContributor,
      contributorLabel: TEAM_CONTRIBUTOR_LABELS[inputContributor],
      contributorName: contributorNameForKey(inputContributor),
      section: inputSection,
      note: trimmed,
      loggedOnBehalf,
      createdAt: new Date().toISOString(),
    };
    const nextDraft: AdminReportBuilderDraft = {
      ...draft,
      teamInputs: [entry, ...draft.teamInputs],
      // Also mirror priest note if priest_notes section was empty
      priestPastoralLiturgicalNotes:
        inputSection === 'priest_notes' && !draft.priestPastoralLiturgicalNotes.trim()
          ? trimmed
          : draft.priestPastoralLiturgicalNotes,
    };
    setInputNoteText('');
    void persistDraftNow(
      nextDraft,
      `Recorded ${TEAM_CONTRIBUTOR_LABELS[inputContributor]} input.`
    );
  };

  const handleCopyReportLink = async () => {
    try {
      const url =
        typeof window !== 'undefined'
          ? `${window.location.origin}/weekend-admin-report?weekendId=${weekend.id}&builder=1`
          : `/weekend-admin-report?weekendId=${weekend.id}&builder=1`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleSubmitByAdminCouple = async () => {
    const nowIso = new Date().toISOString();
    const teamSignOffs = [
      `Admin Couple: ${draft.adminCoupleName}`,
      `Couple 2: ${draft.couple2Name}`,
      `Couple 3: ${draft.couple3Name}`,
      `Presenting Priest: ${draft.presentingPriestName}`,
    ];
    const submittedDraft: AdminReportBuilderDraft = {
      ...draft,
      status: 'submitted_by_admin_couple',
      signedOffTeamNames: teamSignOffs,
      submittedAt: nowIso,
      submittedBy: actorLabel,
      updatedAt: nowIso,
      updatedBy: actorLabel,
    };
    await persistDraftNow(
      submittedDraft,
      'Report submitted by Admin Presenting Couple! Pillar 1 & ZET notified.'
    );
    addPortalNotification({
      recipientRoles: ['zet_couple', 'zet_priest', 'pillar_weekend'],
      eventType: 'general',
      title: `Weekend Admin Report Submitted — ${formatWeekendName(weekend.startDate)}`,
      message: `${draft.adminCoupleName} submitted the collaborative Weekend Admin Report for Pillar 1 & ZET review.`,
      weekendCode: formatWeekendName(weekend.startDate),
      href: `/weekend-admin-report?weekendId=${weekend.id}&builder=1`,
      channelsDispatched: ['in_app'],
    });
  };

  const handleVerifyAndArchive = async () => {
    if (!isOversightRole) return;
    setSaving(true);
    const nowIso = new Date().toISOString();
    const effectiveConfirmed =
      draft.attendanceOverrideEnabled && typeof draft.overrideConfirmedCouples === 'number'
        ? draft.overrideConfirmedCouples
        : autoMetrics.confirmedCouples;
    const effectivePriests =
      draft.attendanceOverrideEnabled && typeof draft.overridePriestsReligious === 'number'
        ? draft.overridePriestsReligious
        : autoMetrics.priestsReligiousCount;
    const effectiveGraduated =
      draft.attendanceOverrideEnabled && typeof draft.overrideSalubongGraduated === 'number'
        ? draft.overrideSalubongGraduated
        : autoMetrics.salubongGraduatedCouples;

    const summary: PastWeekendArchiveSummary = {
      weekendId: weekend.id,
      weekendTitle: `${formatWeekendName(weekend.startDate)} Weekend`,
      startDate: weekend.startDate,
      endDate: weekend.endDate,
      venueName: weekend.venueName || DEFAULT_WEEKEND_VENUE_NAME,
      adminCoupleName: draft.adminCoupleName,
      couple2Name: draft.couple2Name,
      couple3Name: draft.couple3Name,
      presentingPriestName: draft.presentingPriestName,
      confirmedCouples: effectiveConfirmed,
      liveInCouples: autoMetrics.liveInCouples,
      liveOutCouples: autoMetrics.liveOutCouples,
      priestsReligiousCount: effectivePriests,
      salubongGraduatedCouples: effectiveGraduated,
      prayerCouplesMatched: autoMetrics.prayerCoverageCount,
      prayerVigilHoursCovered: autoMetrics.vigilHoursCovered,
      ao2019TalkDeliveryStatus: draft.ao2019TalkDeliveryStatus,
      archivedAt: nowIso,
      archivedBy: actorLabel,
    };

    const res = await archiveWeekendAdminReportBuilder({
      draft,
      pastWeekendSummary: summary,
      actorLabel,
      prevAuditLog: auditLogs[0] ?? null,
    });

    setDraft((prev) => ({
      ...prev,
      status: 'archived',
      archivedAt: nowIso,
      archivedBy: actorLabel,
      updatedAt: nowIso,
      updatedBy: actorLabel,
    }));

    // Keep Past Weekends Archive in Zustand synchronized
    if (weekend.status !== 'completed') {
      updateWeekendStatus(weekend.id, 'completed');
    }

    setSaving(false);
    setSaveBanner(
      res.persistedToFirestore
        ? `Verified & archived to pastWeekends/${weekend.id} with SHA-256 audit log.`
        : 'Verified & archived locally with SHA-256 audit entry.'
    );
    window.setTimeout(() => setSaveBanner(null), 4000);
  };

  // Team Input Status Bar computation
  const contributedKeys = useMemo(() => {
    const set = new Set<TeamContributorKey>();
    if (
      draft.venueFoodLogistics.trim() ||
      draft.talksPastoralHighlights.trim() ||
      draft.recommendationsForNextWeekend.trim()
    ) {
      set.add('admin_couple');
    }
    if (draft.priestPastoralLiturgicalNotes.trim()) {
      set.add('presenting_priest');
    }
    for (const item of draft.teamInputs) {
      set.add(item.contributorKey);
    }
    return set;
  }, [draft]);

  const effectiveConfirmedCouples =
    draft.attendanceOverrideEnabled && typeof draft.overrideConfirmedCouples === 'number'
      ? draft.overrideConfirmedCouples
      : autoMetrics.confirmedCouples;
  const effectivePriestsReligious =
    draft.attendanceOverrideEnabled && typeof draft.overridePriestsReligious === 'number'
      ? draft.overridePriestsReligious
      : autoMetrics.priestsReligiousCount;
  const effectiveSalubongGraduated =
    draft.attendanceOverrideEnabled && typeof draft.overrideSalubongGraduated === 'number'
      ? draft.overrideSalubongGraduated
      : autoMetrics.salubongGraduatedCouples;

  const isLockedArchived = draft.status === 'archived';
  const weekendTitle = `${formatWeekendName(weekend.startDate)} Weekend`;
  const weekendDates = formatWeekendDateRange(weekend.startDate, weekend.endDate);

  const statusBadge =
    draft.status === 'archived'
      ? { label: 'Verified & Archived', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' }
      : draft.status === 'submitted_by_admin_couple'
        ? { label: 'Submitted by Admin Couple', cls: 'bg-[#00A3AD]/15 text-[#007a82] border-[#00A3AD]/35' }
        : { label: 'Collaborative Draft', cls: 'bg-[#FFFDF4] text-[#8C6400] border-[#F0B323]/60' };

  // =========================================================================
  // STEP BODY RENDERERS (shared cleanly between Mobile Accordion & Split-Pane)
  // =========================================================================
  const renderStepBody = (step: StepNumber) => {
    if (step === 1) {
      return (
        <div className="space-y-4">
          {/* Auto-Compiled Header Details */}
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 space-y-1.5 text-xs text-[#53565A]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[#1A1C1E]">
                Batch #{weekend.batchNumber} · {weekendTitle}
              </span>
              <span className="tabular-nums text-[11px]">{weekendDates}</span>
            </div>
            <p>
              <strong>Venue:</strong> {weekend.venueName || DEFAULT_WEEKEND_VENUE_NAME}
            </p>
            <p>
              <strong>Admin Presenting Couple:</strong>{' '}
              <span className="font-semibold text-[#1A1C1E]">{draft.adminCoupleName}</span>
            </p>
            <p>
              <strong>Pillar 1 Lead:</strong> {draft.pillar1LeadName}
            </p>
          </div>

          {/* Auto-Calculated Stat Chips (2-col on mobile/tablet portrait, 3/4-col on desktop) */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 keep-cols">
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3">
              <p className="text-[11px] font-medium text-[#007a82]">Confirmed Couples</p>
              <p className="mt-0.5 text-xl font-semibold text-[#1A1C1E] tabular-nums">
                {effectiveConfirmedCouples}
              </p>
              <p className="text-[10.5px] text-[#53565A]">
                {autoMetrics.liveInCouples} Live-In · {autoMetrics.liveOutCouples} Live-Out
              </p>
            </div>

            <div className="rounded-xl border border-[#F0B323]/55 bg-[#FFFDF4] p-3">
              <p className="text-[11px] font-medium text-[#8C6400]">Priests &amp; Religious</p>
              <p className="mt-0.5 text-xl font-semibold text-[#1A1C1E] tabular-nums">
                {effectivePriestsReligious}
              </p>
              <p className="text-[10.5px] text-[#53565A]">Attended Weekend</p>
            </div>

            <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-3">
              <p className="text-[11px] font-medium text-[#CB333B]">Salubong Graduated</p>
              <p className="mt-0.5 text-xl font-semibold text-[#1A1C1E] tabular-nums">
                {effectiveSalubongGraduated}
              </p>
              <p className="text-[10.5px] text-[#53565A]">Couples welcomed</p>
            </div>

            {/* STRICT FINANCIAL PRIVACY: Sponsorship count ONLY for Pillar 1 / Finance / ZET */}
            {canSeeFinancialHandoff && (
              <div className="rounded-xl border border-[#E06D5E]/40 bg-[#FFF6F4] p-3">
                <p className="text-[11px] font-medium text-[#B84A39]">Sponsorships (Board)</p>
                <p className="mt-0.5 text-xl font-semibold text-[#1A1C1E] tabular-nums">
                  {autoMetrics.sponsorshipsCount}
                </p>
                <p className="text-[10.5px] text-[#53565A]">Hidden from Presenting Team</p>
              </div>
            )}
          </div>

          {/* Optional Attendance Override Toggle */}
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-3">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 text-xs font-semibold text-[#1A1C1E]">
              <span>Adjust Final Attendance / Add Post-Weekend Roster Note</span>
              <input
                type="checkbox"
                disabled={isLockedArchived}
                checked={draft.attendanceOverrideEnabled}
                onChange={(e) => updateDraftField('attendanceOverrideEnabled', e.target.checked)}
                className="h-5 w-5 accent-[#CB333B]"
              />
            </label>

            {draft.attendanceOverrideEnabled && (
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-3 gap-2 keep-cols">
                  <label className="space-y-1 text-[11px] text-[#53565A]">
                    <span>Couples</span>
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedArchived}
                      value={draft.overrideConfirmedCouples ?? autoMetrics.confirmedCouples}
                      onChange={(e) =>
                        updateDraftField(
                          'overrideConfirmedCouples',
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      onBlur={handleFieldBlur}
                      className="h-10 w-full rounded-lg border border-gray-200 px-2.5 text-xs font-semibold text-[#1A1C1E] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-[#53565A]">
                    <span>Priests/Rel.</span>
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedArchived}
                      value={draft.overridePriestsReligious ?? autoMetrics.priestsReligiousCount}
                      onChange={(e) =>
                        updateDraftField(
                          'overridePriestsReligious',
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      onBlur={handleFieldBlur}
                      className="h-10 w-full rounded-lg border border-gray-200 px-2.5 text-xs font-semibold text-[#1A1C1E] tabular-nums"
                    />
                  </label>
                  <label className="space-y-1 text-[11px] text-[#53565A]">
                    <span>Graduated</span>
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedArchived}
                      value={draft.overrideSalubongGraduated ?? autoMetrics.salubongGraduatedCouples}
                      onChange={(e) =>
                        updateDraftField(
                          'overrideSalubongGraduated',
                          e.target.value === '' ? null : Number(e.target.value)
                        )
                      }
                      onBlur={handleFieldBlur}
                      className="h-10 w-full rounded-lg border border-gray-200 px-2.5 text-xs font-semibold text-[#1A1C1E] tabular-nums"
                    />
                  </label>
                </div>
                <textarea
                  disabled={isLockedArchived}
                  value={draft.postWeekendRosterNote}
                  onChange={(e) => updateDraftField('postWeekendRosterNote', e.target.value)}
                  onBlur={handleFieldBlur}
                  placeholder="Note any walk-in couple, emergency departure, or schedule accommodation..."
                  className="min-h-[110px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 text-xs text-[#1A1C1E] focus:border-[#CB333B] focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      );
    }

    if (step === 2) {
      const teamCards = [
        { role: 'Admin Presenting Couple', name: draft.adminCoupleName, accent: 'border-[#CB333B]/40 bg-[#FFF5F5]' },
        { role: 'Presenting Couple 2', name: draft.couple2Name, accent: 'border-[#00A3AD]/40 bg-[#F2FBFB]' },
        { role: 'Presenting Couple 3', name: draft.couple3Name, accent: 'border-[#F0B323]/60 bg-[#FFFDF4]' },
        { role: 'Presenting Priest', name: draft.presentingPriestName, accent: 'border-[#E06D5E]/40 bg-[#FFF6F4]' },
      ];

      return (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {teamCards.map((slot) => {
              const isRookie = resolvedTeam.rookieNames.some((r) =>
                slot.name.toLowerCase().includes(r.toLowerCase())
              );
              return (
                <div
                  key={slot.role}
                  className={`rounded-xl border p-3 ${slot.accent} min-w-0 space-y-1`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#53565A]">{slot.role}</span>
                    {isRookie && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323] px-2 py-0.5 text-[10px] font-semibold text-[#1A1C1E]">
                        <Award className="h-3 w-3" />
                        Rookie Weekend
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-[#1A1C1E] break-words">{slot.name}</p>
                </div>
              );
            })}
          </div>

          {/* AO 2019 Talk Delivery Status */}
          <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A1C1E]">
                <Sparkles className="h-3.5 w-3.5 text-[#00A3AD]" />
                AO 2019 Talk Delivery Status
              </span>
              <span className="rounded-full bg-[#00A3AD]/12 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#007a82]">
                {draft.ao2019TalkDeliveryStatus === 'full_ao2019'
                  ? 'Full AO 2019 Outlines ✓'
                  : draft.ao2019TalkDeliveryStatus === 'ao2019_with_notes'
                    ? 'AO 2019 + Pastoral Notes'
                    : 'Legacy / Hybrid'}
              </span>
            </div>
            <select
              aria-label="AO 2019 Talk Delivery Status"
              disabled={isLockedArchived}
              value={draft.ao2019TalkDeliveryStatus}
              onChange={(e) =>
                updateDraftField(
                  'ao2019TalkDeliveryStatus',
                  e.target.value as AdminReportBuilderDraft['ao2019TalkDeliveryStatus']
                )
              }
              onBlur={handleFieldBlur}
              className="h-11 w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-3 text-xs font-semibold text-[#1A1C1E]"
            >
              <option value="full_ao2019">Full AO 2019 Talk Outlines Delivered</option>
              <option value="ao2019_with_notes">AO 2019 Delivered with Timing / Pastoral Notes</option>
              <option value="legacy_hybrid">Legacy / Hybrid Outline Set</option>
            </select>
          </div>

          {/* Prayer Support Metrics */}
          <div className="grid grid-cols-2 gap-2 keep-cols">
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3">
              <p className="text-[11px] font-medium text-[#007a82]">1:1 Prayer Couples</p>
              <p className="mt-0.5 text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {autoMetrics.prayerCoverageCount} pairs ({autoMetrics.prayerCoveragePct}%)
              </p>
              <p className="text-[10.5px] text-[#53565A]">Matched for candidates</p>
            </div>
            <div className="rounded-xl border border-[#F0B323]/55 bg-[#FFFDF4] p-3">
              <p className="text-[11px] font-medium text-[#8C6400]">24-Hour Prayer Vigil</p>
              <p className="mt-0.5 text-lg font-semibold text-[#1A1C1E] tabular-nums">
                {autoMetrics.vigilHoursCovered} / 24 hrs
              </p>
              <p className="text-[10.5px] text-[#53565A]">Pledged &amp; covered</p>
            </div>
          </div>
        </div>
      );
    }

    if (step === 3) {
      return (
        <div className="space-y-4">
          {/* Collaborative Team Input Composer */}
          {!isLockedArchived && (
            <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007a82]">
                  <MessageSquarePlus className="h-4 w-4" />
                  Log Presenting Team / Priest Input
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[#53565A]">
                  <input
                    type="checkbox"
                    checked={loggedOnBehalf}
                    onChange={(e) => setLoggedOnBehalf(e.target.checked)}
                    className="h-4 w-4 accent-[#00A3AD]"
                  />
                  <span>Logged on behalf by Admin Couple</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  aria-label="Contributing Team Member"
                  value={inputContributor}
                  onChange={(e) => setInputContributor(e.target.value as TeamContributorKey)}
                  className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1A1C1E]"
                >
                  <option value="admin_couple">Admin Couple — {draft.adminCoupleName}</option>
                  <option value="couple_2">Couple 2 — {draft.couple2Name}</option>
                  <option value="couple_3">Couple 3 — {draft.couple3Name}</option>
                  <option value="presenting_priest">
                    Presenting Priest — {draft.presentingPriestName}
                  </option>
                </select>
                <select
                  aria-label="Reflection Section"
                  value={inputSection}
                  onChange={(e) => setInputSection(e.target.value as TeamInputEntry['section'])}
                  className="h-11 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#1A1C1E]"
                >
                  {Object.entries(INPUT_SECTION_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                value={inputNoteText}
                onChange={(e) => setInputNoteText(e.target.value)}
                placeholder="Share a reflection, observation, or recommendation from this team member..."
                className="min-h-[90px] w-full rounded-xl border border-gray-200 bg-white p-3 text-xs text-[#1A1C1E] focus:border-[#00A3AD] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddTeamInput}
                  disabled={!inputNoteText.trim()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#00868F] disabled:opacity-50"
                >
                  <MessageSquarePlus className="h-3.5 w-3.5" />
                  Attach Attributed Input
                </button>
              </div>
            </div>
          )}

          {/* Unified 4 Narrative Textareas */}
          <div className="space-y-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A1C1E]">
                1. Venue, Food &amp; Logistics
              </span>
              <textarea
                disabled={isLockedArchived}
                value={draft.venueFoodLogistics}
                onChange={(e) => updateDraftField('venueFoodLogistics', e.target.value)}
                onBlur={handleFieldBlur}
                placeholder="Retreat house facilities, rooming, dining, audio/visual setup, schedule pacing..."
                className="min-h-[110px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 text-xs text-[#1A1C1E] focus:border-[#CB333B] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A1C1E]">
                2. Talks, Pastoral &amp; Spiritual Highlights
              </span>
              <textarea
                disabled={isLockedArchived}
                value={draft.talksPastoralHighlights}
                onChange={(e) => updateDraftField('talksPastoralHighlights', e.target.value)}
                onBlur={handleFieldBlur}
                placeholder="Talk flow, couple openness, Friday–Sunday dynamics, Salubong moments..."
                className="min-h-[110px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 text-xs text-[#1A1C1E] focus:border-[#CB333B] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#007a82]">
                3. Presenting Priest&apos;s Pastoral &amp; Liturgical Notes ({draft.presentingPriestName})
              </span>
              <textarea
                disabled={isLockedArchived}
                value={draft.priestPastoralLiturgicalNotes}
                onChange={(e) => updateDraftField('priestPastoralLiturgicalNotes', e.target.value)}
                onBlur={handleFieldBlur}
                placeholder="Presenting Priest's reflections on Reconciliation, Sunday Mass, liturgical flow, and spiritual tone..."
                className="min-h-[110px] w-full rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB]/60 p-3 text-xs text-[#1A1C1E] focus:border-[#00A3AD] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-[#1A1C1E]">
                4. Recommendations for Next Weekend, Pillar 1, Pillar 2 &amp; ZET
              </span>
              <textarea
                disabled={isLockedArchived}
                value={draft.recommendationsForNextWeekend}
                onChange={(e) => updateDraftField('recommendationsForNextWeekend', e.target.value)}
                onBlur={handleFieldBlur}
                placeholder="Actionable feedback for upcoming presenting teams, Pillar 1 logistics, Pillar 2 formation, and ZET..."
                className="min-h-[110px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 text-xs text-[#1A1C1E] focus:border-[#CB333B] focus:outline-none"
              />
            </label>
          </div>

          {/* Attributed Team Inputs Log */}
          {draft.teamInputs.length > 0 && (
            <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-3.5">
              <p className="text-xs font-semibold text-[#1A1C1E]">
                Attributed Team Inputs ({draft.teamInputs.length})
              </p>
              <div className="space-y-2">
                {draft.teamInputs.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-lg border border-gray-100 bg-[#FAF9F6] p-2.5 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold text-[#1A1C1E]">
                        {entry.contributorLabel} · {entry.contributorName}
                      </span>
                      <span className="rounded-full bg-[#00A3AD]/12 px-2 py-0.5 text-[10px] font-semibold text-[#007a82]">
                        {INPUT_SECTION_LABELS[entry.section]}
                      </span>
                    </div>
                    <p className="text-[#53565A] leading-relaxed break-words">{entry.note}</p>
                    {entry.loggedOnBehalf && (
                      <p className="text-[10px] italic text-[#53565A]/75">
                        Logged on behalf by Admin Presenting Couple
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    }

    // Step 4 — Financial Handoff (Pillar 1 / Finance / ZET Only), Sign-Off & Archive
    return (
      <div className="space-y-4">
        {/* STRICTLY ROLE-GATED: Pillar 4 Financial Handoff Card */}
        {canSeeFinancialHandoff ? (
          <div className="rounded-xl border-2 border-[#CB333B]/35 bg-[#FFF5F5] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CB333B]">
                <Wallet className="h-4 w-4" />
                Pillar 4 Financial Handoff Summary (Board Only)
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#53565A] border border-[#CB333B]/25">
                <Lock className="h-3 w-3 text-[#CB333B]" />
                Hidden from Presenting Teams
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 keep-cols">
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <p className="text-[10px] font-medium text-[#53565A]">Collected Fees</p>
                <p className="text-sm font-semibold text-[#1A1C1E] tabular-nums">
                  {formatPHP(autoMetrics.totalFeesCollected)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <p className="text-[10px] font-medium text-[#53565A]">Verified Payments</p>
                <p className="text-sm font-semibold text-[#1A1C1E] tabular-nums">
                  {autoMetrics.verifiedPaymentsCount} couples
                </p>
              </div>
              <div className="rounded-lg bg-white p-2.5 border border-gray-200">
                <p className="text-[10px] font-medium text-[#53565A]">Reconciliation</p>
                <p className="text-xs font-semibold capitalize text-[#007a82] break-words">
                  {autoMetrics.reconciliationStatus}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 flex items-start gap-2.5 text-xs text-[#53565A]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00A3AD]" />
            <p className="leading-relaxed">
              Financial reconciliation is handled privately by Pillar 1, Pillar 4 Finance, and ZET.
              Presenting Teams focus purely on pastoral care, talks, and Weekend reflections.
            </p>
          </div>
        )}

        {/* Pillar 1 / ZET Oversight Notes */}
        {isOversightRole && (
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              Pillar 1 / ZET Oversight &amp; Review Notes
            </span>
            <textarea
              disabled={isLockedArchived}
              value={draft.oversightNotes}
              onChange={(e) => updateDraftField('oversightNotes', e.target.value)}
              onBlur={handleFieldBlur}
              placeholder="Optional ZET or Pillar 1 verification comments prior to archiving..."
              className="min-h-[95px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 text-xs text-[#1A1C1E] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
        )}

        {/* Team Sign-Off & Multi-Stage Workflow Card */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
          <p className="text-xs font-semibold text-[#1A1C1E]">
            Presenting Team Sign-Off &amp; Archive Workflow
          </p>
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-xs text-[#53565A]">
            <li>• Admin Couple: {draft.adminCoupleName}</li>
            <li>• Couple 2: {draft.couple2Name}</li>
            <li>• Couple 3: {draft.couple3Name}</li>
            <li>• Presenting Priest: {draft.presentingPriestName}</li>
          </ul>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            {!isLockedArchived && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void persistDraftNow(draft, 'Draft saved to Firestore.')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Draft
              </button>
            )}

            {draft.status === 'draft' && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSubmitByAdminCouple()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 text-xs font-semibold text-white hover:bg-[#00868F]"
              >
                <Send className="h-3.5 w-3.5" />
                Submit by Admin Presenting Couple
              </button>
            )}

            {isOversightRole && !isLockedArchived && (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleVerifyAndArchive()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
              >
                <Archive className="h-3.5 w-3.5" />
                Verify &amp; Archive to Past Weekends
              </button>
            )}
          </div>

          {draft.archivedAt && (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Archived by {draft.archivedBy} · Recorded in Past Weekends &amp; SHA-256 Audit Log
            </p>
          )}
        </div>
      </div>
    );
  };

  // =========================================================================
  // LIVE FORMATTED REPORT PREVIEW (Desktop & Tablet Landscape Right Pane)
  // =========================================================================
  const renderLivePreview = () => (
    <div
      data-admin-report-print-preview="true"
      className="flex h-full min-h-0 flex-col rounded-2xl border border-gray-200 bg-[#FAF9F6] overflow-hidden"
    >
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 bg-white px-4 py-3 print:hidden">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#1A1C1E]">Live Formatted Report Preview</p>
          <p className="text-[10.5px] text-[#53565A]">Updates live as your team writes</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#CB333B]/35 bg-[#FFF5F5] px-3 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white transition-colors"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print / Export PDF</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain p-5 space-y-4 font-sans text-xs text-[#53565A] bg-white">
        {/* WWME Header Branding */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-[#CB333B] pb-3">
          <div className="space-y-0.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-[#CB333B]">
              Worldwide Marriage Encounter · Diocese of Parañaque
            </p>
            <h2 className="font-heading text-base font-medium lowercase text-[#1A1C1E]">
              weekend admin report — {weekendTitle.toLowerCase()}
            </h2>
            <p className="text-[11px] text-[#53565A]">
              {weekendDates} · {weekend.venueName || DEFAULT_WEEKEND_VENUE_NAME}
            </p>
          </div>
          <img
            src="/logos/WWME_Horizontal_Logo_RGB_1.png"
            alt="WWME Philippines"
            className="h-7 w-auto shrink-0 object-contain"
          />
        </div>

        {/* Attribution */}
        <div className="rounded-lg bg-[#FAF9F6] p-3 space-y-1 text-[11px]">
          <p>
            <strong className="text-[#1A1C1E]">Prepared by Admin Presenting Couple:</strong>{' '}
            {draft.adminCoupleName}
          </p>
          <p>
            <strong className="text-[#1A1C1E]">Presenting Team:</strong> {draft.couple2Name} ·{' '}
            {draft.couple3Name} · {draft.presentingPriestName}
          </p>
          <p>
            <strong className="text-[#1A1C1E]">Pillar 1 Lead:</strong> {draft.pillar1LeadName}
          </p>
        </div>

        {/* Auto-Populated Summary Table */}
        <table className="w-full border-collapse text-[11px]">
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 font-medium text-[#53565A]">Confirmed Couples</td>
              <td className="py-1.5 text-right font-semibold text-[#1A1C1E] tabular-nums">
                {effectiveConfirmedCouples} ({autoMetrics.liveInCouples} Live-In /{' '}
                {autoMetrics.liveOutCouples} Live-Out)
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 font-medium text-[#53565A]">Priests &amp; Religious</td>
              <td className="py-1.5 text-right font-semibold text-[#1A1C1E] tabular-nums">
                {effectivePriestsReligious}
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 font-medium text-[#53565A]">Salubong Graduated Couples</td>
              <td className="py-1.5 text-right font-semibold text-[#1A1C1E] tabular-nums">
                {effectiveSalubongGraduated}
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-1.5 font-medium text-[#53565A]">1:1 Prayer Couples / Vigil</td>
              <td className="py-1.5 text-right font-semibold text-[#1A1C1E] tabular-nums">
                {autoMetrics.prayerCoverageCount} pairs ({autoMetrics.prayerCoveragePct}%) ·{' '}
                {autoMetrics.vigilHoursCovered}/24 hrs
              </td>
            </tr>
            {canSeeFinancialHandoff && (
              <tr className="border-b border-gray-100 bg-[#FFF5F5]/60">
                <td className="py-1.5 font-semibold text-[#CB333B]">
                  Pillar 4 Financial Handoff (Board)
                </td>
                <td className="py-1.5 text-right font-semibold text-[#1A1C1E] tabular-nums">
                  {formatPHP(autoMetrics.totalFeesCollected)} · {autoMetrics.verifiedPaymentsCount}{' '}
                  verified ({autoMetrics.reconciliationStatus})
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Narrative Preview Sections */}
        <div className="space-y-3 pt-1">
          <div>
            <p className="font-semibold text-[#1A1C1E]">1. Venue, Food &amp; Logistics</p>
            <p className="mt-0.5 whitespace-pre-wrap text-[11px] leading-relaxed text-[#53565A]">
              {draft.venueFoodLogistics.trim() || 'Awaiting team observations...'}
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#1A1C1E]">
              2. Talks, Pastoral &amp; Spiritual Highlights
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-[11px] leading-relaxed text-[#53565A]">
              {draft.talksPastoralHighlights.trim() || 'Awaiting team reflections...'}
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#007a82]">
              3. Presenting Priest&apos;s Pastoral &amp; Liturgical Notes
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-[11px] leading-relaxed text-[#53565A]">
              {draft.priestPastoralLiturgicalNotes.trim() || 'Awaiting Presenting Priest notes...'}
            </p>
          </div>
          <div>
            <p className="font-semibold text-[#1A1C1E]">
              4. Recommendations for Next Weekend &amp; Leadership
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-[11px] leading-relaxed text-[#53565A]">
              {draft.recommendationsForNextWeekend.trim() || 'Awaiting recommendations...'}
            </p>
          </div>
        </div>

        {draft.teamInputs.length > 0 && (
          <div className="border-t border-gray-200 pt-3 space-y-1.5">
            <p className="font-semibold text-[#1A1C1E]">Attributed Team Notes</p>
            {draft.teamInputs.map((entry) => (
              <p key={entry.id} className="text-[11px] leading-relaxed">
                <strong className="text-[#1A1C1E]">{entry.contributorName}:</strong> {entry.note}
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* STICKY HEADER */}
      <div className="shrink-0 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5F5] px-2.5 py-0.5 text-[10px] font-semibold text-[#CB333B] border border-[#CB333B]/25">
                <FileText className="h-3 w-3" />
                Weekend Admin Report Builder
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusBadge.cls}`}
              >
                {statusBadge.label}
              </span>
            </div>
            <Dialog.Title className="font-heading text-lg sm:text-xl font-medium lowercase text-[#1A1C1E] break-words">
              {weekendTitle.toLowerCase()} admin report
            </Dialog.Title>
            <Dialog.Description
              id="weekend-admin-report-builder-desc"
              className="text-xs text-[#53565A] break-words"
            >
              Prepared by Admin Presenting Couple:{' '}
              <strong className="font-semibold text-[#1A1C1E]">{draft.adminCoupleName}</strong>
            </Dialog.Description>
          </div>

          <Dialog.Close asChild>
            <button
              type="button"
              aria-label="Close Weekend Admin Report Builder"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-gray-100 hover:text-[#CB333B]"
            >
              <X className="h-5 w-5" />
            </button>
          </Dialog.Close>
        </div>

        {/* Compact Team Input Status Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#53565A] mr-1">
            <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
            Team Inputs:
          </span>
          {(
            ['admin_couple', 'couple_2', 'couple_3', 'presenting_priest'] as TeamContributorKey[]
          ).map((key) => {
            const done = contributedKeys.has(key);
            return (
              <span
                key={key}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${
                  done
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-gray-200 bg-[#FAF9F6] text-[#53565A]'
                }`}
              >
                {done ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Heart className="h-2.5 w-2.5 text-[#F0B323]" />
                )}
                <span>{TEAM_CONTRIBUTOR_LABELS[key]}</span>
              </span>
            );
          })}
        </div>

        {saveBanner && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>{saveBanner}</span>
          </div>
        )}
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-clip bg-[#FAF9F6] p-4 sm:p-5">
        {isPortraitMode ? (
          /* ============================================================= */
          /* PHONE PORTRAIT & TABLET PORTRAIT: AMBER BANNER + 4-STEP ACCORDION */
          /* ============================================================= */
          <div className="space-y-3">
            {/* Non-blocking Amber Capture-on-Mobile Banner */}
            <div className="rounded-xl border border-[#F0B323]/70 bg-[#FFFDF4] p-3.5 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <Laptop className="mt-0.5 h-4 w-4 shrink-0 text-[#9A6E00]" />
                <p className="text-xs leading-relaxed text-[#7A5800]">
                  Quick team notes &amp; auto-stats work great here — switch to a laptop for
                  compiling the full narrative and final sign-off.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyReportLink()}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#F0B323]/70 bg-white px-3 text-xs font-semibold text-[#7A5800] hover:bg-[#F0B323]/20"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Report Link Copied</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-3.5 w-3.5" />
                    <span>Copy Report Link</span>
                  </>
                )}
              </button>
            </div>

            {/* Collapsible 4-Step Accordion (Step 1 expanded by default) */}
            {STEP_META.map(({ step, title }) => {
              const expanded = openAccordionStep === step;
              return (
                <div
                  key={step}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xs"
                >
                  <button
                    type="button"
                    onClick={() => setOpenAccordionStep(step)}
                    aria-expanded={expanded}
                    className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          expanded
                            ? 'bg-[#CB333B] text-white'
                            : 'bg-[#FAF9F6] text-[#53565A] border border-gray-200'
                        }`}
                      >
                        {step}
                      </span>
                      <span className="truncate text-xs font-semibold text-[#1A1C1E]">{title}</span>
                    </span>
                    {expanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#CB333B]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#53565A]" />
                    )}
                  </button>
                  {expanded && (
                    <div className="border-t border-gray-100 p-4">{renderStepBody(step)}</div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* ============================================================= */
          /* DESKTOP & TABLET LANDSCAPE: 2-COLUMN SPLIT-PANE (7 / 5)       */
          /* ============================================================= */
          <div className="grid grid-cols-12 gap-5 items-start">
            {/* LEFT PANE (col-span-7): Interactive 4-Step Editor */}
            <div className="col-span-7 min-w-0 space-y-4">
              {/* Stepper Tabs */}
              <div
                role="tablist"
                aria-label="Weekend Admin Report Steps"
                className="grid grid-cols-4 gap-1.5 rounded-xl bg-white p-1.5 border border-gray-200"
              >
                {STEP_META.map(({ step, shortLabel }) => (
                  <button
                    key={step}
                    type="button"
                    role="tab"
                    aria-selected={activeStep === step}
                    onClick={() => setActiveStep(step)}
                    className={`min-h-[40px] cursor-pointer rounded-lg px-2 text-xs font-semibold transition-colors truncate ${
                      activeStep === step
                        ? 'bg-[#CB333B] text-white shadow-2xs'
                        : 'text-[#53565A] hover:bg-[#FAF9F6] hover:text-[#1A1C1E]'
                    }`}
                  >
                    {shortLabel}
                  </button>
                ))}
              </div>

              {/* Active Step Card */}
              <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
                <h3 className="font-heading text-base font-medium lowercase text-[#1A1C1E]">
                  step {activeStep} — {STEP_META[activeStep - 1].title.toLowerCase()}
                </h3>
                {renderStepBody(activeStep)}
              </div>
            </div>

            {/* RIGHT PANE (col-span-5): Live Formatted Report Preview */}
            <div className="col-span-5 min-w-0 sticky top-0 max-h-[calc(90svh-13rem)]">
              {renderLivePreview()}
            </div>
          </div>
        )}
      </div>

      {/* STICKY FOOTER ACTION BAR */}
      <div className="shrink-0 border-t border-gray-200 bg-white px-4 py-3 sm:px-6 safe-pb">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={saving || isLockedArchived}
            onClick={() => void persistDraftNow(draft, 'Draft saved.')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:border-[#CB333B] hover:text-[#CB333B] disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? 'Saving…' : 'Save Draft'}</span>
          </button>

          <div className="flex items-center gap-2">
            {isPortraitMode ? (
              openAccordionStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setOpenAccordionStep((openAccordionStep + 1) as StepNumber)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  <span>Next Step</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              ) : draft.status === 'draft' ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSubmitByAdminCouple()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 text-xs font-semibold text-white hover:bg-[#00868F]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>Submit Report</span>
                </button>
              ) : isOversightRole && !isLockedArchived ? (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleVerifyAndArchive()}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  <Archive className="h-3.5 w-3.5" />
                  <span>Verify &amp; Archive</span>
                </button>
              ) : null
            ) : activeStep < 4 ? (
              <button
                type="button"
                onClick={() => setActiveStep((activeStep + 1) as StepNumber)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
              >
                <span>Next Step</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : draft.status === 'draft' ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleSubmitByAdminCouple()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 text-xs font-semibold text-white hover:bg-[#00868F]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Submit Report</span>
              </button>
            ) : isOversightRole && !isLockedArchived ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleVerifyAndArchive()}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
              >
                <Archive className="h-3.5 w-3.5" />
                <span>Verify &amp; Archive</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
