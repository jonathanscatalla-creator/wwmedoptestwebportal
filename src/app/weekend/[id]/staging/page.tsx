'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  Church,
  ClipboardList,
  Coins,
  Compass,
  Crown,
  HeartHandshake,
  HeartPulse,
  Home,
  Landmark,
  Lock,
  MailCheck,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { formatWeekendName } from '@/lib/utils';
import {
  FINANCIAL_REPORT_STATUS_META,
  computeWeekendFinancialTotals,
  formatPeso,
} from '@/lib/weekend-financial-report';
import {
  STAGING_MIN_VIABILITY_COUPLES,
  STAGING_PHASE_META,
  STAGING_TARGET_COUPLES,
  TALK_READINESS_META,
  computeStagingCockpitMetrics,
  createDefaultStagingCockpit,
  getWeekendStagingPermissions,
} from '@/lib/weekend-staging';
import { TeamContactDirectoryModal } from '@/components/weekend/staging/TeamContactDirectoryModal';
import { CandidateCareProfileModal } from '@/components/weekend/staging/CandidateCareProfileModal';
import { TalkCertificationModal } from '@/components/weekend/staging/TalkCertificationModal';
import { ParaphernaliaChecklistModal } from '@/components/weekend/staging/ParaphernaliaChecklistModal';
import { PreTeamDiscernmentDrawer } from '@/components/weekend/staging/PreTeamDiscernmentDrawer';
import { LiveWeekendScheduleConsole } from '@/components/weekend/staging/LiveWeekendScheduleConsole';
import { WeekendFinancialReportModal } from '@/components/weekend/WeekendFinancialReportModal';
import type {
  StagingPhase,
  WeekendBatch,
  WeekendTalkReadinessItem,
} from '@/types/communio';

const JOURNEY_STAGES: Array<{
  key: StagingPhase;
  step: number;
  label: string;
  window: string;
}> = [
  { key: 'phase_1_mobilization', step: 1, label: 'Welcoming Couples', window: '60 Days Out' },
  { key: 'phase_2_script_readiness', step: 2, label: 'Talk Preparation', window: '3 Weeks Out' },
  { key: 'phase_3_flight_check', step: 3, label: 'Final Readiness', window: '1 Week Out' },
  { key: 'phase_4_live_weekend', step: 4, label: 'The Weekend', window: 'Fri – Sun' },
];

const TALK_GROUPS: Array<{
  key: 'set_1' | 'set_2' | 'set_3' | 'priest';
  label: string;
  accent: string;
}> = [
  { key: 'set_1', label: '1st Setter Couple Talks', accent: 'border-[#CB333B]/30 bg-red-50/40' },
  { key: 'set_2', label: '2nd Setter Couple Talks', accent: 'border-[#F0B323]/40 bg-amber-50/40' },
  { key: 'set_3', label: '3rd Setter Couple Talks', accent: 'border-[#00A3AD]/35 bg-teal-50/40' },
  { key: 'priest', label: 'Presenting Priest Talks', accent: 'border-slate-300 bg-slate-50/80' },
];

