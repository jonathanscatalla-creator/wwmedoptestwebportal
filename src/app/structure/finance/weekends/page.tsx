'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  FileSpreadsheet,
  FileText,
  Filter,
  Landmark,
  Lock,
  PlusCircle,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWeekendName } from '@/lib/utils';
import { auth } from '@/lib/firebase';
import {
  FINANCIAL_REPORT_STATUS_META,
  computeWeekendFinancialTotals,
  escapeCsvCell,
  formatPeso,
  formatPesoWhole,
} from '@/lib/weekend-financial-report';
import { WeekendFinancialReportModal } from '@/components/weekend/WeekendFinancialReportModal';
import {
  ReceiptCountPill,
  SingleModalReceiptViewerPane,
} from '@/components/structure/FinanceReceiptVaultUI';
import { UniversalCardModal } from '@/components/ui/UniversalCardModal';
import type {
  FinanceReceiptAttachment,
  FinancialReportStatus,
  WeekendBatch,
  WeekendFinancialReport,
} from '@/types/communio';

const MODE_LABELS: Record<string, string> = {
  live_in_3day: '3-Day Live-In',
  live_in_2day: '2-Day Live-In',
  live_in_weekday: 'Weekday Live-In',
  live_out: 'Live-Out / Non-Res',
  format_3re: '3RE Multi-Session',
  virtual_online: 'Virtual Online',
};

