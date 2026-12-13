'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Calculator,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui/primitives';
import {
  ProofPurgedBadge,
  ReceiptCountPill,
  ReceiptUploaderField,
} from '@/components/structure/FinanceReceiptVaultUI';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  RECONCILIATION_BUCKETS,
  RECONCILIATION_BUCKET_LABELS,
  computeMonthlyBucketLedgerTotals,
  formatMonthKeyLabel,
  getPreviousMonthKey,
} from '@/lib/finance-stewardship-seed';
import { cn, formatPHP } from '@/lib/utils';
import type {
  FinanceReceiptAttachment,
  MonthlyAccountReconciliation,
  MonthlyReconciliationBucket,
} from '@/types/communio';

interface MonthlyReconciliationPanelProps {
  canEditFinance: boolean;
  actorName: string;
  actorRoleLabel: string;
  onOpenStatementViewer: (reconciliation: MonthlyAccountReconciliation) => void;
  onNotify?: (message: string) => void;
}

function getDefaultMonthKey(ledgerDates: string[]): string {
  const todayMonth = new Date().toISOString().slice(0, 7);
  if (ledgerDates.some((d) => d.startsWith(todayMonth))) return todayMonth;
  const sorted = ledgerDates
    .map((d) => d.slice(0, 7))
    .filter((m) => /^\d{4}-\d{2}$/.test(m))
    .sort((a, b) => b.localeCompare(a));
  return sorted[0] ?? todayMonth;
}

/**
 * Manual Monthly Account & Checkbook Reconciliation view inside Diocesan Treasury Ledger.
 * Reconciles Bank / Checkbook, GCash, and Cash-on-Hand buckets separately with
 * auto-tallied inflows/outflows, live variance, statement screenshot upload, and SHA-256 audit logging.
 */
