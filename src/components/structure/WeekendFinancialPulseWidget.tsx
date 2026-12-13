'use client';

import { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  FileSpreadsheet,
  HeartHandshake,
  Lock,
  Receipt,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { Button, Textarea } from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { computeWeekendFinancialPulse } from '@/lib/finance-stewardship-seed';
import { filterWeekendGiftsForRole } from '@/lib/sustain-weekend-sync';
import {
  FINANCIAL_REPORT_STATUS_META,
  computeWeekendFinancialTotals,
} from '@/lib/weekend-financial-report';
import { cn, formatPHP } from '@/lib/utils';
import type { WeekendFinancialReport } from '@/types/communio';

interface WeekendFinancialPulseWidgetProps {
  /** Opens the full editable WeekendFinancialReportModal for a given weekendId. */
  onOpenFullReportModal: (weekendId: string) => void;
  /** Optional toast callback for audit / receivable confirmations. */
  onNotify?: (message: string) => void;
}

type DrillTarget =
  | { kind: 'upcoming' }
  | { kind: 'report'; reportId: string }
  | null;

export function WeekendFinancialPulseWidget({
  onOpenFullReportModal,
  onNotify,
}: WeekendFinancialPulseWidgetProps) {
  const { role, profile, canEditStructurePortfolio } = usePermissions();
  const canEditFinance = canEditStructurePortfolio('finance');

  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const weekendGifts = useCommunioStore((s) => s.weekendGifts);
  const weekendAnonymousGiftSummaries = useCommunioStore(
    (s) => s.weekendAnonymousGiftSummaries
  );
  const financeTalk12Offerings = useCommunioStore((s) => s.financeTalk12Offerings);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const weekendFeeHandoffSummaries = useCommunioStore(
    (s) => s.weekendFeeHandoffSummaries
  );
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const auditWeekendFinancialReport = useCommunioStore(
    (s) => s.auditWeekendFinancialReport
  );
  const toggleFinancialCheckCleared = useCommunioStore(
    (s) => s.toggleFinancialCheckCleared
  );
  const toggleFinancialPledgeFulfilled = useCommunioStore(
    (s) => s.toggleFinancialPledgeFulfilled
  );

  // Controlled modal state so Desktop quick-click buttons and Phone/Tablet pop-up share
  // the exact same single-modal drill-down experience.
  const [modalOpen, setModalOpen] = useState(false);
  const [drillTarget, setDrillTarget] = useState<DrillTarget>(null);
  const [auditNotes, setAuditNotes] = useState('');
  const [auditFeedback, setAuditFeedback] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  const visibleNamedGifts = useMemo(
    () =>
      filterWeekendGiftsForRole(weekendGifts, role, claimedProfileId ?? undefined).filter(
        (g) => !g.isAnonymous
      ),
    [weekendGifts, role, claimedProfileId]
  );

  const pulse = useMemo(
    () =>
      computeWeekendFinancialPulse({
        weekends,
        candidates,
        reports: weekendFinancialReports,
        visibleNamedGifts,
        anonymousGiftSummaries: weekendAnonymousGiftSummaries,
        talk12Offerings: financeTalk12Offerings,
        ledgerEntries,
        weekendFeeHandoffSummaries,
      }),
    [
      weekends,
      candidates,
      weekendFinancialReports,
      visibleNamedGifts,
      weekendAnonymousGiftSummaries,
      financeTalk12Offerings,
      ledgerEntries,
      weekendFeeHandoffSummaries,
    ]
  );

  const weekendById = useMemo(
    () => new Map(weekends.map((w) => [w.id, w])),
    [weekends]
  );

  const sortedReports = useMemo(
    () =>
      [...weekendFinancialReports].sort((a, b) => {
        const dateA = weekendById.get(a.weekendId)?.startDate ?? a.updatedAt;
        const dateB = weekendById.get(b.weekendId)?.startDate ?? b.updatedAt;
        return dateB.localeCompare(dateA);
      }),
    [weekendFinancialReports, weekendById]
  );

  const selectedReport: WeekendFinancialReport | null = useMemo(() => {
    if (drillTarget?.kind !== 'report') return null;
    return sortedReports.find((r) => r.id === drillTarget.reportId) ?? null;
  }, [drillTarget, sortedReports]);

  const selectedReportWeekend = selectedReport
    ? weekendById.get(selectedReport.weekendId) ?? null
    : null;
  const selectedReportTotals = selectedReport
    ? computeWeekendFinancialTotals(selectedReport)
    : null;

  const fundedPercent =
    pulse.upcoming.estimatedTotalCostPhp > 0
      ? Math.min(
          100,
          Math.round(
            (pulse.upcoming.totalFundedPhp / pulse.upcoming.estimatedTotalCostPhp) * 100
          )
        )
      : 0;

  const openUpcomingDrill = () => {
    setAuditFeedback(null);
    setDrillTarget({ kind: 'upcoming' });
    setModalOpen(true);
  };

  const openReportDrill = (reportId: string) => {
    const r = sortedReports.find((item) => item.id === reportId);
    setAuditNotes(r?.financeAuditNotes ?? '');
    setAuditFeedback(null);
    setDrillTarget({ kind: 'report', reportId });
    setModalOpen(true);
  };

  const handleAuditDecision = useCallback(
    (decision: 'approve' | 'return') => {
      if (!selectedReport || !canEditFinance) return;
      const auditorName = profile?.coupleNickname || 'Pillar 4 Finance Couple';
      const auditorId = claimedProfileId || 'finance-couple';
      const res = auditWeekendFinancialReport(
        selectedReport.id,
        decision,
        auditorName,
        auditorId,
        auditNotes
      );
      if (!res.ok) {
        setAuditFeedback({
          tone: 'err',
          text: res.error || 'Could not complete audit action.',
        });
        return;
      }
      const msg =
        decision === 'approve'
          ? 'Report marked Audited ✓ and net Excess/(Deficit) posted to the Diocesan Treasury Ledger.'
          : 'Report returned to the Admin Couple with revision notes.';
      setAuditFeedback({ tone: 'ok', text: msg });
      onNotify?.(msg);
    },
    [
      selectedReport,
      canEditFinance,
      profile?.coupleNickname,
      claimedProfileId,
      auditWeekendFinancialReport,
      auditNotes,
      onNotify,
    ]
  );

  // --- Audit Status Pill ---
  const auditPill = (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        pulse.concluded.isAudited
          ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border border-amber-300 bg-amber-50 text-amber-900'
      )}
    >
      {pulse.concluded.isAudited ? (
        <CheckCircle2 className="h-3 w-3 text-emerald-600" />
      ) : (
        <Clock className="h-3 w-3 text-amber-600" />
      )}
      {pulse.concluded.auditStatusLabel}
    </span>
  );

  // --- Full 2-Part Inline Hero Body (Desktop) & Modal Level 1 Top ---
  const renderTwoPartBody = (isInModal: boolean) => (
    <div className={cn('space-y-4 min-w-0', !isInModal && 'p-4 sm:p-5')}>
      {!isInModal && (
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A6200]">
              <Coins className="h-3.5 w-3.5 text-[#D49700]" />
              Pillar 4 · Finance · Weekend Financial Pulse
            </p>
            <h1 className="mt-0.5 font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
              preparing &amp; auditing weekend finances
            </h1>
          </div>
          {auditPill}
        </div>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2 min-w-0">
        {/* PART A — UPCOMING WEEKEND POSITION & NEEDS */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl bg-[#FFFDF7] p-4 border border-[#F0B323]/35">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A6200]">
                <Sparkles className="h-3.5 w-3.5 text-[#D49700]" />
                Upcoming Weekend Needs
              </span>
              <span className="text-[11px] font-medium text-[#53565A]/75 truncate">
                {pulse.upcoming.weekend
                  ? pulse.upcoming.weekend.title ||
                    `Batch #${pulse.upcoming.weekend.batchNumber}`
                  : 'Next Weekend'}
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-1.5">
                <p className="font-heading text-lg sm:text-xl font-bold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.upcoming.totalFundedPhp)}
                </p>
                <p className="text-xs text-[#53565A]/75 tabular-nums">
                  of {formatPHP(pulse.upcoming.estimatedTotalCostPhp)} est.
                </p>
              </div>
              <div
                className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#F0B323]/20"
                role="progressbar"
                aria-valuenow={fundedPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Upcoming Weekend funding progress"
              >
                <div
                  className="h-full rounded-full bg-[#D49700] transition-all duration-300"
                  style={{ width: `${fundedPercent}%` }}
                />
              </div>
              <p className="mt-1 text-xs font-medium text-[#53565A] tabular-nums">
                {pulse.upcoming.remainingNeedPhp > 0 ? (
                  <>
                    Remaining need:{' '}
                    <span className="font-semibold text-[#CB333B]">
                      {formatPHP(pulse.upcoming.remainingNeedPhp)}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold text-emerald-700">
                    Estimated venue &amp; lodging cost covered
                  </span>
                )}
              </p>
            </div>

            <dl className="space-y-1.5 border-t border-[#F0B323]/25 pt-2.5 text-xs">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#53565A]/75">
                  Reservation Fees Collected
                  {pulse.upcoming.reservationPaidCount > 0 && (
                    <span className="ml-1 text-[10px] text-[#53565A]/60 tabular-nums">
                      ({pulse.upcoming.reservationPaidCount} paid)
                    </span>
                  )}
                </dt>
                <dd className="font-semibold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.upcoming.reservationFeesCollectedPhp)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#53565A]/75">
                  Sponsored Slots Needed
                  {pulse.upcoming.assistanceFlaggedCount > 0 && (
                    <span className="ml-1 text-[10px] font-medium text-[#CB333B] tabular-nums">
                      ({pulse.upcoming.assistanceFlaggedCount} flagged by Pillar 1)
                    </span>
                  )}
                </dt>
                <dd
                  className={cn(
                    'font-semibold tabular-nums',
                    pulse.upcoming.sponsoredSlotsNeeded > 0
                      ? 'text-[#CB333B]'
                      : 'text-emerald-700'
                  )}
                >
                  {pulse.upcoming.sponsoredSlotsNeeded}{' '}
                  {pulse.upcoming.sponsoredSlotsNeeded === 1 ? 'slot' : 'slots'}
                </dd>
              </div>
            </dl>
            <p className="text-[11px] leading-snug text-[#53565A]/70">
              No couple, priest, or religious is ever turned away for lack of funds.
            </p>
          </div>

          <div className="mt-3 pt-2.5 border-t border-[#F0B323]/20">
            <button
              type="button"
              onClick={openUpcomingDrill}
              className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#7A5800] border border-[#F0B323]/45 hover:bg-[#FFF8E1] transition-colors cursor-pointer"
            >
              <span>Upcoming Budget &amp; Needs</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>

        {/* PART B — JUST-CONCLUDED WEEKEND TAKE & AUDIT STATUS */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl bg-[#FAF9F6] p-4 border border-gray-200/90">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/80">
                <Receipt className="h-3.5 w-3.5 text-[#00A3AD]" />
                Just-Concluded Take
              </span>
              {auditPill}
            </div>

            <div>
              <p className="text-[11px] text-[#53565A]/70 truncate">
                {pulse.concluded.weekend
                  ? `${pulse.concluded.weekend.title || `Batch #${pulse.concluded.weekend.batchNumber}`} · ${pulse.concluded.weekend.venueName}`
                  : 'Most Recent Weekend Report'}
              </p>
              <p className="mt-0.5 font-heading text-lg sm:text-xl font-bold text-[#53565A] tabular-nums">
                {formatPHP(pulse.concluded.totalWeekendTakePhp)}
              </p>
              <p className="text-[11px] text-[#53565A]/70">
                Total Weekend Take (Cash + Checks + Pledges)
              </p>
            </div>

            <dl className="space-y-1.5 border-t border-gray-200/80 pt-2.5 text-xs">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#53565A]/75">Net Excess / (Deficit)</dt>
                <dd
                  className={cn(
                    'font-semibold tabular-nums',
                    pulse.concluded.netFinancialPositionPhp >= 0
                      ? 'text-emerald-700'
                      : 'text-[#CB333B]'
                  )}
                >
                  {pulse.concluded.netFinancialPositionPhp >= 0
                    ? `+${formatPHP(pulse.concluded.netFinancialPositionPhp)}`
                    : `(${formatPHP(Math.abs(pulse.concluded.netFinancialPositionPhp))})`}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-[#53565A]/75">Expected Receivables</dt>
                <dd className="font-semibold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.concluded.expectedReceivablesPhp)}
                  <span className="ml-1 font-normal text-[#53565A]/65">
                    ({pulse.concluded.unclearedPdcCount} PDC ·{' '}
                    {pulse.concluded.unfulfilledPledgeCount} pledge)
                  </span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-3 pt-2.5 border-t border-gray-200/75">
            {pulse.concluded.report ? (
              <button
                type="button"
                onClick={() => openReportDrill(pulse.concluded.report!.id)}
                className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl bg-[#CB333B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B02A31] transition-colors cursor-pointer"
              >
                <span>
                  {pulse.concluded.isAudited
                    ? 'Inspect Audited Report'
                    : 'Audit Concluded Report'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            ) : (
              <Link
                href="/structure/finance/weekends"
                className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl bg-[#CB333B] px-3 py-2 text-xs font-semibold text-white hover:bg-[#B02A31] transition-colors"
              >
                <span>Open Weekend Reports</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Footer Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF9F6] px-3.5 py-2 border border-gray-200/80 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Lock className="h-3.5 w-3.5 shrink-0 text-[#8A6200]" />
          <span className="text-[#53565A]/80 truncate">
            Finance &amp; ZET Confidential ·{' '}
            <strong className="text-[#53565A] tabular-nums">
              {pulse.concluded.pendingAuditReportsCount}
            </strong>{' '}
            {pulse.concluded.pendingAuditReportsCount === 1
              ? 'report pending audit'
              : 'reports pending audit'}
          </span>
        </div>
        <Link
          href="/structure/finance/weekends"
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 font-semibold text-[#CB333B] hover:underline"
        >
          <FileSpreadsheet className="h-3.5 w-3.5" />
          All Weekend Financial Reports
        </Link>
      </div>

      {/* Modal Level 1 Concluded Reports Drill-Down List */}
      {isInModal && (
        <div className="space-y-2.5 border-t border-gray-200 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-heading text-sm font-medium lowercase text-[#53565A]">
              concluded weekend financial reports
            </h4>
            <span className="text-[11px] text-[#53565A]/70">
              Tap any batch to inspect &amp; audit
            </span>
          </div>

          <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
            {sortedReports.map((report) => {
              const wk = weekendById.get(report.weekendId);
              const totals = computeWeekendFinancialTotals(report);
              const statusMeta = FINANCIAL_REPORT_STATUS_META[report.status];
              return (
                <button
                  key={report.id}
                  type="button"
                  onClick={() => openReportDrill(report.id)}
                  className="flex min-h-[56px] w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF9F6] cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#53565A] truncate">
                      {wk ? wk.title || `Batch #${wk.batchNumber}` : report.weekendId}
                    </p>
                    <p className="text-xs text-[#53565A]/70 truncate">
                      {wk ? `${wk.startDate} · ${wk.venueName}` : report.preparedByName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-bold text-[#53565A] tabular-nums">
                        {formatPHP(totals.totalWeekendTake)}
                      </p>
                      <p
                        className={cn(
                          'text-[11px] font-medium tabular-nums',
                          totals.netFinancialPosition >= 0
                            ? 'text-emerald-700'
                            : 'text-[#CB333B]'
                        )}
                      >
                        Net{' '}
                        {totals.netFinancialPosition >= 0
                          ? `+${formatPHP(totals.netFinancialPosition)}`
                          : `(${formatPHP(Math.abs(totals.netFinancialPosition))})`}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                        statusMeta.badgeClass
                      )}
                    >
                      {report.status === 'audited_approved'
                        ? 'Audited ✓'
                        : statusMeta.shortLabel}
                    </span>
                  </div>
                </button>
              );
            })}
            {sortedReports.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-[#53565A]/70">
                No Weekend Financial Reports have been filed yet.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );

  // --- Modal Level 2: Single-Modal Drill-Down Detail View ---
  const detailView = useMemo(() => {
    if (!drillTarget) return null;

    if (drillTarget.kind === 'upcoming') {
      const wk = pulse.upcoming.weekend;
      const upcomingAnonSummaries = wk
        ? weekendAnonymousGiftSummaries.filter((s) => s.weekendId === wk.id)
        : [];
      const upcomingNamed = wk
        ? visibleNamedGifts.filter((g) => g.weekendId === wk.id)
        : [];

      return (
        <div className="space-y-4 min-w-0">
          <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-4 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#8A6200]">
              Upcoming Weekend Financial Readiness
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="rounded-lg bg-white p-3 border border-gray-200/80">
                <p className="text-[11px] text-[#53565A]/70">Estimated Cost</p>
                <p className="mt-0.5 font-heading text-sm font-bold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.upcoming.estimatedTotalCostPhp)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-gray-200/80">
                <p className="text-[11px] text-[#53565A]/70">Total Funded</p>
                <p className="mt-0.5 font-heading text-sm font-bold text-emerald-700 tabular-nums">
                  {formatPHP(pulse.upcoming.totalFundedPhp)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-gray-200/80">
                <p className="text-[11px] text-[#53565A]/70">Remaining Need</p>
                <p className="mt-0.5 font-heading text-sm font-bold text-[#CB333B] tabular-nums">
                  {formatPHP(pulse.upcoming.remainingNeedPhp)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-3 border border-gray-200/80">
                <p className="text-[11px] text-[#53565A]/70">Sponsored Slots Needed</p>
                <p className="mt-0.5 font-heading text-sm font-bold text-[#53565A] tabular-nums">
                  {pulse.upcoming.sponsoredSlotsNeeded} slots
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-2.5 text-xs">
            <h4 className="font-heading text-sm font-medium lowercase text-[#53565A]">
              funding composition
            </h4>
            <dl className="divide-y divide-gray-100">
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#53565A]/80">
                  Reservation Fees Collected ({pulse.upcoming.candidateCount} registered)
                </dt>
                <dd className="font-semibold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.upcoming.reservationFeesCollectedPhp)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#53565A]/80">
                  Confirmed Named Sponsorships ({upcomingNamed.length})
                </dt>
                <dd className="font-semibold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.upcoming.confirmedNamedGiftsPhp)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#53565A]/80">
                  ZET-Confirmed Anonymous Gifts ({upcomingAnonSummaries.length} · unattributed)
                </dt>
                <dd className="font-semibold text-[#007a82] tabular-nums">
                  {formatPHP(pulse.upcoming.confirmedAnonymousGiftsPhp)}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2">
                <dt className="text-[#53565A]/80">
                  Talk 12 Fulfilled Sponsorships Allocated to Batch
                </dt>
                <dd className="font-semibold text-[#53565A] tabular-nums">
                  {formatPHP(pulse.upcoming.talk12FulfilledForWeekendPhp)}
                </dd>
              </div>
              {pulse.upcoming.manualLedgerInflowsPhp > 0 && (
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#53565A]/80">
                    Manual Treasury Ledger Inflows Linked to Batch
                  </dt>
                  <dd className="font-semibold text-emerald-700 tabular-nums">
                    +{formatPHP(pulse.upcoming.manualLedgerInflowsPhp)}
                  </dd>
                </div>
              )}
              {pulse.upcoming.manualLedgerOutflowsPhp > 0 && (
                <div className="flex items-center justify-between py-2">
                  <dt className="text-[#53565A]/80">
                    Additional Manual Expenses Linked to Batch
                  </dt>
                  <dd className="font-semibold text-[#CB333B] tabular-nums">
                    +{formatPHP(pulse.upcoming.manualLedgerOutflowsPhp)}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-4 py-3 text-xs text-[#005f66]">
            <span className="inline-flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 shrink-0 text-[#00A3AD]" />
              Anonymous gifts are confirmed privately by ZET — Finance sees only unattributed totals so books stay balanced without exposing donor identity.
            </span>
          </div>
        </div>
      );
    }

    if (drillTarget.kind === 'report' && selectedReport && selectedReportTotals) {
      const signOffs = [
        { label: 'Admin Couple', name: selectedReport.adminSignerName, at: selectedReport.signedByAdminAt },
        { label: 'Team Priest', name: selectedReport.priestSignerName, at: selectedReport.signedByPriestAt },
        { label: '3rd Setter', name: selectedReport.setter3SignerName, at: selectedReport.signedBySetter3At },
        { label: '2nd Setter', name: selectedReport.setter2SignerName, at: selectedReport.signedBySetter2At },
        { label: '1st Setter', name: selectedReport.setter1SignerName, at: selectedReport.signedBySetter1At },
      ];

      return (
        <div className="space-y-4 min-w-0">
          {/* Reconciliation Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
              <p className="text-[11px] text-[#53565A]/70">Funds Available (a)</p>
              <p className="mt-0.5 font-heading text-sm font-bold text-[#53565A] tabular-nums">
                {formatPHP(selectedReportTotals.fundsAvailable)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
              <p className="text-[11px] text-[#53565A]/70">Total Expenses (b)</p>
              <p className="mt-0.5 font-heading text-sm font-bold text-[#53565A] tabular-nums">
                {formatPHP(selectedReportTotals.totalExpenses)}
              </p>
            </div>
            <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
              <p className="text-[11px] text-[#53565A]/70">Receivables (c)</p>
              <p className="mt-0.5 font-heading text-sm font-bold text-[#007a82] tabular-nums">
                {formatPHP(selectedReportTotals.receivables)}
              </p>
            </div>
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-3">
              <p className="text-[11px] text-[#8A6200]">Net Position (a-b+c)</p>
              <p
                className={cn(
                  'mt-0.5 font-heading text-sm font-bold tabular-nums',
                  selectedReportTotals.netFinancialPosition >= 0
                    ? 'text-emerald-700'
                    : 'text-[#CB333B]'
                )}
              >
                {selectedReportTotals.netFinancialPosition >= 0
                  ? `+${formatPHP(selectedReportTotals.netFinancialPosition)}`
                  : `(${formatPHP(Math.abs(selectedReportTotals.netFinancialPosition))})`}
              </p>
            </div>
          </div>

          {/* Part I & Part II Itemized Breakdown */}
          <div className="grid gap-3.5 md:grid-cols-2 text-xs">
            <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2">
              <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#53565A]">
                Part I · Weekend Take Inflows
              </h4>
              <dl className="divide-y divide-gray-100">
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">Cash Denominations Tally</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReportTotals.totalCashCollections)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">Current Checks</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReportTotals.totalCurrentChecks)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">Post-Dated Checks (PDCs)</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReportTotals.totalPostDatedChecks)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">Committed Pledges</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReportTotals.totalPledges)}
                  </dd>
                </div>
                <div className="flex justify-between pt-2 font-bold text-[#53565A]">
                  <dt>Total Weekend Take</dt>
                  <dd className="tabular-nums">
                    {formatPHP(selectedReportTotals.totalWeekendTake)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2">
              <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#53565A]">
                Part II · Itemized Expenses (A–G)
              </h4>
              <dl className="divide-y divide-gray-100">
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">A. Board &amp; Lodging (Team, Couples, Priest)</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReportTotals.totalBoardAndLodging)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">B. Supplies &amp; Materials</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReport.expenseSupplies)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">C. Food, Drinks &amp; Toiletries</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReport.expenseFoodToiletries)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">D. Priest&apos;s Stipend</dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(selectedReport.expensePriestStipend)}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#53565A]/75">
                    E–G. Hall, Aircon ({selectedReport.airconRoomsCount} rms) &amp; Others
                  </dt>
                  <dd className="font-semibold tabular-nums">
                    {formatPHP(
                      selectedReport.expenseConferenceHall +
                        selectedReport.expenseAirconFee +
                        selectedReport.expenseOtherAmount
                    )}
                  </dd>
                </div>
                <div className="flex justify-between pt-2 font-bold text-[#53565A]">
                  <dt>Cash Position (a − b)</dt>
                  <dd className="tabular-nums">
                    {formatPHP(selectedReportTotals.cashPosition)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {/* Receivables Clearing (PDCs & Pledges) */}
          {(selectedReport.checks.length > 0 || selectedReport.pledges.length > 0) && (
            <div className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-2.5 text-xs">
              <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#53565A]">
                Checks &amp; Pledges Clearing Tracker
              </h4>
              <div className="space-y-1.5">
                {selectedReport.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] px-3 py-2"
                  >
                    <p className="font-medium text-[#53565A] min-w-0">
                      {chk.bankName} #{chk.checkNumber} · {chk.isPostDated ? 'PDC' : 'Current'} ({chk.checkDate})
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatPHP(chk.amount)}</span>
                      {canEditFinance && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleFinancialCheckCleared(selectedReport.id, chk.id);
                            onNotify?.(`Updated check #${chk.checkNumber} clearing status.`);
                          }}
                          className={cn(
                            'min-h-[38px] rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer',
                            chk.cleared
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-amber-300 bg-white text-amber-800 hover:bg-amber-50'
                          )}
                        >
                          {chk.cleared ? 'Cleared ✓' : 'Mark Cleared'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {selectedReport.pledges.map((plg) => (
                  <div
                    key={plg.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] px-3 py-2"
                  >
                    <p className="font-medium text-[#53565A] min-w-0">
                      Pledge · {plg.donorLabel} (Due {plg.targetFulfillmentDate})
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatPHP(plg.amount)}</span>
                      {canEditFinance && (
                        <button
                          type="button"
                          onClick={() => {
                            toggleFinancialPledgeFulfilled(selectedReport.id, plg.id);
                            onNotify?.(`Updated pledge status for ${plg.donorLabel}.`);
                          }}
                          className={cn(
                            'min-h-[38px] rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer',
                            plg.isFulfilled
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-amber-300 bg-white text-amber-800 hover:bg-amber-50'
                          )}
                        >
                          {plg.isFulfilled ? 'Fulfilled ✓' : 'Mark Fulfilled'}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Team Sign-Offs */}
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 text-xs">
            <p className="font-semibold text-[#53565A] mb-2">
              Team Certification Sign-Offs ({signOffs.filter((s) => Boolean(s.at)).length}/5)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {signOffs.map((s) => (
                <div
                  key={s.label}
                  className={cn(
                    'rounded-lg border px-2.5 py-1.5',
                    s.at
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : 'border-gray-200 bg-white text-[#53565A]/70'
                  )}
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wide">{s.label}</p>
                  <p className="truncate font-medium">{s.name || 'Pending'}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Inline Finance Audit Approval & Treasury Posting Panel */}
          {canEditFinance && (
            <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF7] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#8A6200]" />
                  <h4 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                    finance audit &amp; diocesan treasury posting
                  </h4>
                </div>
                {selectedReport.status === 'audited_approved' && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Posted to Treasury Ledger
                  </span>
                )}
              </div>

              <div>
                <label
                  htmlFor="pulse-audit-notes"
                  className="block text-xs font-medium text-[#53565A] mb-1"
                >
                  Audit Verification Notes (required if returning for revision)
                </label>
                <Textarea
                  id="pulse-audit-notes"
                  rows={2}
                  value={auditNotes}
                  onChange={(e) => setAuditNotes(e.target.value)}
                  placeholder="Confirm cash count, deposit slip reference, or note any discrepancy for the Admin Couple..."
                />
              </div>

              {auditFeedback && (
                <p
                  className={cn(
                    'rounded-lg px-3 py-2 text-xs font-medium',
                    auditFeedback.tone === 'ok'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-red-50 text-[#CB333B] border border-red-200'
                  )}
                >
                  {auditFeedback.text}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => handleAuditDecision('approve')}
                  className="min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Mark Audited ✓ &amp; Post to Ledger
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleAuditDecision('return')}
                  className="min-h-[44px]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Return for Revision
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="teal"
                  onClick={() => {
                    setModalOpen(false);
                    setDrillTarget(null);
                    onOpenFullReportModal(selectedReport.weekendId);
                  }}
                  className="min-h-[44px] ml-auto"
                >
                  Open Full Form Editor
                </Button>
              </div>
            </div>
          )}
        </div>
      );
    }

    return null;
  }, [
    drillTarget,
    pulse.upcoming,
    weekendAnonymousGiftSummaries,
    visibleNamedGifts,
    selectedReport,
    selectedReportTotals,
    canEditFinance,
    auditNotes,
    auditFeedback,
    toggleFinancialCheckCleared,
    toggleFinancialPledgeFulfilled,
    handleAuditDecision,
    onNotify,
    onOpenFullReportModal,
  ]);

  const detailTitle =
    drillTarget?.kind === 'upcoming'
      ? `upcoming needs · ${
          pulse.upcoming.weekend?.title ||
          (pulse.upcoming.weekend
            ? `batch #${pulse.upcoming.weekend.batchNumber}`
            : 'next weekend')
        }`
      : drillTarget?.kind === 'report' && selectedReport
        ? `financial report · ${
            selectedReportWeekend?.title ||
            (selectedReportWeekend
              ? `batch #${selectedReportWeekend.batchNumber}`
              : selectedReport.weekendId)
          }`
        : undefined;

  const detailSubtitle =
    drillTarget?.kind === 'upcoming'
      ? `${pulse.upcoming.weekend?.startDate ?? ''} · ${pulse.upcoming.weekend?.venueName ?? ''}`
      : drillTarget?.kind === 'report' && selectedReport
        ? `${selectedReportWeekend?.startDate ?? ''} · ${selectedReportWeekend?.venueName ?? ''} · Prepared by ${selectedReport.preparedByName}`
        : undefined;

  return (
    <AdaptiveWidgetCard
      title="preparing & auditing weekend finances"
      category="Pillar 4 · Weekend Financial Pulse"
      subtitle={
        pulse.upcoming.remainingNeedPhp > 0
          ? `Upcoming need ${formatPHP(pulse.upcoming.remainingNeedPhp)} · Concluded Take ${formatPHP(pulse.concluded.totalWeekendTakePhp)}`
          : `Upcoming covered · Concluded Take ${formatPHP(pulse.concluded.totalWeekendTakePhp)}`
      }
      icon={<Coins className="h-5 w-5" />}
      iconContainerClass="bg-[#F0B323]/15 text-[#8A6200]"
      accent="gold"
      metrics={[
        {
          value:
            pulse.upcoming.remainingNeedPhp > 0
              ? formatPHP(pulse.upcoming.remainingNeedPhp)
              : 'Covered',
          label: `Upcoming (${pulse.upcoming.sponsoredSlotsNeeded} slots)`,
          tone: pulse.upcoming.remainingNeedPhp > 0 ? 'red' : 'emerald',
        },
        {
          value: formatPHP(pulse.concluded.totalWeekendTakePhp),
          label: `Take · ${pulse.concluded.auditStatusLabel}`,
          tone: pulse.concluded.isAudited ? 'emerald' : 'gold',
        },
      ]}
      open={modalOpen}
      onOpenChange={(next) => {
        setModalOpen(next);
        if (!next) {
          setDrillTarget(null);
          setAuditFeedback(null);
        }
      }}
      detailView={detailView}
      detailTitle={detailTitle}
      detailSubtitle={detailSubtitle}
      backLabel="Back to List"
      onBackToList={() => {
        setDrillTarget(null);
        setAuditFeedback(null);
      }}
      modalMaxWidthClass="sm:max-w-3xl"
    >
      {({ isInModal }) => renderTwoPartBody(isInModal)}
    </AdaptiveWidgetCard>
  );
}