export default function StructureFinanceWeekendsPage() {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const toggleFinancialCheckCleared = useCommunioStore((s) => s.toggleFinancialCheckCleared);
  const toggleFinancialPledgeFulfilled = useCommunioStore(
    (s) => s.toggleFinancialPledgeFulfilled
  );
  const attachReportCheckReceipt = useCommunioStore((s) => s.attachReportCheckReceipt);
  const removeReportCheckReceipt = useCommunioStore((s) => s.removeReportCheckReceipt);
  const attachReportPledgeReceipt = useCommunioStore((s) => s.attachReportPledgeReceipt);
  const removeReportPledgeReceipt = useCommunioStore((s) => s.removeReportPledgeReceipt);

  const actorName = useMemo(() => {
    const profile = communityProfiles.find((p) => p.id === claimedProfileId);
    return profile?.displayName || 'Pillar 4 Finance Couple';
  }, [communityProfiles, claimedProfileId]);

  const [selectedYear, setSelectedYear] = useState<string>('ALL');
  const [selectedVenue, setSelectedVenue] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showSettledReceivables, setShowSettledReceivables] = useState<boolean>(false);
  const [activeWeekend, setActiveWeekend] = useState<WeekendBatch | null>(null);
  const [selectedNewWeekendId, setSelectedNewWeekendId] = useState<string>('');
  const [receiptModalTarget, setReceiptModalTarget] = useState<
    | { kind: 'check'; reportId: string; itemId: string; title: string; subtitle: string }
    | { kind: 'pledge'; reportId: string; itemId: string; title: string; subtitle: string }
    | null
  >(null);
  const [auditVerifyStatus, setAuditVerifyStatus] = useState<{
    state: 'idle' | 'checking' | 'valid' | 'error';
    message: string;
  }>({ state: 'idle', message: '' });

  const handleVerifyAuditChain = async () => {
    setAuditVerifyStatus({ state: 'checking', message: 'Verifying SHA-256 audit chain…' });
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const currentUser = auth.currentUser;
      if (currentUser) {
        const idToken = await currentUser.getIdToken();
        if (idToken) headers['x-firebase-id-token'] = idToken;
      }
      const res = await fetch('/api/audit/verify', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({ logs: auditLogs, preferSheet: false }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        valid?: boolean;
        totalChecked?: number;
        tamperedSequence?: number | null;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setAuditVerifyStatus({
          state: 'error',
          message: data.error || 'Unable to verify audit chain.',
        });
        return;
      }
      setAuditVerifyStatus({
        state: data.valid ? 'valid' : 'error',
        message: data.valid
          ? `SHA-256 Audit Chain Verified ✓ (${data.totalChecked ?? auditLogs.length} immutable records intact)`
          : `Hash mismatch detected at sequence #${data.tamperedSequence ?? '?'}.`,
      });
    } catch {
      setAuditVerifyStatus({
        state: 'error',
        message: 'Network error while verifying audit chain.',
      });
    }
  };

  const canAccessCollation =
    activeRole === 'pillar_structure' ||
    activeRole === 'pillar_structure_finance' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';

  const weekendMap = useMemo(() => {
    const map = new Map<string, WeekendBatch>();
    for (const w of weekends) {
      map.set(w.id, w);
    }
    return map;
  }, [weekends]);

  const collatedRows = useMemo(() => {
    return weekendFinancialReports
      .map((report) => {
        const weekend = weekendMap.get(report.weekendId) ?? null;
        const totals = computeWeekendFinancialTotals(report);
        const dateStr = weekend?.startDate || report.createdAt.slice(0, 10);
        const year = dateStr.slice(0, 4);
        return {
          report,
          weekend,
          totals,
          year,
          batchCode: weekend
            ? formatWeekendName(weekend.startDate)
            : report.weekendId,
          dateRange: weekend ? `${weekend.startDate} – ${weekend.endDate}` : dateStr,
          venue: weekend?.venueName ?? 'Diocese of Parañaque',
          mode: weekend?.mode ? MODE_LABELS[weekend.mode] ?? weekend.mode : 'Residential',
        };
      })
      .sort((a, b) => (b.weekend?.startDate ?? b.report.createdAt).localeCompare(a.weekend?.startDate ?? a.report.createdAt));
  }, [weekendFinancialReports, weekendMap]);

  const availableYears = useMemo(() => {
    const yrs = new Set<string>();
    for (const row of collatedRows) {
      if (/^\d{4}$/.test(row.year)) yrs.add(row.year);
    }
    return Array.from(yrs).sort((a, b) => b.localeCompare(a));
  }, [collatedRows]);

  const availableVenues = useMemo(() => {
    const venues = new Set<string>();
    for (const row of collatedRows) {
      if (row.venue) venues.add(row.venue);
    }
    return Array.from(venues).sort();
  }, [collatedRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return collatedRows.filter((row) => {
      if (selectedYear !== 'ALL' && row.year !== selectedYear) return false;
      if (selectedVenue !== 'ALL' && row.venue !== selectedVenue) return false;
      if (selectedStatus !== 'ALL' && row.report.status !== selectedStatus) return false;
      if (q) {
        const hay = `${row.batchCode} ${row.venue} ${row.report.preparedByName} ${row.mode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [collatedRows, selectedYear, selectedVenue, selectedStatus, searchQuery]);

  const summaryMetrics = useMemo(() => {
    let cumulativeFundsAvailable = 0;
    let cumulativeExpenses = 0;
    let cumulativeCashPosition = 0;
    let cumulativeReceivables = 0;
    let outstandingReceivables = 0;
    let cumulativeTake = 0;
    let netCumulativePosition = 0;
    let pendingAuditCount = 0;
    let auditedCount = 0;

    for (const row of filteredRows) {
      cumulativeFundsAvailable += row.totals.fundsAvailable;
      cumulativeExpenses += row.totals.totalExpenses;
      cumulativeCashPosition += row.totals.cashPosition;
      cumulativeReceivables += row.totals.receivables;
      outstandingReceivables += row.totals.outstandingReceivables;
      cumulativeTake += row.totals.totalWeekendTake;
      netCumulativePosition += row.totals.netFinancialPosition;
      if (row.report.status === 'submitted') pendingAuditCount += 1;
      if (row.report.status === 'audited_approved') auditedCount += 1;
    }

    return {
      totalWeekends: filteredRows.length,
      cumulativeFundsAvailable,
      cumulativeExpenses,
      cumulativeCashPosition,
      cumulativeReceivables,
      outstandingReceivables,
      cumulativeTake,
      netCumulativePosition,
      pendingAuditCount,
      auditedCount,
    };
  }, [filteredRows]);

  const pdcLedger = useMemo(() => {
    const items: Array<{
      reportId: string;
      batchCode: string;
      checkId: string;
      checkDate: string;
      bankName: string;
      checkNumber: string;
      amount: number;
      cleared: boolean;
      attachments: FinanceReceiptAttachment[];
    }> = [];
    for (const row of filteredRows) {
      for (const chk of row.report.checks) {
        if (!chk.isPostDated) continue;
        if (!showSettledReceivables && chk.cleared) continue;
        items.push({
          reportId: row.report.id,
          batchCode: row.batchCode,
          checkId: chk.id,
          checkDate: chk.checkDate,
          bankName: chk.bankName,
          checkNumber: chk.checkNumber,
          amount: chk.amount,
          cleared: chk.cleared,
          attachments: chk.attachments ?? [],
        });
      }
    }
    return items.sort((a, b) => a.checkDate.localeCompare(b.checkDate));
  }, [filteredRows, showSettledReceivables]);

  const pledgeLedger = useMemo(() => {
    const items: Array<{
      reportId: string;
      batchCode: string;
      pledgeId: string;
      donorLabel: string;
      targetFulfillmentDate: string;
      amount: number;
      isFulfilled: boolean;
      attachments: FinanceReceiptAttachment[];
    }> = [];
    for (const row of filteredRows) {
      for (const plg of row.report.pledges) {
        if (!showSettledReceivables && plg.isFulfilled) continue;
        items.push({
          reportId: row.report.id,
          batchCode: row.batchCode,
          pledgeId: plg.id,
          donorLabel: plg.donorLabel,
          targetFulfillmentDate: plg.targetFulfillmentDate,
          amount: plg.amount,
          isFulfilled: plg.isFulfilled,
          attachments: plg.attachments ?? [],
        });
      }
    }
    return items.sort((a, b) => a.targetFulfillmentDate.localeCompare(b.targetFulfillmentDate));
  }, [filteredRows, showSettledReceivables]);

  const activeReceiptAttachments = useMemo(() => {
    if (!receiptModalTarget) return [];
    const report = weekendFinancialReports.find((r) => r.id === receiptModalTarget.reportId);
    if (!report) return [];
    if (receiptModalTarget.kind === 'check') {
      return report.checks.find((c) => c.id === receiptModalTarget.itemId)?.attachments ?? [];
    }
    return report.pledges.find((p) => p.id === receiptModalTarget.itemId)?.attachments ?? [];
  }, [receiptModalTarget, weekendFinancialReports]);

  const weekendsWithoutReport = useMemo(() => {
    const reportedIds = new Set(weekendFinancialReports.map((r) => r.weekendId));
    return weekends.filter((w) => !reportedIds.has(w.id));
  }, [weekends, weekendFinancialReports]);

  const handleExportCsv = () => {
    const headers = [
      'Batch Code',
      'Date Range',
      'Venue',
      'Mode',
      'Status',
      'Cash Total (PHP)',
      'Current Checks (PHP)',
      'Post-Dated Checks (PHP)',
      'Committed Pledges (PHP)',
      'Total Weekend Take (PHP)',
      'Funds Available (a)',
      'Board & Lodging',
      'Supplies & Materials',
      'Food & Toiletries',
      'Priest Stipend',
      'Conference Hall',
      'Aircon Utility',
      'Other Expenses',
      'Total Expenses (b)',
      'Cash Position (a-b)',
      'Receivables (c)',
      'Outstanding Receivables',
      'Net Financial Position (a-b+c)',
      'Prepared By',
      'Finance Auditor',
    ];

    const dataRows = filteredRows.map((row) => {
      const r: WeekendFinancialReport = row.report;
      const t = row.totals;
      return [
        row.batchCode,
        row.dateRange,
        row.venue,
        row.mode,
        FINANCIAL_REPORT_STATUS_META[r.status].label,
        t.totalCashCollections,
        t.totalCurrentChecks,
        t.totalPostDatedChecks,
        t.totalPledges,
        t.totalWeekendTake,
        t.fundsAvailable,
        t.totalBoardAndLodging,
        r.expenseSupplies,
        r.expenseFoodToiletries,
        r.expensePriestStipend,
        r.expenseConferenceHall,
        r.expenseAirconFee,
        r.expenseOtherAmount,
        t.totalExpenses,
        t.cashPosition,
        t.receivables,
        t.outstandingReceivables,
        t.netFinancialPosition,
        r.preparedByName,
        r.financeAuditedByName ?? 'Pending Audit',
      ];
    });

    const totalsRow = [
      'DIOCESAN STEWARDSHIP TOTALS',
      `${filteredRows.length} Weekend Batch(es)`,
      selectedVenue === 'ALL' ? 'All Venues' : selectedVenue,
      selectedYear === 'ALL' ? 'All Years' : selectedYear,
      '',
      filteredRows.reduce((s, r) => s + r.totals.totalCashCollections, 0),
      filteredRows.reduce((s, r) => s + r.totals.totalCurrentChecks, 0),
      filteredRows.reduce((s, r) => s + r.totals.totalPostDatedChecks, 0),
      filteredRows.reduce((s, r) => s + r.totals.totalPledges, 0),
      summaryMetrics.cumulativeTake,
      summaryMetrics.cumulativeFundsAvailable,
      filteredRows.reduce((s, r) => s + r.totals.totalBoardAndLodging, 0),
      filteredRows.reduce((s, r) => s + r.report.expenseSupplies, 0),
      filteredRows.reduce((s, r) => s + r.report.expenseFoodToiletries, 0),
      filteredRows.reduce((s, r) => s + r.report.expensePriestStipend, 0),
      filteredRows.reduce((s, r) => s + r.report.expenseConferenceHall, 0),
      filteredRows.reduce((s, r) => s + r.report.expenseAirconFee, 0),
      filteredRows.reduce((s, r) => s + r.report.expenseOtherAmount, 0),
      summaryMetrics.cumulativeExpenses,
      summaryMetrics.cumulativeCashPosition,
      summaryMetrics.cumulativeReceivables,
      summaryMetrics.outstandingReceivables,
      summaryMetrics.netCumulativePosition,
      '',
      '',
    ];

    const csvContent =
      '\uFEFF' +
      [headers, ...dataRows, totalsRow]
        .map((line) => line.map((cell) => escapeCsvCell(cell)).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `WWME-DOP-Weekend-Financial-Stewardship-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!canAccessCollation) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-[#CB333B] to-[#53565A] px-6 py-5 text-white">
            <div className="flex items-center gap-2 text-[#F0B323] text-xs font-extrabold uppercase tracking-wider">
              <Lock className="h-4 w-4" />
              Confidential Stewardship Care
            </div>
            <h1 className="mt-1 text-xl font-extrabold">
              Diocesan Finance Stewardship — Finance &amp; ZET Space
            </h1>
          </div>
          <div className="p-6 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-950 space-y-1.5">
                <p className="font-bold">
                  Entrusted to Pillar 4: Finance Couple &amp; Zone Ecclesial Team (ZET)
                </p>
                <p className="text-xs leading-relaxed text-amber-900">
                  In keeping with our WWME Philippines guidelines, our Diocesan Weekend Financial
                  Stewardship ledger and Love Offering summaries are held in confidence by the
                  Finance Couple and ZET.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/structure"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#53565A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Structure Pillar
              </Link>
              {(activeRole === 'pillar_weekend' || activeRole === 'presenting_team') && (
                <Link
                  href="/weekend-admin-report"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#CB333B] px-4 py-2 text-xs font-bold text-white hover:bg-[#b02b32] transition"
                >
                  Open Weekend Admin Report
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Formal Print Header (Visible when generating PDF Statement via window.print) */}
      <div className="hidden print:block border-b-2 border-[#CB333B] pb-4 mb-4">
        <p className="text-xs font-bold uppercase tracking-widest text-[#CB333B]">
          Worldwide Marriage Encounter Philippines · Diocese of Parañaque
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
          Diocesan Weekend Financial Stewardship Statement
        </h1>
        <p className="text-xs text-slate-600 mt-0.5">
          Prepared by Pillar 4 (Structure — Finance Couple) for Zone Board &amp; National
          Ecclesial Team (NET) Biannual Reporting · Generated{' '}
          {new Date().toLocaleDateString('en-PH', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
          })}
        </p>
      </div>

      {/* Screen Header */}
      <div className="rounded-2xl bg-gradient-to-r from-[#53565A] via-[#3f4246] to-[#CB333B] p-6 text-white shadow-md print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/structure"
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold text-white hover:bg-white/25 transition"
              >
                <ArrowLeft className="h-3 w-3" />
                Pillar 4: Structure
              </Link>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323] px-2.5 py-0.5 text-[11px] font-extrabold text-slate-900">
                <Landmark className="h-3 w-3" />
                Finance Couple Stewardship
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Diocesan Weekend Financial Stewardship
            </h1>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Review submitted Weekend Love Offering &amp; Financial Reports, care for retreat
              house settlements, follow up on post-dated checks &amp; pledges, and prepare Zone
              Board &amp; NET biannual summaries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleVerifyAuditChain()}
              disabled={auditVerifyStatus.state === 'checking'}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white/15 border border-white/25 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-white/25 transition cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4 text-[#F0B323]" />
              {auditVerifyStatus.state === 'checking' ? 'Verifying…' : 'Verify Audit Chain'}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-slate-100 transition cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F0B323] px-4 py-2 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-amber-400 transition cursor-pointer"
            >
              <FileText className="h-4 w-4 text-slate-900" />
              Print for Board / NET
            </button>
          </div>
        </div>
      </div>

      {auditVerifyStatus.state !== 'idle' && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold print:hidden ${
            auditVerifyStatus.state === 'valid'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : auditVerifyStatus.state === 'error'
                ? 'border-red-200 bg-red-50 text-[#CB333B]'
                : 'border-slate-200 bg-slate-50 text-slate-700'
          }`}
        >
          <span>{auditVerifyStatus.message}</span>
          <Link href="/audit-log" className="underline">
            View Immutable Audit Log
          </Link>
        </div>
      )}

      {/* 5 Executive Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Weekends Collated
            </span>
            <Calendar className="h-4 w-4 text-[#CB333B]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {summaryMetrics.totalWeekends}
          </p>
          <p className="mt-1 text-[11px] text-slate-600">
            <span className="font-bold text-emerald-700">
              {summaryMetrics.auditedCount} audited
            </span>{' '}
            ·{' '}
            <span className="font-bold text-amber-700">
              {summaryMetrics.pendingAuditCount} pending audit
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Funds Available (a)
            </span>
            <Coins className="h-4 w-4 text-[#00A3AD]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-[#007a82]">
            {formatPesoWhole(summaryMetrics.cumulativeFundsAvailable)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Total Take: {formatPesoWhole(summaryMetrics.cumulativeTake)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Expenses Settled (b)
            </span>
            <Building2 className="h-4 w-4 text-[#53565A]" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatPesoWhole(summaryMetrics.cumulativeExpenses)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Cash Pos.:{' '}
            <span
              className={`font-bold ${
                summaryMetrics.cumulativeCashPosition >= 0
                  ? 'text-emerald-700'
                  : 'text-[#CB333B]'
              }`}
            >
              {formatPesoWhole(summaryMetrics.cumulativeCashPosition, true)}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              Outstanding Receivables
            </span>
            <Clock className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-amber-900">
            {formatPesoWhole(summaryMetrics.outstandingReceivables)}
          </p>
          <p className="mt-1 text-[11px] text-amber-800">
            Total PDCs &amp; Pledges: {formatPesoWhole(summaryMetrics.cumulativeReceivables)}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-sm ${
            summaryMetrics.netCumulativePosition >= 0
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-red-200 bg-red-50/70'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
              Net Position (a−b+c)
            </span>
            {summaryMetrics.netCumulativePosition >= 0 ? (
              <TrendingUp className="h-4 w-4 text-emerald-700" />
            ) : (
              <TrendingDown className="h-4 w-4 text-[#CB333B]" />
            )}
          </div>
          <p
            className={`mt-2 text-2xl font-extrabold ${
              summaryMetrics.netCumulativePosition >= 0
                ? 'text-emerald-700'
                : 'text-[#CB333B]'
            }`}
          >
            {formatPesoWhole(summaryMetrics.netCumulativePosition, true)}
          </p>
          <p className="mt-1 text-[11px] font-semibold text-slate-600">
            {summaryMetrics.netCumulativePosition >= 0
              ? 'Cumulative Diocesan Excess'
              : 'Cumulative Diocesan Deficit'}
          </p>
        </div>
      </div>

      {/* Filters & Open New Batch Report Toolbar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search batch, venue, admin..."
              className="w-52 rounded-lg border border-slate-300 pl-8 pr-3 py-1.5 text-xs focus:border-[#00A3AD] focus:outline-none"
            />
          </div>

          <div className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Filter className="h-3.5 w-3.5" />
          </div>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="Filter by Year"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Years</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <select
            value={selectedVenue}
            onChange={(e) => setSelectedVenue(e.target.value)}
            aria-label="Filter by Venue"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 max-w-[200px]"
          >
            <option value="ALL">All Retreat Venues</option>
            {availableVenues.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter by Audit Status"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
          >
            <option value="ALL">All Statuses</option>
            {(Object.keys(FINANCIAL_REPORT_STATUS_META) as FinancialReportStatus[]).map(
              (statusKey) => (
                <option key={statusKey} value={statusKey}>
                  {FINANCIAL_REPORT_STATUS_META[statusKey].label}
                </option>
              )
            )}
          </select>
        </div>

        {/* Open / Start Report for an Unreported Weekend */}
        {weekendsWithoutReport.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={selectedNewWeekendId}
              onChange={(e) => setSelectedNewWeekendId(e.target.value)}
              aria-label="Select Weekend to start financial report"
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 max-w-[210px]"
            >
              <option value="">Start report for Weekend...</option>
              {weekendsWithoutReport.map((w) => (
                <option key={w.id} value={w.id}>
                  {formatWeekendName(w.startDate)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!selectedNewWeekendId}
              onClick={() => {
                const found = weekends.find((w) => w.id === selectedNewWeekendId);
                if (found) setActiveWeekend(found);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-[#CB333B] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#b02b32] disabled:opacity-40 transition shrink-0"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Open Form
            </button>
          </div>
        )}
      </div>

      {/* Collated Weekends Comparison Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Weekend Stewardship Summary Across Weekends
            </h2>
            <p className="text-[11px] text-slate-500">
              Select any Weekend to review its full Love Offering &amp; Financial Summary Report.
            </p>
          </div>
          <span className="text-[11px] font-bold text-slate-600">
            Showing {filteredRows.length} Weekend{filteredRows.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Weekend</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Venue &amp; Mode</th>
                <th className="px-4 py-3 text-right">Total Take</th>
                <th className="px-4 py-3 text-right">Expenses (b)</th>
                <th className="px-4 py-3 text-right">Cash Pos. (a−b)</th>
                <th className="px-4 py-3 text-right">Receivables (c)</th>
                <th className="px-4 py-3 text-right">Net Position</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right print:hidden">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-slate-500">
                    No Weekend financial reports match your current filters.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const statusMeta = FINANCIAL_REPORT_STATUS_META[row.report.status];
                  const isCashExcess = row.totals.cashPosition >= 0;
                  const isNetPositive = row.totals.netFinancialPosition >= 0;
                  return (
                    <tr
                      key={row.report.id}
                      onClick={() => {
                        if (row.weekend) setActiveWeekend(row.weekend);
                      }}
                      className="cursor-pointer hover:bg-slate-50 transition"
                    >
                      <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                        {row.batchCode}
                        <span className="block text-[10px] font-medium text-slate-500">
                          {row.report.preparedByName}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {row.dateRange}
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-semibold text-slate-800 block">{row.venue}</span>
                        <span className="text-[10px] text-slate-500">{row.mode}</span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 whitespace-nowrap">
                        {formatPeso(row.totals.totalWeekendTake)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700 whitespace-nowrap">
                        {formatPeso(row.totals.totalExpenses)}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                          isCashExcess ? 'text-emerald-700' : 'text-[#CB333B]'
                        }`}
                      >
                        {formatPeso(row.totals.cashPosition, true)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <span className="font-bold text-amber-800 block">
                          {formatPeso(row.totals.receivables)}
                        </span>
                        {row.totals.outstandingReceivables > 0 && (
                          <span className="text-[10px] font-semibold text-amber-700">
                            {formatPesoWhole(row.totals.outstandingReceivables)} open
                          </span>
                        )}
                      </td>
                      <td
                        className={`px-4 py-3 text-right font-extrabold whitespace-nowrap ${
                          isNetPositive ? 'text-emerald-700' : 'text-[#CB333B]'
                        }`}
                      >
                        {formatPeso(row.totals.netFinancialPosition, true)}
                      </td>
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.shortLabel}
                        </span>
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap print:hidden"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={!row.weekend}
                          onClick={() => row.weekend && setActiveWeekend(row.weekend)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#00A3AD] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#008b94] disabled:opacity-40 transition"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Review
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {filteredRows.length > 0 && (
              <tfoot className="border-t-2 border-slate-300 bg-slate-100/90 text-xs font-extrabold text-slate-900">
                <tr>
                  <td colSpan={3} className="px-4 py-3 uppercase tracking-wider text-[11px]">
                    Diocesan Stewardship Total ({filteredRows.length} Batches)
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatPeso(summaryMetrics.cumulativeTake)}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {formatPeso(summaryMetrics.cumulativeExpenses)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right whitespace-nowrap ${
                      summaryMetrics.cumulativeCashPosition >= 0
                        ? 'text-emerald-700'
                        : 'text-[#CB333B]'
                    }`}
                  >
                    {formatPeso(summaryMetrics.cumulativeCashPosition, true)}
                  </td>
                  <td className="px-4 py-3 text-right text-amber-800 whitespace-nowrap">
                    {formatPeso(summaryMetrics.cumulativeReceivables)}
                  </td>
                  <td
                    className={`px-4 py-3 text-right whitespace-nowrap ${
                      summaryMetrics.netCumulativePosition >= 0
                        ? 'text-emerald-700'
                        : 'text-[#CB333B]'
                    }`}
                  >
                    {formatPeso(summaryMetrics.netCumulativePosition, true)}
                  </td>
                  <td colSpan={2} className="px-4 py-3" />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>

      {/* Receivables Clearing Tracker: Post-Dated Checks & Committed Pledges */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900">
              Receivables Collection &amp; Clearing Tracker (PDCs &amp; Committed Pledges)
            </h2>
            <p className="text-xs text-slate-500">
              Monitor uncleared post-dated checks and committed pledges across batches and mark
              them cleared as deposits settle.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer print:hidden">
            <input
              type="checkbox"
              checked={showSettledReceivables}
              onChange={(e) => setShowSettledReceivables(e.target.checked)}
              className="h-4 w-4 accent-[#00A3AD]"
            />
            Show Cleared / Fulfilled Items
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Post-Dated Checks */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Post-Dated Checks (PDC Registry)
              </h3>
              <span className="text-xs font-extrabold text-amber-800">
                {pdcLedger.filter((c) => !c.cleared).length} Uncleared
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {pdcLedger.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">
                  No {showSettledReceivables ? '' : 'uncleared '}post-dated checks in this view.
                </p>
              ) : (
                pdcLedger.map((item) => (
                  <div
                    key={item.checkId}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-slate-900">
                        {item.bankName || 'Bank Check'} · #{item.checkNumber || '—'}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.batchCode} · Maturity: {item.checkDate}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-900 tabular-nums">
                        {formatPeso(item.amount)}
                      </span>
                      <ReceiptCountPill
                        count={item.attachments.length}
                        showWhenEmpty
                        compact
                        className="print:hidden"
                        onClick={() =>
                          setReceiptModalTarget({
                            kind: 'check',
                            reportId: item.reportId,
                            itemId: item.checkId,
                            title: `pdc proof · ${item.bankName || 'Check'} #${item.checkNumber || '—'}`,
                            subtitle: `${item.batchCode} · Maturity ${item.checkDate} · ${formatPeso(item.amount)}`,
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          toggleFinancialCheckCleared(item.reportId, item.checkId)
                        }
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition print:hidden ${
                          item.cleared
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {item.cleared ? 'Cleared' : 'Mark Cleared'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Committed Pledges */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                Committed Pledges (Anonymous Receivables)
              </h3>
              <span className="text-xs font-extrabold text-amber-800">
                {pledgeLedger.filter((p) => !p.isFulfilled).length} Open
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {pledgeLedger.length === 0 ? (
                <p className="px-4 py-6 text-center text-xs text-slate-500">
                  No {showSettledReceivables ? '' : 'open '}committed pledges in this view.
                </p>
              ) : (
                pledgeLedger.map((item) => (
                  <div
                    key={item.pledgeId}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-slate-900">{item.donorLabel}</p>
                      <p className="text-[11px] text-slate-500">
                        {item.batchCode} · Target Date: {item.targetFulfillmentDate}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-slate-900 tabular-nums">
                        {formatPeso(item.amount)}
                      </span>
                      <ReceiptCountPill
                        count={item.attachments.length}
                        showWhenEmpty
                        compact
                        className="print:hidden"
                        onClick={() =>
                          setReceiptModalTarget({
                            kind: 'pledge',
                            reportId: item.reportId,
                            itemId: item.pledgeId,
                            title: `pledge proof · ${item.donorLabel}`,
                            subtitle: `${item.batchCode} · Target ${item.targetFulfillmentDate} · ${formatPeso(item.amount)}`,
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          toggleFinancialPledgeFulfilled(item.reportId, item.pledgeId)
                        }
                        className={`inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition print:hidden ${
                          item.isFulfilled
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {item.isFulfilled ? 'Fulfilled' : 'Mark Fulfilled'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Formal Print Sign-Off Footer (Only shown in Board / NET PDF print statement) */}
      <div className="hidden print:grid grid-cols-3 gap-8 pt-10 text-xs text-slate-800">
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Prepared &amp; Collated By:</p>
          <p className="text-[11px] text-slate-600">
            Finance Couple · Pillar 4 (Structure)
          </p>
        </div>
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Noted By:</p>
          <p className="text-[11px] text-slate-600">
            Zone Ecclesial Team Couple (ZET)
          </p>
        </div>
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Ecclesial Endorsement:</p>
          <p className="text-[11px] text-slate-600">Zone Ecclesial Team Priest</p>
        </div>
      </div>

      {/* Audit Modal */}
      <WeekendFinancialReportModal
        open={Boolean(activeWeekend)}
        onClose={() => setActiveWeekend(null)}
        weekend={activeWeekend}
        initialMode="audit"
      />

      {/* Single-Modal PDC / Pledge Receipt Vault Viewer */}
      <UniversalCardModal
        open={Boolean(receiptModalTarget)}
        onOpenChange={(open) => {
          if (!open) setReceiptModalTarget(null);
        }}
        title={receiptModalTarget?.title ?? 'receivable receipt vault'}
        entityCategory="Pillar 4 · Finance Receipt Vault"
        subtitle={receiptModalTarget?.subtitle}
        canEdit={false}
      >
        {receiptModalTarget && (
          <SingleModalReceiptViewerPane
            attachments={activeReceiptAttachments}
            canManage={canAccessCollation}
            uploadKind="finance_receipt"
            uploadedByName={actorName}
            maxFiles={4}
            onAddMore={(att) => {
              if (receiptModalTarget.kind === 'check') {
                attachReportCheckReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  att
                );
              } else {
                attachReportPledgeReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  att
                );
              }
            }}
            onReplace={(oldAtt, newAtt) => {
              if (receiptModalTarget.kind === 'check') {
                removeReportCheckReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  oldAtt.id
                );
                attachReportCheckReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  newAtt
                );
              } else {
                removeReportPledgeReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  oldAtt.id
                );
                attachReportPledgeReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  newAtt
                );
              }
            }}
            onDelete={(att) => {
              if (receiptModalTarget.kind === 'check') {
                removeReportCheckReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  att.id
                );
              } else {
                removeReportPledgeReceipt(
                  receiptModalTarget.reportId,
                  receiptModalTarget.itemId,
                  att.id
                );
              }
            }}
          />
        )}
      </UniversalCardModal>
    </div>
  );
}
