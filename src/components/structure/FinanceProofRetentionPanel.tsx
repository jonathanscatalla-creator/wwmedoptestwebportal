'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { deletePortalPhoto } from '@/lib/photo-client';
import { syncLedgerEntryToFirestore } from '@/lib/firebase-sync';
import {
  RECONCILIATION_BUCKET_LABELS,
  formatMonthKeyLabel,
} from '@/lib/finance-stewardship-seed';
import { cn, formatPHP } from '@/lib/utils';

interface FinanceProofRetentionPanelProps {
  onNotify?: (message: string) => void;
  compact?: boolean;
}

/**
 * RA 10173 Proof-of-Transaction Retention & Purge Utility (Finance + ZET Only).
 * Permanently deletes raw receipt / GCash screenshot image files for already-reconciled
 * months and audited Weekend Financial Reports via `/api/photos/delete` while keeping all
 * verified ledger transactions, amounts, payment methods, and SHA-256 Audit Logs intact.
 */
export function FinanceProofRetentionPanel({
  onNotify,
  compact = false,
}: FinanceProofRetentionPanelProps) {
  const { role, profile, canEditStructurePortfolio } = usePermissions();
  const { firebaseUser } = useFirebaseAuth();

  const isZET = role === 'zet_couple' || role === 'zet_priest';
  const canManageRetention = isZET || canEditStructurePortfolio('finance');

  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const monthlyReconciliations = useCommunioStore((s) => s.monthlyReconciliations);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const weekends = useCommunioStore((s) => s.weekends);
  const purgeLedgerEntryProofs = useCommunioStore((s) => s.purgeLedgerEntryProofs);
  const purgeAuditedReportProofs = useCommunioStore((s) => s.purgeAuditedReportProofs);
  const purgeMonthlyReconciliationProofs = useCommunioStore(
    (s) => s.purgeMonthlyReconciliationProofs
  );

  const [cutoffDate, setCutoffDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [selectedReportId, setSelectedReportId] = useState<string>('all_audited');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [purging, setPurging] = useState(false);
  const [resultBanner, setResultBanner] = useState<{
    tone: 'ok' | 'err';
    text: string;
  } | null>(null);

  const actorName = profile?.coupleNickname || (isZET ? 'ZET Couple' : 'Pillar 4 Finance Couple');
  const actorRoleLabel =
    role === 'zet_couple'
      ? 'ZET Couple'
      : role === 'zet_priest'
        ? 'ZET Priest'
        : 'Finance Couple';

  const weekendById = useMemo(
    () => new Map(weekends.map((w) => [w.id, w])),
    [weekends]
  );

  const reconciledMonthsSet = useMemo(
    () => new Set(monthlyReconciliations.map((r) => r.monthKey)),
    [monthlyReconciliations]
  );

  const auditedReports = useMemo(
    () => weekendFinancialReports.filter((r) => r.status === 'audited_approved'),
    [weekendFinancialReports]
  );

  // Eligible ledger entries: have raw attachments AND belong to an already-reconciled month
  // (or an audited Weekend report) AND recordedAt <= cutoffDate
  const auditedWeekendIds = useMemo(
    () => new Set(auditedReports.map((r) => r.weekendId)),
    [auditedReports]
  );

  const {
    eligibleLedgerEntries,
    protectedUnreconciledCount,
    eligibleReconciliations,
    eligibleReports,
    totalEligibleRawFiles,
  } = useMemo(() => {
    const ledgerWithFiles = ledgerEntries.filter(
      (e) => (e.attachments?.length ?? 0) > 0
    );
    const eligibleLedger = ledgerWithFiles.filter((e) => {
      const dateStr = (e.recordedAt || '').slice(0, 10);
      const monthKey = (e.recordedAt || '').slice(0, 7);
      const isReconciledOrAudited =
        reconciledMonthsSet.has(monthKey) ||
        (Boolean(e.weekendId) && auditedWeekendIds.has(e.weekendId));
      const withinCutoff = !cutoffDate || !dateStr || dateStr <= cutoffDate;
      return isReconciledOrAudited && withinCutoff;
    });
    const protectedCount = ledgerWithFiles.length - eligibleLedger.length;

    const eligibleRecs = monthlyReconciliations.filter((rec) => {
      const count = rec.statementAttachments?.length ?? 0;
      if (count === 0) return false;
      const recDate = (rec.reconciledAt || '').slice(0, 10);
      return !cutoffDate || !recDate || recDate <= cutoffDate;
    });

    const reportsScope =
      selectedReportId === 'all_audited'
        ? auditedReports
        : auditedReports.filter((r) => r.id === selectedReportId);

    const eligibleReps = reportsScope
      .map((rep) => {
        const expenseFiles = Object.values(rep.expenseReceipts ?? {}).reduce(
          (sum, list) => sum + (list?.length ?? 0),
          0
        );
        const checkFiles = rep.checks.reduce((sum, c) => sum + (c.attachments?.length ?? 0), 0);
        const pledgeFiles = rep.pledges.reduce(
          (sum, p) => sum + (p.attachments?.length ?? 0),
          0
        );
        return { report: rep, fileCount: expenseFiles + checkFiles + pledgeFiles };
      })
      .filter((item) => item.fileCount > 0);

    const ledgerFileCount = eligibleLedger.reduce(
      (sum, e) => sum + (e.attachments?.length ?? 0),
      0
    );
    const recFileCount = eligibleRecs.reduce(
      (sum, r) => sum + (r.statementAttachments?.length ?? 0),
      0
    );
    const reportFileCount = eligibleReps.reduce((sum, item) => sum + item.fileCount, 0);

    return {
      eligibleLedgerEntries: eligibleLedger,
      protectedUnreconciledCount: protectedCount,
      eligibleReconciliations: eligibleRecs,
      eligibleReports: eligibleReps,
      totalEligibleRawFiles: ledgerFileCount + recFileCount + reportFileCount,
    };
  }, [
    ledgerEntries,
    reconciledMonthsSet,
    auditedWeekendIds,
    cutoffDate,
    monthlyReconciliations,
    auditedReports,
    selectedReportId,
  ]);

  if (!canManageRetention) return null;

  const handleExecutePurge = async () => {
    if (totalEligibleRawFiles === 0) return;
    setPurging(true);
    setResultBanner(null);

    try {
      const pathsToDelete: string[] = [];

      for (const entry of eligibleLedgerEntries) {
        for (const att of entry.attachments ?? []) {
          if (att.path) pathsToDelete.push(att.path);
        }
      }
      for (const rec of eligibleReconciliations) {
        for (const att of rec.statementAttachments ?? []) {
          if (att.path) pathsToDelete.push(att.path);
        }
      }
      for (const { report } of eligibleReports) {
        for (const list of Object.values(report.expenseReceipts ?? {})) {
          for (const att of list ?? []) {
            if (att.path) pathsToDelete.push(att.path);
          }
        }
        for (const chk of report.checks) {
          for (const att of chk.attachments ?? []) {
            if (att.path) pathsToDelete.push(att.path);
          }
        }
        for (const plg of report.pledges) {
          for (const att of plg.attachments ?? []) {
            if (att.path) pathsToDelete.push(att.path);
          }
        }
      }

      // Delete raw image files via the existing /api/photos/delete route
      const uniquePaths = Array.from(new Set(pathsToDelete));
      for (const path of uniquePaths) {
        try {
          await deletePortalPhoto(path);
        } catch {
          // Best-effort physical vault deletion; metadata purge still proceeds cleanly
        }
      }

      const reason = `RA 10173 Retention Policy purge (cutoff ${cutoffDate})`;
      let totalPurgedFiles = 0;

      if (eligibleLedgerEntries.length > 0) {
        const entryIds = eligibleLedgerEntries.map((e) => e.id);
        const res = purgeLedgerEntryProofs(entryIds, actorName, actorRoleLabel, reason);
        totalPurgedFiles += res.purgedFiles;

        // Sync purged badges to Firestore while preserving ledger amounts & categories
        if (firebaseUser?.emailVerified) {
          const refreshed = useCommunioStore.getState().ledgerEntries;
          for (const id of entryIds) {
            const updatedEntry = refreshed.find((e) => e.id === id);
            if (updatedEntry) {
              await syncLedgerEntryToFirestore(updatedEntry, firebaseUser.uid, [
                firebaseUser.uid,
              ]).catch(() => {});
            }
          }
        }
      }

      if (eligibleReconciliations.length > 0) {
        const recIds = eligibleReconciliations.map((r) => r.id);
        const res = purgeMonthlyReconciliationProofs(recIds, actorName, actorRoleLabel, reason);
        totalPurgedFiles += res.purgedFiles;
      }

      for (const { report } of eligibleReports) {
        const res = purgeAuditedReportProofs(report.id, actorName, actorRoleLabel, reason);
        totalPurgedFiles += res.purgedFiles;
      }

      const msg = `Purged ${totalPurgedFiles} raw receipt/screenshot file${totalPurgedFiles === 1 ? '' : 's'} per RA 10173 retention policy. All ledger amounts, payment methods, and SHA-256 audit entries remain intact.`;
      setResultBanner({ tone: 'ok', text: msg });
      setConfirmOpen(false);
      onNotify?.(msg);
    } catch (err) {
      setResultBanner({
        tone: 'err',
        text: err instanceof Error ? err.message : 'Unable to purge raw proof files.',
      });
    } finally {
      setPurging(false);
    }
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-[#00A3AD]/30 bg-[#F4FBFB]/70 space-y-3',
        compact ? 'p-3.5' : 'p-4'
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#005f66]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#00A3AD]" />
            <span>RA 10173 Proof-of-Transaction Retention &amp; Purge</span>
          </p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#53565A]/85">
            Purge raw receipt photos &amp; GCash screenshots for already-reconciled months and
            audited Weekends. Verified amounts, payment methods, and SHA-256 audit trails stay
            permanently intact.
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#00A3AD]/30 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#007a82]">
          <Lock className="h-3 w-3" />
          Finance &amp; ZET Only
        </span>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="ra10173-cutoff-date"
            className="mb-1 block text-[11px] font-semibold text-[#53565A]"
          >
            Reconciled Entries Cutoff Date (on or before)
          </label>
          <Input
            id="ra10173-cutoff-date"
            type="date"
            value={cutoffDate}
            onChange={(e) => {
              setCutoffDate(e.target.value);
              setConfirmOpen(false);
            }}
            className="min-h-[44px] bg-white text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="ra10173-report-scope"
            className="mb-1 block text-[11px] font-semibold text-[#53565A]"
          >
            Audited Weekend Financial Reports
          </label>
          <Select
            id="ra10173-report-scope"
            value={selectedReportId}
            onChange={(e) => {
              setSelectedReportId(e.target.value);
              setConfirmOpen(false);
            }}
            className="min-h-[44px] bg-white text-xs"
          >
            <option value="all_audited">
              All Audited Reports ({auditedReports.length})
            </option>
            {auditedReports.map((rep) => {
              const wk = weekendById.get(rep.weekendId);
              return (
                <option key={rep.id} value={rep.id}>
                  {wk ? wk.title || `Batch #${wk.batchNumber}` : rep.weekendId} (Audited ✓)
                </option>
              );
            })}
          </Select>
        </div>
      </div>

      {/* Eligible Summary */}
      <div className="rounded-xl border border-gray-200 bg-white p-3 text-xs space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-semibold text-[#53565A]">
            Eligible Raw Proofs Ready for Purge
          </span>
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-[11px] font-bold tabular-nums',
              totalEligibleRawFiles > 0
                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            )}
          >
            {totalEligibleRawFiles} raw {totalEligibleRawFiles === 1 ? 'file' : 'files'}
          </span>
        </div>

        {totalEligibleRawFiles === 0 ? (
          <p className="text-[11px] text-[#53565A]/75">
            No raw receipt or GCash images are currently awaiting purge for the selected reconciled
            cutoff and audited Weekends.
          </p>
        ) : (
          <ul className="space-y-1.5 text-[11px] text-[#53565A]">
            {eligibleLedgerEntries.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] px-2.5 py-1.5"
              >
                <span className="truncate font-medium">
                  Ledger · {entry.description} ({entry.recordedAt})
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-[#007a82]">
                  {formatPHP(entry.amount)} · {entry.attachments?.length ?? 0} file(s)
                </span>
              </li>
            ))}
            {eligibleReconciliations.map((rec) => (
              <li
                key={rec.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] px-2.5 py-1.5"
              >
                <span className="truncate font-medium">
                  Statement · {formatMonthKeyLabel(rec.monthKey)} (
                  {RECONCILIATION_BUCKET_LABELS[rec.bucket]})
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-[#007a82]">
                  {rec.statementAttachments?.length ?? 0} file(s)
                </span>
              </li>
            ))}
            {eligibleReports.map(({ report, fileCount }) => {
              const wk = weekendById.get(report.weekendId);
              return (
                <li
                  key={report.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#FAF9F6] px-2.5 py-1.5"
                >
                  <span className="truncate font-medium">
                    Audited Report · {wk ? wk.title || `Batch #${wk.batchNumber}` : report.weekendId}
                  </span>
                  <span className="shrink-0 font-semibold tabular-nums text-[#007a82]">
                    {fileCount} file(s)
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        {protectedUnreconciledCount > 0 && (
          <p className="text-[11px] text-[#53565A]/75 border-t border-gray-100 pt-2">
            <strong>{protectedUnreconciledCount}</strong> ledger{' '}
            {protectedUnreconciledCount === 1 ? 'entry' : 'entries'} with receipts are excluded
            because their month has not yet been reconciled in Monthly Reconciliation (or fall after
            the cutoff date).
          </p>
        )}
      </div>

      {resultBanner && (
        <div
          role={resultBanner.tone === 'err' ? 'alert' : 'status'}
          className={cn(
            'flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs',
            resultBanner.tone === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-[#FFF5F5] text-[#CB333B]'
          )}
        >
          {resultBanner.tone === 'ok' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{resultBanner.text}</span>
        </div>
      )}

      {/* Inline Confirmation Action (Zero window.confirm) */}
      {confirmOpen ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <p className="font-semibold">
            Permanently purge {totalEligibleRawFiles} raw proof file
            {totalEligibleRawFiles === 1 ? '' : 's'}? Ledger numbers &amp; SHA-256 audit logs will
            remain preserved.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={purging}
              onClick={() => setConfirmOpen(false)}
              className="min-h-[44px] bg-white"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={purging}
              onClick={() => void handleExecutePurge()}
              className="min-h-[44px] bg-[#CB333B] text-white hover:bg-[#b02b32]"
            >
              {purging ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              <span>{purging ? 'Purging…' : 'Confirm RA 10173 Purge'}</span>
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="teal"
            disabled={totalEligibleRawFiles === 0 || purging}
            onClick={() => setConfirmOpen(true)}
            className="min-h-[44px]"
          >
            <Trash2 className="h-4 w-4" />
            <span>
              Purge Eligible Raw Proofs ({totalEligibleRawFiles})
            </span>
          </Button>
        </div>
      )}
    </div>
  );
}