export default function WeekendStagingCockpitPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const weekendId = typeof params?.id === 'string' ? params.id : '';

  const activeRole = useCommunioStore((s) => s.activeRole);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const candidates = useCommunioStore((s) => s.candidates);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const weekendStagingCockpits = useCommunioStore((s) => s.weekendStagingCockpits);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const weekendPreTeamDiscernments = useCommunioStore((s) => s.weekendPreTeamDiscernments);

  const updateWeekendStagingCockpit = useCommunioStore((s) => s.updateWeekendStagingCockpit);
  const setStagingScriptsLockedByZet = useCommunioStore((s) => s.setStagingScriptsLockedByZet);
  const setStagingZetFinalFlightApproved = useCommunioStore(
    (s) => s.setStagingZetFinalFlightApproved
  );
  const upsertCandidatePrayerMatch = useCommunioStore((s) => s.upsertCandidatePrayerMatch);
  const toggleCandidatePrayerMatchFlag = useCommunioStore(
    (s) => s.toggleCandidatePrayerMatchFlag
  );

  const perms = useMemo(() => getWeekendStagingPermissions(activeRole), [activeRole]);
  const myProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId),
    [communityProfiles, claimedProfileId]
  );
  const actorName = myProfile?.displayName ?? 'WWME Steward';

  const weekend: WeekendBatch | null = useMemo(() => {
    const all = weekends.length > 0 ? weekends : SEED_WEEKENDS;
    return (
      all.find((w) => w.id === weekendId) ??
      SEED_WEEKENDS.find((w) => w.id === weekendId) ??
      null
    );
  }, [weekends, weekendId]);

  const cockpit = useMemo(() => {
    if (!weekend) return null;
    const saved = weekendStagingCockpits.find((c) => c.weekendId === weekend.id);
    return saved ?? createDefaultStagingCockpit(weekend, weekendTeams);
  }, [weekend, weekendStagingCockpits, weekendTeams]);

  const [selectedPhaseOverride, setSelectedPhaseOverride] = useState<StagingPhase | null>(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [careModalOpen, setCareModalOpen] = useState(false);
  const [activeTalkNumber, setActiveTalkNumber] = useState<number | null>(null);
  const [kitModalOpen, setKitModalOpen] = useState(false);
  const [discernmentOpen, setDiscernmentOpen] = useState(false);
  const [financialModalOpen, setFinancialModalOpen] = useState(false);
  const [prayerDraftByCandidate, setPrayerDraftByCandidate] = useState<Record<string, string>>(
    {}
  );

  const activePhase: StagingPhase = useMemo(() => {
    if (selectedPhaseOverride) return selectedPhaseOverride;
    if (!cockpit) return 'phase_1_mobilization';
    return cockpit.currentPhase === 'completed_archived'
      ? 'phase_4_live_weekend'
      : cockpit.currentPhase;
  }, [selectedPhaseOverride, cockpit]);

  const metrics = useMemo(() => {
    if (!cockpit || !weekend) return null;
    return computeStagingCockpitMetrics(
      cockpit,
      weekend,
      candidates,
      candidatePrayerMatches,
      rookieWeekendRecords
    );
  }, [cockpit, weekend, candidates, candidatePrayerMatches, rookieWeekendRecords]);

  const weekendCandidates = useMemo(
    () => (weekend ? candidates.filter((c) => c.weekendId === weekend.id) : []),
    [candidates, weekend]
  );

  const weekendFinancialReport = useMemo(
    () =>
      weekend
        ? weekendFinancialReports.find((r) => r.weekendId === weekend.id) ?? null
        : null,
    [weekendFinancialReports, weekend]
  );

  const activeTalk: WeekendTalkReadinessItem | null = useMemo(() => {
    if (!cockpit || activeTalkNumber === null) return null;
    return cockpit.talks.find((t) => t.talkNumber === activeTalkNumber) ?? null;
  }, [cockpit, activeTalkNumber]);

  const prayerMatchesForWeekend = useMemo(
    () => (weekend ? candidatePrayerMatches.filter((m) => m.weekendId === weekend.id) : []),
    [candidatePrayerMatches, weekend]
  );

  const discernmentVoteCount = useMemo(
    () => (weekend ? weekendPreTeamDiscernments.filter((v) => v.weekendId === weekend.id).length : 0),
    [weekendPreTeamDiscernments, weekend]
  );

  if (!perms.canAccessCockpit) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#CB333B] to-[#53565A] px-6 py-5 text-white">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#F0B323] flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              60-Day Weekend Preparation Journey
            </p>
            <h1 className="mt-1 text-xl font-extrabold">
              Weekend Preparation Journey — Team Space
            </h1>
          </div>
          <div className="p-6 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-950 space-y-1">
                <p className="font-bold text-sm">
                  Prepared for the Presenting Team, Admin Couple, Pillar 1 &amp; ZET
                </p>
                <p className="leading-relaxed">
                  Our 60-Day Weekend Preparation Journey holds pastoral care notes for candidate
                  couples, talk workshopping progress, prayerful Sunday Pre-Team discernment, and
                  Love Offering stewardship entrusted to the Weekend serving team.
                </p>
              </div>
            </div>
            <Link
              href="/weekend"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#53565A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to The Weekend Ministry
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!weekend || !cockpit || !metrics) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <h1 className="text-xl font-extrabold text-slate-900">Weekend Batch Not Found</h1>
        <p className="text-xs text-slate-600">
          Select an active or upcoming Diocese of Parañaque Weekend to walk through its 60-day
          preparation journey.
        </p>
        <Link
          href="/weekend"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#CB333B] px-4 py-2 text-xs font-bold text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Return to Pillar 1: The Weekend
        </Link>
      </div>
    );
  }

  const countdownBadge =
    weekend.status === 'completed'
      ? 'Completed with Gratitude'
      : metrics.daysUntilStart > 0
      ? `${metrics.daysUntilStart} ${metrics.daysUntilStart === 1 ? 'Day' : 'Days'} Until the Weekend`
      : metrics.daysUntilStart >= -2
      ? 'Weekend In Progress'
      : 'Post-Weekend Thanksgiving';

  const isSundayOrLive =
    weekend.status === 'completed' || metrics.daysUntilStart <= 0;

  const financialTotals = weekendFinancialReport
    ? computeWeekendFinancialTotals(weekendFinancialReport)
    : null;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Weekend Preparation Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#CB333B] via-[#a72830] to-[#53565A] p-5 sm:p-6 text-white shadow-md space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/weekend"
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/25 transition"
              >
                <ArrowLeft className="h-3 w-3" />
                Pillar 1: The Weekend
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323] px-3 py-1 text-[11px] font-extrabold text-slate-900">
                <Compass className="h-3.5 w-3.5" />
                {countdownBadge}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white/95">
                {metrics.isT60Active
                  ? `60-Day Preparation Open (Since ${cockpit.t60ActivationDate})`
                  : `Opens ${cockpit.t60ActivationDate}`}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight">
              Weekend Preparation Journey | Batch #{weekend.batchNumber} (
              {formatWeekendName(weekend.startDate)})
            </h1>
            <p className="text-xs sm:text-sm text-white/85">
              {weekend.venueName} · {weekend.startDate} to {weekend.endDate} · {perms.roleBadge}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              aria-label="Switch Weekend Batch"
              value={weekend.id}
              onChange={(e) => router.push(`/weekend/${e.target.value}/staging`)}
              className="rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-xs font-bold text-white backdrop-blur-xs focus:outline-none [&>option]:text-slate-900"
            >
              {[...weekends]
                .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    Batch #{w.batchNumber} — {formatWeekendName(w.startDate)}
                  </option>
                ))}
            </select>

            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#CB333B] shadow-sm hover:bg-slate-100 transition"
            >
              <Phone className="h-3.5 w-3.5" />
              Contact Weekend Team
            </button>
          </div>
        </div>

        {/* 4-Stage Preparation Journey Steps */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-white/15">
          {JOURNEY_STAGES.map((phase) => {
            const isActive = activePhase === phase.key;
            const hasAlert =
              (phase.key === 'phase_1_mobilization' &&
                metrics.isBelowMinimumViability &&
                metrics.isPastT30) ||
              (phase.key === 'phase_2_script_readiness' &&
                (metrics.hasScriptLockAlert ||
                  metrics.rookieChecks.some((r) => r.hasConflict || r.missingObserver)));
            const isComplete =
              (phase.key === 'phase_1_mobilization' &&
                metrics.confirmedCouplesCount >= STAGING_MIN_VIABILITY_COUPLES &&
                cockpit.teamOrientationCompleted) ||
              (phase.key === 'phase_2_script_readiness' &&
                metrics.lockedTalksCount === 13 &&
                cockpit.scriptsLockedByZet) ||
              (phase.key === 'phase_3_flight_check' &&
                cockpit.teamBuildingCompleted &&
                cockpit.paraphernaliaKitVerified &&
                cockpit.liturgyKitVerified &&
                cockpit.zetFinalFlightApproved) ||
              (phase.key === 'phase_4_live_weekend' &&
                weekendFinancialReport?.status === 'audited_approved');

            return (
              <button
                key={phase.key}
                type="button"
                onClick={() => setSelectedPhaseOverride(phase.key)}
                className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition ${
                  isActive
                    ? 'border-[#F0B323] bg-white text-slate-900 shadow-md'
                    : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-extrabold uppercase tracking-wider ${
                      isActive ? 'text-[#CB333B]' : 'text-[#F0B323]'
                    }`}
                  >
                    Stage {phase.step} · {phase.window}
                  </span>
                  {hasAlert ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#CB333B]" />
                  ) : isComplete ? (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        isActive ? 'text-emerald-600' : 'text-emerald-300'
                      }`}
                    />
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs font-extrabold">{phase.label}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Phase Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
            {STAGING_PHASE_META[activePhase].title}
          </h2>
          <p className="text-xs text-slate-500">
            {STAGING_PHASE_META[activePhase].subtitle}
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700">
          Window: {STAGING_PHASE_META[activePhase].windowLabel}
        </span>
      </div>

      {/* ====================================================================== */}
      {/* STAGE 1: INVITING & WELCOMING COUPLES (60 TO 30 DAYS OUT)              */}
      {/* ====================================================================== */}
      {activePhase === 'phase_1_mobilization' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Candidate Couples Journey */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#CB333B]" />
                  Inviting Couples to the Weekend
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Community Goal: <strong>{STAGING_TARGET_COUPLES} couples</strong> · Minimum to
                  Proceed: <strong>{STAGING_MIN_VIABILITY_COUPLES} couples</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCareModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#00A3AD] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-[#008b94] transition"
              >
                <HeartPulse className="h-3.5 w-3.5" />
                Candidate Care &amp; Rooming
              </button>
            </div>

            {/* Prayerful Invitation Call if fewer than 5 confirmed */}
            {metrics.isBelowMinimumViability && (
              <div
                className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
                  metrics.isPastT30
                    ? 'border-red-300 bg-red-50 text-red-950'
                    : 'border-amber-200 bg-amber-50 text-amber-950'
                }`}
              >
                <AlertTriangle
                  className={`h-4 w-4 shrink-0 mt-0.5 ${
                    metrics.isPastT30 ? 'text-[#CB333B]' : 'text-amber-700'
                  }`}
                />
                <div>
                  <p className="font-extrabold">
                    {metrics.isPastT30
                      ? 'Prayerful Invitation Call (Pillar 1 & ZET): Fewer than 5 Confirmed Couples with 30 Days to Go'
                      : `Invitation Journey: ${metrics.confirmedCouplesCount} of ${STAGING_MIN_VIABILITY_COUPLES} minimum couples confirmed so far`}
                  </p>
                  <p className="mt-0.5 text-[11px]">
                    Let’s joyfully share our witness in parishes, Love Circles, and with friends so
                    at least 5 couples can experience this gift of love together.
                  </p>
                </div>
              </div>
            )}

            {/* Progress Bar */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setCareModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setCareModalOpen(true);
                }
              }}
              className="cursor-pointer rounded-xl border border-slate-200 bg-slate-50 p-4 hover:border-[#00A3AD] transition space-y-3"
            >
              <div className="flex items-end justify-between">
                <div>
                  <span className="text-3xl font-extrabold text-slate-900">
                    {metrics.confirmedCouplesCount}
                  </span>
                  <span className="ml-1.5 text-xs font-bold text-slate-500">
                    / {STAGING_TARGET_COUPLES} Community Goal Couples
                  </span>
                </div>
                <span className="text-xs font-extrabold text-[#007a82]">
                  {metrics.totalCandidatesCount} Couples Invited &amp; Inquiring
                </span>
              </div>

              <div className="relative h-5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    metrics.confirmedCouplesCount >= STAGING_TARGET_COUPLES
                      ? 'bg-emerald-600'
                      : metrics.confirmedCouplesCount >= STAGING_MIN_VIABILITY_COUPLES
                      ? 'bg-[#00A3AD]'
                      : 'bg-[#CB333B]'
                  }`}
                  style={{ width: `${Math.max(4, metrics.barometerPercent)}%` }}
                />
                {/* Minimum to Proceed Marker at 5/15 = 33.3% */}
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                  style={{ left: '33.33%' }}
                  title="Minimum to Proceed: 5 Couples"
                />
              </div>

              <div className="flex items-center justify-between text-[10px] font-bold text-slate-500">
                <span>0</span>
                <span className="text-slate-800">▲ Minimum to Proceed (5 Couples)</span>
                <span>Joyful Goal (15 Couples)</span>
              </div>
            </div>

            {/* Candidate Medical & Pastoral Care Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                  Dietary Flags
                </p>
                <p className="mt-1 text-xl font-extrabold text-amber-950">
                  {metrics.dietaryFlagCount}
                </p>
                <p className="text-[11px] text-amber-900/80">
                  Diabetic, vegetarian, allergies
                </p>
              </div>
              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#CB333B]">
                  Mobility / Pastoral Notes
                </p>
                <p className="mt-1 text-xl font-extrabold text-rose-950">
                  {metrics.mobilityFlagCount}
                </p>
                <p className="text-[11px] text-rose-900/80">
                  Ground-floor rooms &amp; priest care
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Rooms Assigned
                </p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {weekendCandidates.filter((c) => c.roomNumber.trim() !== '').length}/
                  {weekendCandidates.length}
                </p>
                <p className="text-[11px] text-slate-500">Retreat house rooming list</p>
              </div>
            </div>
          </div>

          {/* Orientation & Team Alignment Mass Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <CalendarCheck2 className="h-4 w-4 text-[#F0B323]" />
                Orientation &amp; Team Alignment Mass
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Preliminary team gathering and Eucharistic celebration to unite the Presenting
                Team and Admin Couple.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <label className="block">
                <span className="font-bold text-slate-700">Scheduled Date</span>
                <input
                  type="date"
                  disabled={!perms.canEditOperational}
                  value={cockpit.teamOrientationDate ?? ''}
                  onChange={(e) =>
                    updateWeekendStagingCockpit(weekend.id, {
                      teamOrientationDate: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                />
              </label>

              <label className="block">
                <span className="font-bold text-slate-700">Parish / Venue</span>
                <input
                  type="text"
                  disabled={!perms.canEditOperational}
                  placeholder="e.g. Presentation of the Child Jesus Parish"
                  value={cockpit.teamOrientationVenue ?? ''}
                  onChange={(e) =>
                    updateWeekendStagingCockpit(weekend.id, {
                      teamOrientationVenue: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                />
              </label>

              <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!perms.canEditOperational}
                  checked={cockpit.teamOrientationCompleted}
                  onChange={(e) =>
                    updateWeekendStagingCockpit(weekend.id, {
                      teamOrientationCompleted: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-emerald-600"
                />
                <span className="font-extrabold text-slate-800">
                  Team Alignment Mass &amp; Orientation Completed
                </span>
              </label>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedPhaseOverride('phase_2_script_readiness')}
                className="w-full cursor-pointer rounded-xl bg-[#53565A] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-700 transition"
              >
                Continue to Stage 2: Talk Preparation →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* STAGE 2: TALK WORKSHOPPING & HEART PREPARATION (30 TO 21 DAYS OUT)     */}
      {/* ====================================================================== */}
      {activePhase === 'phase_2_script_readiness' && (
        <div className="space-y-5">
          {/* 3-Week Talk Readiness Covenant Bar */}
          <div
            className={`rounded-2xl border p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
              metrics.hasScriptLockAlert
                ? 'border-red-300 bg-red-50/70'
                : cockpit.scriptsLockedByZet
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#53565A] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F0B323]">
                  <BookOpenCheck className="h-3 w-3" />
                  3-Week Talk Readiness Milestone
                </span>
                <span className="text-xs font-bold text-slate-600">
                  3-Week Target Date: <strong>{cockpit.t21ScriptLockDeadline}</strong>
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                {metrics.lockedTalksCount} of 13 Weekend Talks Workshopped &amp; Ready
              </h3>
              <p className="text-xs text-slate-600">
                In Workshopping: <strong>{metrics.workshoppingTalksCount}</strong> · Writing:{' '}
                <strong>{metrics.draftingTalksCount}</strong>
                {cockpit.scriptsLockedByZet && cockpit.scriptsLockedByName && (
                  <>
                    {' '}
                    · ZET Affirmation: <strong className="text-emerald-700">{cockpit.scriptsLockedByName}</strong>
                  </>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {perms.canSignOffZet ? (
                <button
                  type="button"
                  onClick={() =>
                    setStagingScriptsLockedByZet(
                      weekend.id,
                      actorName,
                      !cockpit.scriptsLockedByZet
                    )
                  }
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    cockpit.scriptsLockedByZet
                      ? 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {cockpit.scriptsLockedByZet
                    ? 'ZET Talk Readiness Affirmed (Undo)'
                    : 'ZET: Affirm All Talks Ready'}
                </button>
              ) : (
                <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
                  {cockpit.scriptsLockedByZet
                    ? 'ZET Talk Readiness Affirmed'
                    : 'Awaiting ZET Talk Affirmation'}
                </span>
              )}
            </div>
          </div>

          {/* Rookie Presenting Couple Care Check Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Crown className="h-4 w-4 text-[#F0B323]" />
                  Rookie Presenting Couple Accompaniment Check
                </h3>
                <p className="text-[11px] text-slate-500">
                  Ensures every Rookie couple (1st or 2nd time presenting a set) is lovingly
                  accompanied by an Observing Admin Couple distinct from their Workshopping Couple.
                </p>
              </div>
              <Link
                href="/teams"
                className="text-xs font-bold text-[#00A3AD] hover:underline"
              >
                Manage Rookie Accompaniment →
              </Link>
            </div>

            {metrics.rookieChecks.length === 0 ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                All presenting couples and Rookie mentoring pairs for Batch #{weekend.batchNumber}{' '}
                are warmly set up and ready to serve.
              </div>
            ) : (
              <div className="space-y-2">
                {metrics.rookieChecks.map((rc) => {
                  const issue = rc.hasConflict || rc.missingObserver;
                  return (
                    <div
                      key={`${rc.coupleName}-${rc.talkSet}`}
                      className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                        issue
                          ? 'border-red-300 bg-red-50 text-red-950'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      }`}
                    >
                      <div>
                        <p className="font-extrabold">
                          {rc.coupleName} — {rc.talkSet}
                        </p>
                        <p className="text-[11px]">
                          Workshopper: <strong>{rc.workshopperCouple}</strong> · Observing
                          Admin: <strong>{rc.observingAdminCouple}</strong>
                        </p>
                      </div>
                      <span className="font-extrabold text-[11px]">{rc.message}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 13-Talk Readiness Board grouped by Presenting Unit */}
          <div className="space-y-4">
            {TALK_GROUPS.map((grp) => {
              const groupTalks = cockpit.talks.filter(
                (t) => t.assignedPresenterType === grp.key
              );
              return (
                <section
                  key={grp.key}
                  className={`rounded-2xl border p-4 space-y-3 ${grp.accent}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                      <BookOpenCheck className="h-4 w-4 text-[#CB333B]" />
                      {grp.label}
                    </h3>
                    <span className="text-[11px] font-bold text-slate-600">
                      {groupTalks.filter((t) => t.status === 'certified_locked').length}/
                      {groupTalks.length} Ready
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {groupTalks.map((talk) => {
                      const meta = TALK_READINESS_META[talk.status];
                      const overdue =
                        metrics.isPastT21 && talk.status !== 'certified_locked';
                      return (
                        <button
                          key={talk.talkNumber}
                          type="button"
                          onClick={() => setActiveTalkNumber(talk.talkNumber)}
                          className={`cursor-pointer rounded-xl border bg-white p-3.5 text-left shadow-xs hover:shadow-md transition space-y-2 ${
                            overdue
                              ? 'border-[#CB333B] ring-1 ring-[#CB333B]/40'
                              : 'border-slate-200 hover:border-[#00A3AD]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                              Talk {talk.talkNumber} · {talk.dayLabel}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${meta.badgeClass}`}
                            >
                              {meta.shortLabel}
                            </span>
                          </div>
                          <p className="text-xs font-extrabold text-slate-900">
                            {talk.talkTitle}
                          </p>
                          <div className="text-[11px] text-slate-600 space-y-0.5">
                            <p className="truncate">
                              Presenter: <strong className="text-slate-800">{talk.presenterName}</strong>
                            </p>
                            <p className="truncate">
                              Workshopper:{' '}
                              <span className="font-semibold">
                                {talk.workshopperCoupleName || 'Unassigned'}
                              </span>
                            </p>
                          </div>
                          {overdue && (
                            <p className="text-[10px] font-extrabold text-[#CB333B] flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              Awaiting final workshopping (past 3-week target)
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================== */}
      {/* PHASE 3: FLIGHT CHECK & SPIRITUAL PREPARATION (T-21 TO T-0 DAYS)       */}
      {/* ====================================================================== */}
      {activePhase === 'phase_3_flight_check' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Team Building Potluck & Mass */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Home className="h-4 w-4 text-[#CB333B]" />
                  Team Building Potluck &amp; Mass
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Mandatory team fellowship at a member&apos;s home to build unity, share
                  expectations, and review the Weekend flow.
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="block">
                  <span className="font-bold text-slate-700">Gathering Date</span>
                  <input
                    type="date"
                    disabled={!perms.canEditOperational}
                    value={cockpit.teamBuildingDate ?? ''}
                    onChange={(e) =>
                      updateWeekendStagingCockpit(weekend.id, {
                        teamBuildingDate: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                  />
                </label>

                <label className="block">
                  <span className="font-bold text-slate-700">Host Home / Venue</span>
                  <input
                    type="text"
                    disabled={!perms.canEditOperational}
                    value={cockpit.teamBuildingHost ?? ''}
                    onChange={(e) =>
                      updateWeekendStagingCockpit(weekend.id, {
                        teamBuildingHost: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                  />
                </label>

                <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!perms.canEditOperational}
                    checked={cockpit.teamBuildingCompleted}
                    onChange={(e) =>
                      updateWeekendStagingCockpit(weekend.id, {
                        teamBuildingCompleted: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-emerald-600"
                  />
                  <span className="font-extrabold text-slate-800">
                    Team Building Potluck &amp; Mass Completed
                  </span>
                </label>
              </div>
            </div>

            {/* Paraphernalia & Liturgy Kit Readiness */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <ClipboardList className="h-4 w-4 text-[#00A3AD]" />
                  Retreat &amp; Liturgical Kit Readiness
                </h3>
                <p className="text-[11px] text-slate-500">
                  Admin Couple &amp; Sacristy checklist covering name tags, 10/10 bells,
                  banners, hosts, wine, vestments, and Vow Renewal keepsakes.
                </p>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Retreat Supplies
                    </span>
                    <span className="text-lg font-extrabold text-slate-900">
                      {metrics.paraphernaliaVerifiedCount}/{metrics.paraphernaliaTotalCount}
                    </span>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <span className="text-[10px] font-bold uppercase text-slate-500 block">
                      Liturgy Kit
                    </span>
                    <span className="text-lg font-extrabold text-slate-900">
                      {metrics.liturgyVerifiedCount}/{metrics.liturgyTotalCount}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setKitModalOpen(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00A3AD] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#008b94] transition"
              >
                <Church className="h-4 w-4" />
                Open Supplies &amp; Sacristy List
              </button>
            </div>

            {/* ZET Pastoral Blessing for the Weekend */}
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-amber-50/50 p-5 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323]/30 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-950">
                  <Crown className="h-3 w-3" />
                  Zone Ecclesial Team Blessing
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Pastoral Blessing &amp; Readiness
                </h3>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Affirms that our couples, talks, liturgy, and diocesan prayer vigil are lovingly
                  prepared as we welcome everyone on Friday evening.
                </p>
                {cockpit.zetFinalFlightApproved && cockpit.zetFinalFlightApprovedBy && (
                  <p className="text-xs font-extrabold text-emerald-700 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" />
                    Blessed by {cockpit.zetFinalFlightApprovedBy}
                  </p>
                )}
              </div>

              {perms.canSignOffZet ? (
                <button
                  type="button"
                  onClick={() =>
                    setStagingZetFinalFlightApproved(
                      weekend.id,
                      actorName,
                      !cockpit.zetFinalFlightApproved
                    )
                  }
                  className={`inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold transition ${
                    cockpit.zetFinalFlightApproved
                      ? 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
                      : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {cockpit.zetFinalFlightApproved
                    ? 'ZET Blessing Confirmed (Undo)'
                    : 'Offer ZET Pastoral Blessing'}
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-[11px] font-bold text-slate-600">
                  {cockpit.zetFinalFlightApproved
                    ? 'ZET Pastoral Blessing Confirmed'
                    : 'Awaiting ZET Pastoral Blessing'}
                </div>
              )}
            </div>
          </div>

          {/* 1:1 Candidate & Prayer Couple Companionship */}
          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                  1:1 Candidate &amp; Prayer Couple Companionship
                </h3>
                <p className="text-[11px] text-slate-500">
                  Pair every candidate couple with an encountered Prayer Couple, welcome Palanca
                  love letters, and confirm Sunday 3:30 PM Grand Salubong presence.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-700">
                <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5">
                  Matched: {metrics.prayerMatchedCount}/{weekendCandidates.length}
                </span>
                <span className="rounded-full bg-amber-100 text-amber-900 px-2.5 py-0.5">
                  Palanca: {metrics.palancaReceivedCount}
                </span>
                <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5">
                  Salubong 3:30 PM: {metrics.salubongConfirmedCount}
                </span>
              </div>
            </div>

            {weekendCandidates.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 space-y-2">
                <p>No candidate couples registered for this Weekend yet.</p>
                <button
                  type="button"
                  onClick={() => setCareModalOpen(true)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD] px-3 py-1.5 text-xs font-bold text-white"
                >
                  Add Candidate Couples in Care Manager
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50/70 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">Candidate Couple</th>
                      <th className="px-4 py-2.5">Assigned Prayer Couple</th>
                      <th className="px-4 py-2.5 text-center">Palanca Received</th>
                      <th className="px-4 py-2.5 text-center">Sunday 3:30 PM Salubong</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {weekendCandidates.map((cand) => {
                      const match = prayerMatchesForWeekend.find(
                        (m) => m.candidateId === cand.id
                      );
                      const draftName =
                        prayerDraftByCandidate[cand.id] ??
                        match?.prayerCoupleDisplayName ??
                        '';
                      return (
                        <tr key={cand.id} className="hover:bg-slate-50/60">
                          <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                            {(cand.wifeNickname || cand.wifeName).trim()
                              ? `${cand.husbandNickname || cand.husbandName} ❤️ ${cand.wifeNickname || cand.wifeName}`
                              : cand.husbandNickname || cand.husbandName}
                            <span className="block text-[10px] font-normal text-slate-500">
                              {cand.homeParish || 'Diocese of Parañaque'}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                disabled={!perms.canEditOperational}
                                placeholder="Assign Prayer Couple (e.g. Eric❤️Judy)"
                                value={draftName}
                                onChange={(e) =>
                                  setPrayerDraftByCandidate((prev) => ({
                                    ...prev,
                                    [cand.id]: e.target.value,
                                  }))
                                }
                                onBlur={() => {
                                  if (!perms.canEditOperational) return;
                                  if (draftName.trim()) {
                                    upsertCandidatePrayerMatch({
                                      weekendId: weekend.id,
                                      candidateId: cand.id,
                                      prayerCoupleDisplayName: draftName.trim(),
                                    });
                                  }
                                }}
                                className="w-full min-w-[210px] rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              disabled={!perms.canEditOperational || !match}
                              onClick={() =>
                                toggleCandidatePrayerMatchFlag(
                                  cand.id,
                                  'palancaLetterReceived'
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition disabled:opacity-40 ${
                                match?.palancaLetterReceived
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              <MailCheck className="h-3.5 w-3.5" />
                              {match?.palancaLetterReceived ? 'Received' : 'Pending'}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              type="button"
                              disabled={!perms.canEditOperational || !match}
                              onClick={() =>
                                toggleCandidatePrayerMatchFlag(
                                  cand.id,
                                  'confirmedAttendingSalubong'
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition disabled:opacity-40 ${
                                match?.confirmedAttendingSalubong
                                  ? 'bg-[#00A3AD] text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              {match?.confirmedAttendingSalubong ? 'Confirmed' : 'Confirm'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ====================================================================== */}
      {/* STAGE 4: LIVING THE WEEKEND & SUNDAY THANKSGIVING (FRI – SUN)          */}
      {/* ====================================================================== */}
      {activePhase === 'phase_4_live_weekend' && (
        <div className="space-y-5">
          {/* Live Weekend Flow & Dialogue Bell */}
          <LiveWeekendScheduleConsole
            weekend={weekend}
            canEdit={perms.canEditOperational}
          />

          {/* Sunday Ministry Cards: Prayerful Pre-Team Discernment + Love Offering Stewardship */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Confidential Pre-Team Discernment Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700">
                    <Lock className="h-3 w-3 text-[#CB333B]" />
                    Sunday Morning Prayerful Session
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    {discernmentVoteCount} Discernment Response{discernmentVoteCount === 1 ? '' : 's'}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Sunday Pre-Team Prayerful Discernment
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Private prayerful discernment space for the 7 Presenting Team members (3
                  couples + Team Priest). Each sharing stays confidential until all 7 members
                  have prayerfully responded.
                </p>
                {!isSundayOrLive && (
                  <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
                    Opens officially on Sunday morning of the Weekend ({weekend.endDate}).
                    Presenting Team &amp; ZET may preview now to prepare together in prayer.
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={!perms.canCastDiscernmentVote}
                onClick={() => setDiscernmentOpen(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#53565A] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-slate-700 disabled:opacity-40 transition"
              >
                <HeartHandshake className="h-3.5 w-3.5 text-[#F0B323]" />
                Open Pre-Team Discernment
              </button>
            </div>

            {/* Post-Closing Mass Financial Stewardship Report */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#CB333B]/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#CB333B]">
                    <Coins className="h-3 w-3" />
                    Sunday Closing Mass Stewardship
                  </span>
                  {weekendFinancialReport && (
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                        FINANCIAL_REPORT_STATUS_META[weekendFinancialReport.status].badgeClass
                      }`}
                    >
                      {FINANCIAL_REPORT_STATUS_META[weekendFinancialReport.status].shortLabel}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Weekend Love Offering &amp; Financial Report
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Private team counting after Talk 12, check &amp; pledge care, retreat house
                  settlement, and team affirmation shared directly with our Finance Couple under
                  Pillar 4: Structure.
                </p>

                {financialTotals && perms.canOpenFinancialReport && (
                  <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
                      <span className="text-[10px] font-bold text-slate-500 block">Love Offering</span>
                      <span className="font-extrabold text-slate-900">
                        {formatPeso(financialTotals.totalWeekendTake)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
                      <span className="text-[10px] font-bold text-slate-500 block">Expenses</span>
                      <span className="font-extrabold text-slate-900">
                        {formatPeso(financialTotals.totalExpenses)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-2">
                      <span className="text-[10px] font-bold text-slate-500 block">Net Position</span>
                      <span
                        className={`font-extrabold ${
                          financialTotals.netFinancialPosition >= 0
                            ? 'text-emerald-700'
                            : 'text-[#CB333B]'
                        }`}
                      >
                        {formatPeso(financialTotals.netFinancialPosition, true)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {perms.canOpenFinancialReport && (
                  <button
                    type="button"
                    onClick={() => setFinancialModalOpen(true)}
                    className="flex-1 inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#CB333B] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#b02b32] shadow-sm transition"
                  >
                    <Coins className="h-4 w-4 text-[#F0B323]" />
                    {weekendFinancialReport
                      ? 'Open Weekend Financial Report'
                      : 'Start Weekend Financial Report'}
                  </button>
                )}
                {perms.canAuditFinance && (
                  <Link
                    href="/structure/finance/weekends"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-3.5 py-2.5 text-xs font-extrabold text-[#007a82] hover:bg-[#00A3AD]/20 transition"
                  >
                    <Landmark className="h-3.5 w-3.5" />
                    Finance Stewardship
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Modals & Drawers */}
      <TeamContactDirectoryModal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        weekend={weekend}
      />
      <CandidateCareProfileModal
        open={careModalOpen}
        onClose={() => setCareModalOpen(false)}
        weekend={weekend}
        canEdit={perms.canEditOperational}
      />
      <TalkCertificationModal
        open={activeTalkNumber !== null}
        onClose={() => setActiveTalkNumber(null)}
        weekendId={weekend.id}
        talk={activeTalk}
        t21Deadline={cockpit.t21ScriptLockDeadline}
        isPastT21={metrics.isPastT21}
        canEdit={perms.canEditOperational}
      />
      <ParaphernaliaChecklistModal
        open={kitModalOpen}
        onClose={() => setKitModalOpen(false)}
        cockpit={cockpit}
        verifierName={actorName}
        canEdit={perms.canEditOperational}
      />
      <PreTeamDiscernmentDrawer
        open={discernmentOpen}
        onClose={() => setDiscernmentOpen(false)}
        weekend={weekend}
        canVote={perms.canCastDiscernmentVote}
        actorName={actorName}
        actorProfileId={myProfile?.id}
      />
      <WeekendFinancialReportModal
        open={financialModalOpen}
        onClose={() => setFinancialModalOpen(false)}
        weekend={weekend}
        initialMode={perms.canAuditFinance ? 'audit' : 'admin'}
      />
    </div>
  );
}