export function MonthlyReconciliationPanel({
  canEditFinance,
  actorName,
  actorRoleLabel,
  onOpenStatementViewer,
  onNotify,
}: MonthlyReconciliationPanelProps) {
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const financeCheckbook = useCommunioStore((s) => s.financeCheckbook);
  const monthlyReconciliations = useCommunioStore((s) => s.monthlyReconciliations);
  const recordMonthlyReconciliation = useCommunioStore((s) => s.recordMonthlyReconciliation);

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getDefaultMonthKey(ledgerEntries.map((e) => e.recordedAt))
  );
  const [selectedBucket, setSelectedBucket] =
    useState<MonthlyReconciliationBucket>('bank_checkbook');

  const existingRecord = useMemo(
    () =>
      monthlyReconciliations.find(
        (r) => r.monthKey === selectedMonth && r.bucket === selectedBucket
      ) ?? null,
    [monthlyReconciliations, selectedMonth, selectedBucket]
  );

  // Pre-fill opening balance from prior month's reconciled closing balance (or checkbook opening)
  const suggestedOpeningBalance = useMemo(() => {
    if (existingRecord) return existingRecord.openingBalancePhp;
    const prevMonth = getPreviousMonthKey(selectedMonth);
    const prevRec = monthlyReconciliations.find(
      (r) => r.monthKey === prevMonth && r.bucket === selectedBucket
    );
    if (prevRec) return prevRec.actualEndingBalancePhp;
    // Fallback to most recent earlier reconciliation for this bucket
    const earlier = [...monthlyReconciliations]
      .filter((r) => r.bucket === selectedBucket && r.monthKey < selectedMonth)
      .sort((a, b) => b.monthKey.localeCompare(a.monthKey))[0];
    if (earlier) return earlier.actualEndingBalancePhp;
    if (selectedBucket === 'bank_checkbook') return financeCheckbook.openingBankBalancePhp;
    return 0;
  }, [
    existingRecord,
    selectedMonth,
    selectedBucket,
    monthlyReconciliations,
    financeCheckbook.openingBankBalancePhp,
  ]);

  // Keyed draft overrides so switching month or bucket resets cleanly without useEffect setState
  const draftKey = `${selectedMonth}:${selectedBucket}`;
  const [draftState, setDraftState] = useState<{
    key: string;
    openingText: string;
    actualText: string;
    note: string;
    attachments: FinanceReceiptAttachment[];
    feedback: { tone: 'ok' | 'err'; text: string } | null;
  }>(() => ({
    key: draftKey,
    openingText: String(suggestedOpeningBalance),
    actualText: existingRecord ? String(existingRecord.actualEndingBalancePhp) : '',
    note: existingRecord?.note ?? '',
    attachments: existingRecord?.statementAttachments ?? [],
    feedback: null,
  }));

  const isSameDraft = draftState.key === draftKey;
  const openingText = isSameDraft ? draftState.openingText : String(suggestedOpeningBalance);
  const actualText = isSameDraft
    ? draftState.actualText
    : existingRecord
      ? String(existingRecord.actualEndingBalancePhp)
      : '';
  const note = isSameDraft ? draftState.note : existingRecord?.note ?? '';
  const attachments = isSameDraft
    ? draftState.attachments
    : existingRecord?.statementAttachments ?? [];
  const feedback = isSameDraft ? draftState.feedback : null;

  const updateDraft = (
    patch: Partial<{
      openingText: string;
      actualText: string;
      note: string;
      attachments: FinanceReceiptAttachment[];
      feedback: { tone: 'ok' | 'err'; text: string } | null;
    }>
  ) => {
    setDraftState({
      key: draftKey,
      openingText,
      actualText,
      note,
      attachments,
      feedback,
      ...patch,
    });
  };

  const bucketTotals = useMemo(
    () => computeMonthlyBucketLedgerTotals(ledgerEntries, selectedMonth, selectedBucket),
    [ledgerEntries, selectedMonth, selectedBucket]
  );

  const openingValue = Number(openingText);
  const safeOpening = Number.isFinite(openingValue) ? Math.round(openingValue) : 0;
  const expectedEndingPhp =
    safeOpening + bucketTotals.loggedInflowsPhp - bucketTotals.loggedOutflowsPhp;

  const hasActualInput = actualText.trim().length > 0 && Number.isFinite(Number(actualText));
  const actualEndingPhp = hasActualInput ? Math.round(Number(actualText)) : null;
  const variancePhp = actualEndingPhp !== null ? actualEndingPhp - expectedEndingPhp : null;
  const needsVarianceNote = variancePhp !== null && variancePhp !== 0;

  const canSignOff =
    canEditFinance &&
    hasActualInput &&
    actualEndingPhp !== null &&
    (!needsVarianceNote || note.trim().length > 0);

  const handleMarkReconciled = (e: FormEvent) => {
    e.preventDefault();
    if (!canEditFinance) return;
    if (!hasActualInput || actualEndingPhp === null) {
      updateDraft({
        feedback: {
          tone: 'err',
          text: 'Enter the Actual Ending Balance from your bank, GCash, or cash count before reconciling.',
        },
      });
      return;
    }
    if (needsVarianceNote && !note.trim()) {
      updateDraft({
        feedback: {
          tone: 'err',
          text: 'A reconciliation note is required whenever Variance is non-zero (explain outstanding check, bank fee, or timing difference).',
        },
      });
      return;
    }

    const saved = recordMonthlyReconciliation({
      monthKey: selectedMonth,
      bucket: selectedBucket,
      openingBalancePhp: safeOpening,
      loggedInflowsPhp: bucketTotals.loggedInflowsPhp,
      loggedOutflowsPhp: bucketTotals.loggedOutflowsPhp,
      expectedEndingBalancePhp: expectedEndingPhp,
      actualEndingBalancePhp: actualEndingPhp,
      variancePhp: actualEndingPhp - expectedEndingPhp,
      note: note.trim() || undefined,
      statementAttachments: attachments,
      reconciledByName: actorName,
      reconciledByRole: actorRoleLabel,
    });

    const msg = `${formatMonthKeyLabel(saved.monthKey)} (${RECONCILIATION_BUCKET_LABELS[saved.bucket]}) marked Reconciled ✓ and chained to SHA-256 Audit Log.`;
    updateDraft({
      feedback: { tone: 'ok', text: msg },
    });
    onNotify?.(msg);
  };

  const sortedHistory = useMemo(
    () =>
      [...monthlyReconciliations].sort((a, b) => {
        const cmp = b.monthKey.localeCompare(a.monthKey);
        if (cmp !== 0) return cmp;
        return b.reconciledAt.localeCompare(a.reconciledAt);
      }),
    [monthlyReconciliations]
  );

  return (
    <div className="space-y-4 min-w-0">
      {/* Month selector + 3 Bucket Tabs */}
      <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
              <Calculator className="h-4 w-4 text-[#00A3AD]" />
              Manual Monthly Account &amp; Checkbook Reconciliation
            </p>
            <p className="mt-0.5 text-[11px] text-[#53565A]/75">
              Compare expected ledger balances against your actual monthly Bank, GCash, or Cash
              count — no external bank APIs connected.
            </p>
          </div>
          <div className="w-full sm:w-auto">
            <label
              htmlFor="monthly-rec-month"
              className="mb-1 block text-[11px] font-semibold text-[#53565A]"
            >
              Reconciliation Month
            </label>
            <Input
              id="monthly-rec-month"
              type="month"
              value={selectedMonth}
              onChange={(e) => {
                if (e.target.value) setSelectedMonth(e.target.value);
              }}
              className="min-h-[44px] bg-white text-xs sm:w-44"
            />
          </div>
        </div>

        {/* 3 Separate Account Buckets */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {RECONCILIATION_BUCKETS.map((bucket) => {
            const rec = monthlyReconciliations.find(
              (r) => r.monthKey === selectedMonth && r.bucket === bucket.key
            );
            const active = selectedBucket === bucket.key;
            return (
              <button
                key={bucket.key}
                type="button"
                onClick={() => setSelectedBucket(bucket.key)}
                className={cn(
                  'flex min-h-[56px] cursor-pointer flex-col items-start justify-between gap-1 rounded-xl border px-3.5 py-2.5 text-left transition-colors',
                  active
                    ? 'border-[#00A3AD] bg-white shadow-xs'
                    : 'border-gray-200 bg-white/70 hover:bg-white'
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#53565A]">{bucket.label}</span>
                  {rec ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      Reconciled
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      <Clock className="h-3 w-3 text-amber-600" />
                      Pending
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-[#53565A]/70 line-clamp-1">
                  {bucket.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reconciliation Worksheet Form */}
      <form
        onSubmit={handleMarkReconciled}
        className="rounded-xl border border-gray-200 bg-white p-4 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div>
            <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
              {formatMonthKeyLabel(selectedMonth).toLowerCase()} ·{' '}
              {RECONCILIATION_BUCKET_LABELS[selectedBucket].toLowerCase()}
            </h3>
            <p className="text-[11px] text-[#53565A]/70">
              {bucketTotals.matchingEntries.length} active ledger{' '}
              {bucketTotals.matchingEntries.length === 1 ? 'entry' : 'entries'} matched for this
              bucket &amp; month
            </p>
          </div>
          {existingRecord && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Reconciled {existingRecord.reconciledAt.slice(0, 10)}
            </span>
          )}
        </div>

        {/* Auto-calculated Summary Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
            <label
              htmlFor="rec-opening-balance"
              className="block text-[11px] font-medium text-[#53565A]/80"
            >
              Opening Balance (PHP)
            </label>
            <Input
              id="rec-opening-balance"
              type="number"
              step="1"
              disabled={!canEditFinance}
              value={openingText}
              onChange={(e) => updateDraft({ openingText: e.target.value, feedback: null })}
              className="mt-1 min-h-[40px] bg-white text-xs font-semibold tabular-nums"
            />
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
            <p className="text-[11px] font-medium text-[#53565A]/80">Logged Inflows</p>
            <p className="mt-2 font-heading text-sm sm:text-base font-bold text-emerald-700 tabular-nums">
              +{formatPHP(bucketTotals.loggedInflowsPhp)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
            <p className="text-[11px] font-medium text-[#53565A]/80">Logged Outflows</p>
            <p className="mt-2 font-heading text-sm sm:text-base font-bold text-[#CB333B] tabular-nums">
              −{formatPHP(bucketTotals.loggedOutflowsPhp)}
            </p>
          </div>
          <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-3">
            <p className="text-[11px] font-semibold text-[#8A6200]">Expected Ending</p>
            <p className="mt-2 font-heading text-sm sm:text-base font-bold text-[#53565A] tabular-nums">
              {formatPHP(expectedEndingPhp)}
            </p>
          </div>
        </div>

        {/* Actual Ending Balance + Live Variance */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="rec-actual-balance"
              className="mb-1 block text-xs font-semibold text-[#53565A]"
            >
              Actual Ending Balance (from Statement / Count, PHP){' '}
              <span className="text-[#CB333B]">*</span>
            </label>
            <div className="flex items-center gap-2">
              <Input
                id="rec-actual-balance"
                type="number"
                step="1"
                disabled={!canEditFinance}
                value={actualText}
                onChange={(e) => updateDraft({ actualText: e.target.value, feedback: null })}
                placeholder={`e.g., ${expectedEndingPhp}`}
                className="min-h-[44px] tabular-nums"
              />
              {canEditFinance && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    updateDraft({ actualText: String(expectedEndingPhp), feedback: null })
                  }
                  className="min-h-[44px] shrink-0 text-xs"
                >
                  Match Expected
                </Button>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 flex flex-col justify-center">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/75">
              Live Variance (Actual − Expected)
            </p>
            {variancePhp === null ? (
              <p className="mt-1 text-xs font-medium text-[#53565A]/65">
                Enter Actual Ending Balance to calculate variance
              </p>
            ) : variancePhp === 0 ? (
              <p className="mt-1 inline-flex items-center gap-1.5 font-heading text-base font-bold text-emerald-700 tabular-nums">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {formatPHP(0)} · Balanced ✓
              </p>
            ) : (
              <p className="mt-1 inline-flex items-center gap-1.5 font-heading text-base font-bold text-[#CB333B] tabular-nums">
                <AlertCircle className="h-4 w-4" />
                {variancePhp > 0 ? `+${formatPHP(variancePhp)}` : `−${formatPHP(Math.abs(variancePhp))}`}{' '}
                <span className="text-xs font-medium text-amber-800">(Note required)</span>
              </p>
            )}
          </div>
        </div>

        {/* Reconciliation Note */}
        <div>
          <label
            htmlFor="rec-note"
            className="mb-1 block text-xs font-semibold text-[#53565A]"
          >
            Reconciliation Note{' '}
            {needsVarianceNote ? (
              <span className="text-[#CB333B]">* (Required to explain variance)</span>
            ) : (
              <span className="font-normal text-[#53565A]/65">(optional)</span>
            )}
          </label>
          <Textarea
            id="rec-note"
            rows={2}
            disabled={!canEditFinance}
            value={note}
            onChange={(e) => updateDraft({ note: e.target.value, feedback: null })}
            placeholder="e.g., Matches BPI monthly statement; Php 8,500 check #00421 still outstanding in transit."
          />
        </div>

        {/* Statement Screenshot Upload */}
        {canEditFinance && (
          <div className="rounded-xl border border-gray-200 bg-[#FAF9F6]/60 p-3.5">
            <ReceiptUploaderField
              kind="finance_receipt"
              uploadedByName={actorName}
              attachments={attachments}
              onChange={(next) => updateDraft({ attachments: next })}
              maxFiles={2}
              label="Monthly Bank / GCash Statement Screenshot (Optional)"
              helperText="Attach monthly statement PDF or screenshot (locked strictly to Finance & ZET only)."
            />
          </div>
        )}

        {feedback && (
          <div
            role={feedback.tone === 'err' ? 'alert' : 'status'}
            className={cn(
              'flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
              feedback.tone === 'ok'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-[#FFF5F5] text-[#CB333B]'
            )}
          >
            {feedback.tone === 'ok' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {canEditFinance && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] text-[#53565A]/75">
              <ShieldCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
              Sign-off is permanently recorded in the SHA-256 Audit Log.
            </p>
            <Button
              type="submit"
              disabled={!canSignOff}
              className="min-h-[44px] bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Mark Month Reconciled ✓
            </Button>
          </div>
        )}
      </form>

      {/* Signed-Off Monthly Reconciliation History */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#53565A]">
            Reconciliation Sign-Off History ({sortedHistory.length})
          </h4>
          <span className="text-[11px] text-[#53565A]/70">
            Reconciled months become eligible for RA 10173 proof retention purge
          </span>
        </div>
        <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
          {sortedHistory.map((rec) => {
            const stmtCount = rec.statementAttachments?.length ?? 0;
            return (
              <div
                key={rec.id}
                className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#53565A]">
                      {formatMonthKeyLabel(rec.monthKey)}
                    </span>
                    <span className="rounded-md border border-[#00A3AD]/25 bg-[#F0FAFB] px-1.5 py-0.5 text-[10px] font-semibold text-[#007a82]">
                      {RECONCILIATION_BUCKET_LABELS[rec.bucket]}
                    </span>
                    <span
                      className={cn(
                        'rounded-md border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums',
                        rec.variancePhp === 0
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      )}
                    >
                      {rec.variancePhp === 0
                        ? 'Balanced ✓'
                        : `Variance ${rec.variancePhp > 0 ? '+' : '−'}${formatPHP(Math.abs(rec.variancePhp))}`}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#53565A]/75 tabular-nums">
                    Opening {formatPHP(rec.openingBalancePhp)} · +{formatPHP(rec.loggedInflowsPhp)} / −
                    {formatPHP(rec.loggedOutflowsPhp)} → Actual{' '}
                    <strong className="text-[#53565A]">
                      {formatPHP(rec.actualEndingBalancePhp)}
                    </strong>
                  </p>
                  <p className="text-[11px] text-[#53565A]/70">
                    Signed off by {rec.reconciledByName} ({rec.reconciledAt.slice(0, 10)})
                    {rec.note ? ` · ${rec.note}` : ''}
                  </p>
                  {stmtCount === 0 && rec.proofPurged && (
                    <div className="pt-1">
                      <ProofPurgedBadge stamp={rec.proofPurged} compact />
                    </div>
                  )}
                </div>
                {stmtCount > 0 && (
                  <div className="shrink-0">
                    <ReceiptCountPill
                      count={stmtCount}
                      compact
                      label={stmtCount === 1 ? '1 Statement' : `${stmtCount} Statements`}
                      onClick={() => onOpenStatementViewer(rec)}
                    />
                  </div>
                )}
              </div>
            );
          })}
          {sortedHistory.length === 0 && (
            <p className="px-4 py-5 text-center text-xs text-[#53565A]/70">
              No monthly reconciliations have been signed off yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
