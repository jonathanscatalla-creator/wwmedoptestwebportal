'use client';

import { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import {
  Archive,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  History,
  Lock,
  MapPin,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { formatPHP, formatWeekendName } from '@/lib/utils';
import { resolveWeekendVenueMapsUrl } from '@/lib/venues';
import { canAccessConfidentialVault } from '@/lib/rbac';
import { verifyAuditChain, type AuditLogEntry } from '@/lib/audit-chain';
import { savePillar4Document } from '@/lib/pillar4-structure-firestore';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import type {
  TreasuryLedgerCategory,
  TreasuryTransactionPaymentMethod,
} from '@/types/communio';

export type Pillar4ModalKey =
  | 'pillar4_faithful_stewardship'
  | 'pillar4_quiet_service'
  | 'pillar4_sacred_trust'
  | 'pillar4_living_record';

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

const MODAL_META: Record<
  Pillar4ModalKey,
  { title: string; badge: string; subtitle: string; accentText: string }
> = {
  pillar4_faithful_stewardship: {
    title: 'entrusted resources',
    badge: 'Pillar 4 · Faithful Stewardship',
    subtitle: 'Weekend Finances, Treasury Ledger, ₱ Balances & Reporting',
    accentText: 'text-[#007a82]',
  },
  pillar4_quiet_service: {
    title: 'accountable leadership',
    badge: 'Pillar 4 · Faithful Stewardship',
    subtitle: 'Gathering Notes, Next Steps & Requests for Review',
    accentText: 'text-[#8C6400]',
  },
  pillar4_sacred_trust: {
    title: 'safe & sound',
    badge: 'Pillar 4 · Faithful Stewardship',
    subtitle: 'Safe Environment Care Checks, R.A. 10173 Privacy & Clearances',
    accentText: 'text-[#B54638]',
  },
  pillar4_living_record: {
    title: 'living record',
    badge: 'Pillar 4 · Faithful Stewardship',
    subtitle: 'Historical Weekends, Venue Archives & History of Changes',
    accentText: 'text-[#CB333B]',
  },
};

export interface Pillar4ModalsProps {
  modalKey: Pillar4ModalKey | null;
  onClose: () => void;
  onSwitchModal?: (nextKey: Pillar4ModalKey) => void;
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function Pillar4Modals({ modalKey, onClose }: Pillar4ModalsProps) {
  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    getServerPortraitSnapshot
  );

  const activeRole = useCommunioStore((s) => s.activeRole);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const weekends = useCommunioStore((s) => s.weekends);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const addLedgerEntry = useCommunioStore((s) => s.addLedgerEntry);
  const monthlyReconciliations = useCommunioStore((s) => s.monthlyReconciliations);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const weekendFeeHandoffSummaries = useCommunioStore((s) => s.weekendFeeHandoffSummaries);
  const financeTalk12Offerings = useCommunioStore((s) => s.financeTalk12Offerings);

  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const toggleActionItem = useCommunioStore((s) => s.toggleActionItem);
  const addActionItem = useCommunioStore((s) => s.addActionItem);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const reviewBoardAccountClaim = useCommunioStore((s) => s.reviewBoardAccountClaim);
  const pillarInvitations = useCommunioStore((s) => s.pillarInvitations);

  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const toggleAuditCompliance = useCommunioStore((s) => s.toggleAuditCompliance);
  const safeguardingIncidents = useCommunioStore((s) => s.safeguardingIncidents);

  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const weekendAdminReports = useCommunioStore((s) => s.weekendAdminReports);

  const canSeeFinance = canAccessConfidentialVault(activeRole);
  const actorLabel = authEmail || activeRole.replace(/_/g, ' ');

  // Shared UI states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKey, setFilterKey] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modal 1: New ledger entry state
  const [showNewTx, setShowNewTx] = useState(false);
  const [txType, setTxType] = useState<'income' | 'expense'>('income');
  const [txCategory, setTxCategory] = useState<TreasuryLedgerCategory>('pillar_1_weekend');
  const [txMethod, setTxMethod] = useState<TreasuryTransactionPaymentMethod>('gcash');
  const [txAmount, setTxAmount] = useState('');
  const [txDesc, setTxDesc] = useState('');
  const [txWeekendId, setTxWeekendId] = useState('');

  // Modal 2: New action item state
  const [showNewAction, setShowNewAction] = useState(false);
  const [newActionDesc, setNewActionDesc] = useState('');
  const [newActionOwner, setNewActionOwner] = useState('Pillar 4: Structure');

  // Modal 4: Explicit hash verification timestamp trigger
  const [verifiedPulseAt, setVerifiedPulseAt] = useState<string | null>(null);

  const activeLedgerEntries = useMemo(
    () => ledgerEntries.filter((e) => e.status !== 'voided'),
    [ledgerEntries]
  );

  const treasuryBalance = useMemo(
    () =>
      activeLedgerEntries.reduce(
        (sum, entry) => sum + (entry.entryType === 'income' ? entry.amount : -entry.amount),
        0
      ),
    [activeLedgerEntries]
  );

  const careFundTotal = useMemo(() => {
    const offeringTotal = financeTalk12Offerings.reduce((s, o) => s + (o.amountPhp || 0), 0);
    const ledgerSponsorship = activeLedgerEntries
      .filter((e) => e.category === 'talk_12_sponsorship' && e.entryType === 'income')
      .reduce((s, e) => s + e.amount, 0);
    return offeringTotal + ledgerSponsorship;
  }, [financeTalk12Offerings, activeLedgerEntries]);

  const handoffList = useMemo(
    () => Object.values(weekendFeeHandoffSummaries ?? {}),
    [weekendFeeHandoffSummaries]
  );

  const auditedReportsCount = useMemo(
    () => weekendFinancialReports.filter((r) => r.status === 'audited_approved').length,
    [weekendFinancialReports]
  );

  const chainVerification = useMemo(() => verifyAuditChain(auditLogs), [auditLogs]);

  const archivedAdminReports = useMemo(
    () => weekendAdminReports.filter((r) => r.status === 'approved'),
    [weekendAdminReports]
  );

  const completedWeekends = useMemo(
    () => weekends.filter((w) => w.status === 'completed'),
    [weekends]
  );

  if (!modalKey) return null;
  const meta = MODAL_META[modalKey];

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleAddLedgerTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSeeFinance) return;
    const amt = Number(txAmount);
    if (!amt || amt <= 0 || !txDesc.trim()) return;
    const newEntry = {
      weekendId: txWeekendId || weekends[0]?.id || 'diocesan-general',
      entryType: txType,
      category: txCategory,
      description: txDesc.trim(),
      amount: amt,
      recordedAt: new Date().toISOString().slice(0, 10),
      paymentMethod: txMethod,
      status: 'active' as const,
    };
    addLedgerEntry(newEntry);
    const createdEntry = useCommunioStore.getState().ledgerEntries[0];
    if (createdEntry) {
      void savePillar4Document('ledgerEntries', createdEntry.id, {
        ...createdEntry,
      } as unknown as Record<string, unknown>);
    }
    setTxAmount('');
    setTxDesc('');
    setShowNewTx(false);
    notify('Ledger entry recorded to diocesan treasury.');
  };

  const handleAddBoardAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActionDesc.trim()) return;
    const dueDate = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
    const meetingId = boardMeetings[0]?.id ?? 'bm-latest';
    addActionItem({
      meetingId,
      description: newActionDesc.trim(),
      ownerPillar: newActionOwner,
      dueDate,
      completed: false,
    });
    const createdAction = useCommunioStore.getState().actionItems[0];
    if (createdAction) {
      void savePillar4Document('secretariatMinutes', `action-${createdAction.id}`, {
        meetingId,
        meetingDate: dueDate,
        description: createdAction.description,
        ownerPillar: createdAction.ownerPillar,
        dueDate: createdAction.dueDate,
        completed: createdAction.completed,
        recordKind: 'action_item',
      });
    }
    setNewActionDesc('');
    setShowNewAction(false);
    notify('Action item logged for Secretariat follow-up.');
  };

  // Filtered datasets
  const q = searchQuery.trim().toLowerCase();

  const filteredLedger = activeLedgerEntries.filter((entry) => {
    if (filterKey === 'income' && entry.entryType !== 'income') return false;
    if (filterKey === 'expense' && entry.entryType !== 'expense') return false;
    if (filterKey === 'sponsorship' && entry.category !== 'talk_12_sponsorship') return false;
    if (!q) return true;
    return (
      entry.description.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q) ||
      (entry.referenceNumber ?? '').toLowerCase().includes(q)
    );
  });

  const pendingClaims = boardAccountClaims.filter((c) => c.status === 'pending');
  const filteredClaims = boardAccountClaims.filter((claim) => {
    if (filterKey === 'pending' && claim.status !== 'pending') return false;
    if (filterKey === 'minutes') return false;
    if (!q) return true;
    return (
      claim.applicantName.toLowerCase().includes(q) ||
      claim.homeParish.toLowerCase().includes(q) ||
      claim.claimedRole.toLowerCase().includes(q)
    );
  });

  const filteredMeetings = boardMeetings.filter((m) => {
    if (filterKey === 'pending') return false;
    if (!q) return true;
    return (
      m.title.toLowerCase().includes(q) ||
      m.venue.toLowerCase().includes(q) ||
      m.agenda.toLowerCase().includes(q)
    );
  });

  const compliantSafeguarding = safeguardingAudits.filter((s) => s.isCompliant).length;
  const safeEnvPct =
    safeguardingAudits.length > 0
      ? Math.round((compliantSafeguarding / safeguardingAudits.length) * 100)
      : 100;

  const filteredSafeguarding = safeguardingAudits.filter((item) => {
    if (filterKey === 'pending' && item.isCompliant) return false;
    if (filterKey === 'compliant' && !item.isCompliant) return false;
    if (!q) return true;
    return (
      item.checklistItem.toLowerCase().includes(q) ||
      item.venueName.toLowerCase().includes(q) ||
      item.standardRef.toLowerCase().includes(q)
    );
  });

  const sortedAuditLogs = [...auditLogs].sort((a, b) => b.sequence_num - a.sequence_num);
  const filteredAuditLogs = sortedAuditLogs.filter((log) => {
    if (filterKey === 'reports') return false;
    if (!q) return true;
    return (
      log.action.toLowerCase().includes(q) ||
      log.entity_type.toLowerCase().includes(q) ||
      log.changed_by.toLowerCase().includes(q) ||
      (log.tab_name ?? '').toLowerCase().includes(q)
    );
  });

  const filteredCompletedWeekends = [...completedWeekends]
    .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
    .filter((wk) => {
      if (filterKey === 'audit') return false;
      if (!q) return true;
      return (
        formatWeekendName(wk.startDate).toLowerCase().includes(q) ||
        (wk.venueName || '').toLowerCase().includes(q) ||
        (wk.venueAddress || '').toLowerCase().includes(q) ||
        (wk.startDate || '').toLowerCase().includes(q)
      );
    });

  const selectedAuditLog: AuditLogEntry | null =
    sortedAuditLogs.find((l) => l.id === selectedId) ?? sortedAuditLogs[0] ?? null;

  const selectedClaim =
    boardAccountClaims.find((c) => c.id === selectedId) ?? pendingClaims[0] ?? boardAccountClaims[0] ?? null;

  const selectedSafeguarding =
    safeguardingAudits.find((s) => s.id === selectedId) ?? safeguardingAudits[0] ?? null;

  const selectedLedger =
    filteredLedger.find((e) => e.id === selectedId) ?? filteredLedger[0] ?? null;

  return (
    <Dialog.Root open={Boolean(modalKey)} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-describedby={undefined}
          data-universal-modal="true"
          className={`fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-gray-200 bg-white font-sans font-normal text-[#1A1C1E] shadow-2xl flex flex-col ${
            isPortrait
              ? 'w-[calc(100vw-1rem)] sm:w-[calc(100vw-1.5rem)] max-w-lg max-h-[90svh]'
              : 'w-[92vw] max-w-5xl max-h-[88svh]'
          }`}
        >
          {/* Slim Sticky Header */}
          <header className="shrink-0 border-b border-gray-100 bg-[#FAF9F6] px-3.5 py-2 sm:px-6 sm:py-3.5 flex items-center justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className={`truncate text-xs font-semibold uppercase tracking-wide ${meta.accentText}`}>
                {meta.badge}
              </p>
              <Dialog.Title className="truncate text-base sm:text-xl font-medium lowercase text-[#1A1C1E]">
                {meta.title}
              </Dialog.Title>
              <p className="truncate text-xs sm:text-sm text-[#53565A]">{meta.subtitle}</p>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close modal"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white text-[#53565A] hover:bg-gray-50"
              >
                <X className="h-4 w-4" />
              </button>
            </Dialog.Close>
          </header>

          {/* Scrollable Body */}
          <div className="min-h-0 flex-1 overflow-x-clip overflow-y-auto overscroll-contain px-3.5 py-2.5 sm:px-6 sm:py-4 space-y-2.5 sm:space-y-4">
            {toastMsg && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="min-w-0 break-words">{toastMsg}</span>
              </div>
            )}

            {/* ============================================================== */}
            {/* MODAL 1: FAITHFUL STEWARDSHIP (Calm Teal #00A3AD)              */}
            {/* ============================================================== */}
            {modalKey === 'pillar4_faithful_stewardship' && (
              <>
                {!canSeeFinance ? (
                  <div className="rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-5 text-center space-y-2">
                    <Lock className="mx-auto h-7 w-7 text-[#007a82]" />
                    <p className="text-sm font-medium text-[#1A1C1E]">
                      Financial Vault Restricted
                    </p>
                    <p className="text-xs text-[#53565A]">
                      Treasury balances, Weekend reconciliations, and Scholarship Care Fund records are strictly visible only to Pillar 4 Finance and ZET leadership.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Top Stat Summary Strip (Single-Row 4-Card) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                      <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5 sm:p-3">
                        <p className="truncate text-xs font-medium text-[#007a82]">Balance</p>
                        <p className="truncate text-base sm:text-lg font-semibold tabular-nums text-[#1A1C1E]">
                          {formatPHP(treasuryBalance)}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                        <p className="truncate text-xs font-medium text-[#53565A]">Reconciled</p>
                        <p className="truncate text-base sm:text-lg font-semibold tabular-nums text-[#1A1C1E]">
                          {auditedReportsCount}/{Math.max(weekendFinancialReports.length, 1)}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5 sm:p-3">
                        <p className="truncate text-xs font-medium text-[#8C6400]">Care Fund</p>
                        <p className="truncate text-base sm:text-lg font-semibold tabular-nums text-[#1A1C1E]">
                          {formatPHP(careFundTotal)}
                        </p>
                      </div>
                      <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 sm:p-3">
                        <p className="truncate text-xs font-medium text-emerald-700">Audited</p>
                        <p className="truncate text-base sm:text-lg font-semibold tabular-nums text-emerald-900">
                          {monthlyReconciliations.length}m ✓
                        </p>
                      </div>
                    </div>

                    {/* Compact Single-Row Toolbar */}
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search ledger..."
                          className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs text-[#1A1C1E]"
                        />
                      </div>
                      <select
                        aria-label="Filter ledger"
                        value={filterKey}
                        onChange={(e) => setFilterKey(e.target.value)}
                        className="h-9 max-w-[96px] sm:max-w-none shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium text-[#1A1C1E]"
                      >
                        <option value="all">All</option>
                        <option value="income">Inflow</option>
                        <option value="expense">Outflow</option>
                        <option value="sponsorship">Care Fund</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => setShowNewTx((v) => !v)}
                        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#00A3AD] px-2.5 sm:px-3 text-xs font-medium text-white hover:bg-[#008991]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{isPortrait ? 'Add' : 'New Entry'}</span>
                      </button>
                    </div>

                    {showNewTx && (
                      <form
                        onSubmit={handleAddLedgerTx}
                        className="rounded-2xl border border-[#00A3AD]/35 bg-[#FAF9F6] p-3 space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                          <select
                            aria-label="Entry type"
                            value={txType}
                            onChange={(e) => setTxType(e.target.value as 'income' | 'expense')}
                            className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-2.5 text-xs"
                          >
                            <option value="income">Inflow (+)</option>
                            <option value="expense">Outflow (-)</option>
                          </select>
                          <select
                            aria-label="Category"
                            value={txCategory}
                            onChange={(e) => setTxCategory(e.target.value as TreasuryLedgerCategory)}
                            className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-2.5 text-xs"
                          >
                            <option value="pillar_1_weekend">Pillar 1 Weekend</option>
                            <option value="talk_12_sponsorship">Scholarship Care Fund</option>
                            <option value="pillar_4_admin">Pillar 4 Admin</option>
                            <option value="interdependence">Interdependence</option>
                          </select>
                          <select
                            aria-label="Payment method"
                            value={txMethod}
                            onChange={(e) =>
                              setTxMethod(e.target.value as TreasuryTransactionPaymentMethod)
                            }
                            className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-2.5 text-xs"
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
                            placeholder="Amount (₱)"
                            className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-3 text-xs tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col sm:flex-row gap-2">
                          <select
                            aria-label="Weekend reference"
                            value={txWeekendId}
                            onChange={(e) => setTxWeekendId(e.target.value)}
                            className="min-h-[44px] sm:w-48 rounded-xl border border-gray-200 bg-white px-2.5 text-xs"
                          >
                            <option value="">General Diocesan</option>
                            {weekends.map((w) => (
                              <option key={w.id} value={w.id}>
                                {formatWeekendName(w.startDate)}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            required
                            value={txDesc}
                            onChange={(e) => setTxDesc(e.target.value)}
                            placeholder="Description (e.g., St. Joseph Friary deposit)"
                            className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-gray-200 bg-white px-3 text-xs"
                          />
                          <button
                            type="submit"
                            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl bg-[#00A3AD] px-4 text-xs font-medium text-white"
                          >
                            <Check className="h-3.5 w-3.5" />
                            Save
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Main Split or Stacked Content */}
                    <div className={isPortrait ? 'space-y-2.5' : 'grid grid-cols-12 gap-5'}>
                      <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                        {filteredLedger.length === 0 ? (
                          <p className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-4 text-xs text-[#53565A]">
                            No matching ledger entries found.
                          </p>
                        ) : (
                          filteredLedger.slice(0, 12).map((entry) => {
                            const isSelected = selectedLedger?.id === entry.id;
                            return (
                              <button
                                key={entry.id}
                                type="button"
                                onClick={() => setSelectedId(entry.id)}
                                className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                                  isSelected && !isPortrait
                                    ? 'border-[#00A3AD] bg-[#F2FBFB]'
                                    : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-medium text-[#1A1C1E]">
                                      {entry.description}
                                    </p>
                                    <p className="truncate text-xs text-[#53565A]">
                                      {entry.recordedAt} · {entry.category.replace(/_/g, ' ')}
                                    </p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p
                                      className={`text-xs font-semibold tabular-nums ${
                                        entry.entryType === 'income'
                                          ? 'text-emerald-700'
                                          : 'text-[#CB333B]'
                                      }`}
                                    >
                                      {entry.entryType === 'income' ? '+' : '-'}
                                      {formatPHP(entry.amount)}
                                    </p>
                                    <span className="inline-block rounded-full bg-gray-100 px-2.5 py-1 text-xs text-[#53565A]">
                                      {entry.proofPurged ? 'Purged OK' : entry.paymentMethod ?? 'Recorded'}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            );
                          })
                        )}
                      </div>

                      {!isPortrait && (
                        <div className="col-span-5 space-y-3">
                          <div className="rounded-2xl border border-gray-200 bg-[#FAF9F6] p-4 space-y-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#007a82]">
                              Weekend Reconciliation &amp; Care Inspector
                            </p>
                            {selectedLedger ? (
                              <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-1.5 text-xs">
                                <p className="font-medium text-[#1A1C1E]">{selectedLedger.description}</p>
                                <p className="text-[#53565A]">
                                  Amount:{' '}
                                  <span className="font-semibold tabular-nums text-[#1A1C1E]">
                                    {formatPHP(selectedLedger.amount)}
                                  </span>
                                </p>
                                <p className="text-[#53565A]">
                                  Method: {selectedLedger.paymentMethod ?? 'manual'} · Ref:{' '}
                                  {selectedLedger.referenceNumber ?? 'N/A'}
                                </p>
                              </div>
                            ) : null}

                            <div className="space-y-2">
                              <p className="text-xs font-semibold text-[#53565A]">
                                Pillar 1 Fee Handoffs ({handoffList.length})
                              </p>
                              {handoffList.length === 0 ? (
                                <p className="text-xs text-[#53565A]">
                                  No active Weekend fee handoffs synced yet.
                                </p>
                              ) : (
                                handoffList.slice(0, 3).map((h) => (
                                  <div
                                    key={h.weekendId}
                                    className="rounded-xl border border-gray-200 bg-white p-2.5 text-xs flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <p className="truncate font-medium text-[#1A1C1E]">
                                        {h.activeRegistrationsCount} Couples · {h.assistanceFlaggedCount} Assisted
                                      </p>
                                      <p className="text-xs text-[#53565A]">
                                        {h.reservationPaidCount} Paid · {h.unpaidCount} Pending
                                      </p>
                                    </div>
                                    <span className="shrink-0 font-semibold tabular-nums text-[#007a82]">
                                      {formatPHP(h.reservationFeesCollectedPhp)}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}

            {/* ============================================================== */}
            {/* MODAL 2: QUIET SERVICE (Joyful Gold #F0B323)                   */}
            {/* ============================================================== */}
            {modalKey === 'pillar4_quiet_service' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#F0B323]/40 bg-[#FFFDF4] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#8C6400]">Notes</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {boardMeetings.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-amber-800">Requests</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {pendingClaims.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#53565A]">Outflows</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {canSeeFinance
                        ? formatPHP(
                            activeLedgerEntries
                              .filter((e) => e.entryType === 'expense')
                              .reduce((s, e) => s + e.amount, 0)
                          )
                        : 'Locked'}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-emerald-700">Done</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {actionItems.length > 0
                        ? `${Math.round(
                            (actionItems.filter((a) => a.completed).length / actionItems.length) * 100
                          )}%`
                        : '100%'}
                    </p>
                  </div>
                </div>

                {/* Single-Row Toolbar */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search requests / gathering notes..."
                      className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter gathering notes and requests"
                    value={filterKey}
                    onChange={(e) => setFilterKey(e.target.value)}
                    className="h-9 max-w-[96px] sm:max-w-none shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium"
                  >
                    <option value="all">All</option>
                    <option value="pending">Waiting</option>
                    <option value="minutes">Notes</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowNewAction((v) => !v)}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#F0B323] px-2.5 sm:px-3 text-xs font-medium text-[#1A1C1E] hover:bg-[#dfa419]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{isPortrait ? 'Add' : 'Add Step'}</span>
                  </button>
                </div>

                {showNewAction && (
                  <form
                    onSubmit={handleAddBoardAction}
                    className="rounded-2xl border border-[#F0B323]/40 bg-[#FFFDF4] p-3 flex flex-col sm:flex-row gap-2"
                  >
                    <input
                      type="text"
                      required
                      value={newActionDesc}
                      onChange={(e) => setNewActionDesc(e.target.value)}
                      placeholder="New Secretariat action item or minutes note..."
                      className="min-h-[44px] flex-1 min-w-0 rounded-xl border border-gray-200 bg-white px-3 text-xs"
                    />
                    <select
                      aria-label="Owner pillar"
                      value={newActionOwner}
                      onChange={(e) => setNewActionOwner(e.target.value)}
                      className="min-h-[44px] rounded-xl border border-gray-200 bg-white px-2.5 text-xs"
                    >
                      <option value="Pillar 4: Structure">Pillar 4: Structure</option>
                      <option value="Pillar 1: The Weekend">Pillar 1: Weekend</option>
                      <option value="Pillar 2: Teams">Pillar 2: Teams</option>
                      <option value="Pillar 3: Community">Pillar 3: Community</option>
                      <option value="ZET">ZET</option>
                    </select>
                    <button
                      type="submit"
                      className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#1A1C1E] px-4 text-xs font-medium text-white"
                    >
                      Add
                    </button>
                  </form>
                )}

                <div className={isPortrait ? 'space-y-2.5' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredClaims.map((claim) => (
                      <div
                        key={claim.id}
                        onClick={() => setSelectedId(claim.id)}
                        className="cursor-pointer rounded-xl border border-gray-200 bg-white p-3 hover:bg-[#FAF9F6] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#1A1C1E]">
                            {formatCoupleName(claim.applicantName)}
                          </p>
                          <p className="truncate text-xs text-[#53565A]">
                            {claim.claimedRole.replace(/_/g, ' ')} · {claim.homeParish}
                          </p>
                        </div>
                        <div className="shrink-0 flex items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              claim.status === 'pending'
                                ? 'bg-amber-50 text-amber-800'
                                : claim.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-red-50 text-[#CB333B]'
                            }`}
                          >
                            {claim.status}
                          </span>
                        </div>
                      </div>
                    ))}

                    {filteredMeetings.map((meeting) => (
                      <div
                        key={meeting.id}
                        className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-medium text-[#1A1C1E]">
                            {meeting.title}
                          </p>
                          <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-[#53565A] border border-gray-200">
                            {meeting.meetingDate}
                          </span>
                        </div>
                        <p className="text-xs text-[#53565A] line-clamp-2">{meeting.agenda}</p>
                      </div>
                    ))}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 space-y-3">
                      <div className="rounded-2xl border border-gray-200 bg-[#FAF9F6] p-4 space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#8C6400]">
                          Requests for Review &amp; Next Steps
                        </p>
                        {selectedClaim ? (
                          <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-2 text-xs">
                            <p className="font-medium text-[#1A1C1E]">
                              {formatCoupleName(selectedClaim.applicantName)}
                            </p>
                            <p className="text-[#53565A]">{selectedClaim.justification}</p>
                            {selectedClaim.status === 'pending' && (
                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    reviewBoardAccountClaim(
                                      selectedClaim.id,
                                      'approved',
                                      'Verified in Accountable Leadership',
                                      actorLabel
                                    );
                                    notify('Request approved.');
                                  }}
                                  className="min-h-[36px] flex-1 cursor-pointer rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    reviewBoardAccountClaim(
                                      selectedClaim.id,
                                      'rejected',
                                      'Returned for verification',
                                      actorLabel
                                    );
                                    notify('Request returned.');
                                  }}
                                  className="min-h-[36px] flex-1 cursor-pointer rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-[#53565A]"
                                >
                                  Return
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-xs text-[#53565A]">No requests selected.</p>
                        )}

                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold text-[#53565A]">
                            Shared Next Steps ({actionItems.length})
                          </p>
                          {actionItems.slice(0, 4).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                toggleActionItem(item.id);
                                void savePillar4Document('secretariatMinutes', `action-${item.id}`, {
                                  meetingId: item.meetingId,
                                  meetingDate: item.dueDate,
                                  description: item.description,
                                  ownerPillar: item.ownerPillar,
                                  dueDate: item.dueDate,
                                  completed: !item.completed,
                                  recordKind: 'action_item',
                                });
                              }}
                              className="w-full text-left rounded-xl border border-gray-200 bg-white p-2.5 text-xs flex items-start gap-2 cursor-pointer hover:bg-gray-50"
                            >
                              <CheckCircle2
                                className={`h-4 w-4 shrink-0 mt-0.5 ${
                                  item.completed ? 'text-emerald-600' : 'text-gray-300'
                                }`}
                              />
                              <span
                                className={`min-w-0 break-words ${
                                  item.completed ? 'line-through text-[#53565A]' : 'text-[#1A1C1E]'
                                }`}
                              >
                                {item.description}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ============================================================== */}
            {/* MODAL 3: SACRED TRUST (Coral-Rose #E06D5E)                     */}
            {/* ============================================================== */}
            {modalKey === 'pillar4_sacred_trust' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#E06D5E]/35 bg-[#FFF6F5] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#B54638]">Cleared</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {compliantSafeguarding}/{safeguardingAudits.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/70 p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-emerald-700">Safe Env</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">{safeEnvPct}%</p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#007a82]">RA 10173</p>
                    <p className="truncate text-base sm:text-lg font-semibold">Active ✓</p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#53565A]">Invites</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {(pillarInvitations ?? []).filter((i) => i.status === 'pending').length}
                    </p>
                  </div>
                </div>

                {/* Single-Row Toolbar */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search compliance..."
                      className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter compliance"
                    value={filterKey}
                    onChange={(e) => setFilterKey(e.target.value)}
                    className="h-9 max-w-[112px] sm:max-w-none shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium"
                  >
                    <option value="all">All</option>
                    <option value="pending">Needs Check</option>
                    <option value="compliant">Cleared</option>
                  </select>
                </div>

                <div className={isPortrait ? 'space-y-2.5' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filteredSafeguarding.map((item) => (
                      <div
                        key={item.id}
                        onClick={() => setSelectedId(item.id)}
                        className="cursor-pointer rounded-xl border border-gray-200 bg-white p-3 hover:bg-[#FAF9F6] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium text-[#1A1C1E]">
                            {item.checklistItem}
                          </p>
                          <p className="truncate text-xs text-[#53565A]">
                            {item.standardRef} · {item.venueName}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleAuditCompliance(item.id, actorLabel);
                            void savePillar4Document('governanceCompliance', item.id, {
                              isCompliant: !item.isCompliant,
                              verifiedBy: actorLabel,
                              nextReviewDate: new Date().toISOString().slice(0, 10),
                              recordKind: 'safeguarding_audit',
                            });
                            notify('Safeguarding verification updated.');
                          }}
                          className={`min-h-[36px] shrink-0 cursor-pointer rounded-full px-3 text-xs font-semibold ${
                            item.isCompliant
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {item.isCompliant ? 'Cleared ✓' : 'Mark Clear'}
                        </button>
                      </div>
                    ))}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 space-y-3">
                      <div className="rounded-2xl border border-gray-200 bg-[#FAF9F6] p-4 space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#B54638]">
                          Clearance &amp; RA 10173 Policy Panel
                        </p>
                        {selectedSafeguarding && (
                          <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-1.5 text-xs">
                            <p className="font-medium text-[#1A1C1E]">
                              {selectedSafeguarding.checklistItem}
                            </p>
                            <p className="text-[#53565A]">
                              Standard: {selectedSafeguarding.standardRef}
                            </p>
                            <p className="text-[#53565A]">
                              Verified By: {selectedSafeguarding.verifiedBy || 'Pending Review'}
                            </p>
                          </div>
                        )}
                        <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-1.5 text-xs">
                          <p className="font-medium text-[#1A1C1E] flex items-center gap-1.5">
                            <ShieldAlert className="h-3.5 w-3.5 text-[#E06D5E]" />
                            RA 10173 &amp; Safe Environment Shield
                          </p>
                          <p className="text-xs text-[#53565A]">
                            Encrypted safeguarding logs: {safeguardingIncidents.length} sealed record(s) (payloads restricted to ZET).
                          </p>
                        </div>
                        <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-1 text-xs">
                          <p className="font-medium text-[#1A1C1E] flex items-center gap-1.5">
                            <UserCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
                            7-Day Role Appointments
                          </p>
                          {(pillarInvitations ?? []).slice(0, 3).map((inv) => (
                            <p key={inv.id} className="truncate text-xs text-[#53565A]">
                              {formatCoupleName(inv.inviteeName)} · {inv.assignedRole} ({inv.status})
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* ============================================================== */}
            {/* MODAL 4: LIVING RECORD (Passionate Red #CB333B)                */}
            {/* ============================================================== */}
            {modalKey === 'pillar4_living_record' && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 keep-cols">
                  <div className="min-w-0 rounded-xl border border-[#CB333B]/30 bg-[#FFF5F5] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#CB333B]">Logs</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {auditLogs.length}
                    </p>
                  </div>
                  <div
                    className={`min-w-0 rounded-xl border p-1.5 sm:p-2.5 ${
                      chainVerification.isIntact
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-red-300 bg-red-50'
                    }`}
                  >
                    <p className="truncate text-xs font-medium text-[#53565A]">SHA-256</p>
                    <p className="truncate text-base sm:text-lg font-semibold">
                      {chainVerification.isIntact ? 'Intact ✓' : 'Alert'}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#53565A]">Archives</p>
                    <p className="truncate text-base sm:text-lg font-semibold tabular-nums">
                      {archivedAdminReports.length + completedWeekends.length}
                    </p>
                  </div>
                  <div className="min-w-0 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 sm:p-3">
                    <p className="truncate text-xs font-medium text-[#53565A]">Ledger</p>
                    <p className="truncate text-xs sm:text-sm font-semibold">Locked</p>
                  </div>
                </div>

                {/* Single-Row Toolbar */}
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search logs / archives..."
                      className="h-9 w-full min-w-0 rounded-xl border border-gray-200 bg-white pl-8 pr-2.5 text-xs"
                    />
                  </div>
                  <select
                    aria-label="Filter records"
                    value={filterKey}
                    onChange={(e) => setFilterKey(e.target.value)}
                    className="h-9 max-w-[112px] sm:max-w-none shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-xs font-medium"
                  >
                    <option value="all">All Logs</option>
                    <option value="audit">Audit Only</option>
                    <option value="reports">WE Archives</option>
                  </select>
                </div>

                <div className={isPortrait ? 'space-y-2.5' : 'grid grid-cols-12 gap-5'}>
                  <div className={isPortrait ? 'space-y-2' : 'col-span-7 space-y-2'}>
                    {filterKey !== 'reports' &&
                      filteredAuditLogs.slice(0, 12).map((log) => (
                        <button
                          key={log.id}
                          type="button"
                          onClick={() => setSelectedId(log.id)}
                          className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                            selectedAuditLog?.id === log.id && !isPortrait
                              ? 'border-[#CB333B] bg-[#FFF5F5]'
                              : 'border-gray-200 bg-white hover:bg-[#FAF9F6]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate text-xs font-medium text-[#1A1C1E]">
                                #{log.sequence_num} · {log.action} · {log.entity_type}
                              </p>
                              <p className="truncate text-xs text-[#53565A]">
                                {formatCoupleName(log.changed_by)} ·{' '}
                                <span className="font-mono">
                                  {log.record_hash.slice(0, 8)}…{log.record_hash.slice(-4)}
                                </span>
                              </p>
                            </div>
                            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              Verified
                            </span>
                          </div>
                        </button>
                      ))}

                    {filterKey !== 'audit' &&
                      archivedAdminReports.map((rep) => {
                        const matchedWk = weekends.find((w) => w.id === rep.weekendId);
                        const repMapsUrl = matchedWk
                          ? resolveWeekendVenueMapsUrl(matchedWk.venueName, matchedWk.venueMapsUrl)
                          : '';
                        return (
                          <div
                            key={rep.id}
                            className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="truncate text-xs font-medium text-[#1A1C1E]">
                                Admin Report · {rep.weekendScheduleLabel}
                              </p>
                              <p className="truncate text-xs text-[#53565A]">
                                Compiled by {formatCoupleName(rep.adminTeamName)}
                                {matchedWk?.venueName ? ` · ${matchedWk.venueName}` : ''}
                              </p>
                              {repMapsUrl && (
                                <a
                                  href={repMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#007a82] hover:text-[#CB333B] hover:underline"
                                >
                                  <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                                  <span>View on Google Maps</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </a>
                              )}
                            </div>
                            <span className="shrink-0 rounded-full bg-[#CB333B]/10 px-2.5 py-1 text-xs font-semibold text-[#CB333B]">
                              Archived
                            </span>
                          </div>
                        );
                      })}

                    {filterKey !== 'audit' &&
                      filteredCompletedWeekends.map((wk) => {
                        const wkMapsUrl = resolveWeekendVenueMapsUrl(wk.venueName, wk.venueMapsUrl);
                        return (
                          <div
                            key={wk.id}
                            className="rounded-xl border border-gray-200 bg-white p-3 flex items-start justify-between gap-2"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <p className="truncate text-xs font-medium text-[#1A1C1E]">
                                Weekend Archive · {formatWeekendName(wk.startDate)}
                              </p>
                              <p className="truncate text-xs text-[#53565A]">
                                {wk.venueName || 'Venue Recorded'}
                                {wk.startDate ? ` · ${wk.startDate}` : ''}
                              </p>
                              {wkMapsUrl && (
                                <a
                                  href={wkMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#007a82] hover:text-[#CB333B] hover:underline"
                                >
                                  <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                                  <span>View on Google Maps</span>
                                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                </a>
                              )}
                            </div>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#53565A]">
                              Completed
                            </span>
                          </div>
                        );
                      })}

                    {filteredAuditLogs.length === 0 &&
                      archivedAdminReports.length === 0 &&
                      filteredCompletedWeekends.length === 0 && (
                        <p className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-4 text-xs text-[#53565A]">
                          Tamper-evident audit chain is active. Recorded mutations and archived Weekend reports appear here automatically.
                        </p>
                      )}
                  </div>

                  {!isPortrait && (
                    <div className="col-span-5 space-y-3">
                      <div className="rounded-2xl border border-gray-200 bg-[#FAF9F6] p-4 space-y-3">
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#CB333B]">
                          SHA-256 Hash Chain Verifier
                        </p>
                        <div
                          className={`rounded-xl border p-3 text-xs space-y-1 ${
                            chainVerification.isIntact
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                              : 'border-red-200 bg-red-50 text-red-900'
                          }`}
                        >
                          <p className="font-semibold flex items-center gap-1.5">
                            <ShieldCheck className="h-4 w-4" />
                            {chainVerification.isIntact
                              ? 'Chain Integrity Verified'
                              : 'Chain Discrepancy Detected'}
                          </p>
                          <p className="text-xs">{chainVerification.reason}</p>
                          {verifiedPulseAt && (
                            <p className="text-xs opacity-80">Last checked: {verifiedPulseAt}</p>
                          )}
                        </div>
                        {selectedAuditLog && (
                          <div className="rounded-xl border border-gray-200 bg-white p-3 space-y-1 text-xs">
                            <p className="font-medium text-[#1A1C1E]">
                              Record #{selectedAuditLog.sequence_num} ({selectedAuditLog.action})
                            </p>
                            <p className="text-xs text-[#53565A]">
                              Actor: {formatCoupleName(selectedAuditLog.changed_by)}
                            </p>
                            <p className="text-xs font-mono text-[#53565A] break-all">
                              Hash: {selectedAuditLog.record_hash}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Sticky Action Footer (Balanced Single Row + Safe Bottom Inset) */}
          <footer className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-3.5 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-2.5">
            {modalKey === 'pillar4_faithful_stewardship' && (
              <div className={`grid gap-1.5 keep-cols ${canSeeFinance ? 'grid-cols-2' : 'grid-cols-1'} sm:flex sm:items-center sm:justify-between sm:gap-2`}>
                <Link
                  href="/structure"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[#1A1C1E] hover:bg-gray-50"
                >
                  <FileText className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                  <span className="truncate">Financial Report</span>
                </Link>
                {canSeeFinance && (
                  <button
                    type="button"
                    onClick={() => {
                      downloadCsv(
                        'wwme-dop-ledger.csv',
                        [
                          ['Date', 'Type', 'Category', 'Description', 'Amount'],
                          ...activeLedgerEntries.map((e) => [
                            e.recordedAt,
                            e.entryType,
                            e.category,
                            e.description,
                            String(e.amount),
                          ]),
                        ]
                      );
                      notify('Ledger exported to CSV.');
                    }}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#00A3AD] px-2.5 sm:px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#008991]"
                  >
                    <Download className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">Ledger Export</span>
                  </button>
                )}
              </div>
            )}

            {modalKey === 'pillar4_quiet_service' && (
              <div className="grid grid-cols-2 gap-1.5 keep-cols sm:flex sm:items-center sm:justify-between sm:gap-2">
                <Link
                  href="/structure"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[#1A1C1E] hover:bg-gray-50"
                >
                  <ClipboardCheck className="h-3.5 w-3.5 shrink-0 text-[#8C6400]" />
                  <span className="truncate">Secretariat</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setShowNewAction(true)}
                  className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#F0B323] px-2.5 sm:px-4 text-xs sm:text-sm font-medium text-[#1A1C1E] hover:bg-[#dfa419]"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Log Action</span>
                </button>
              </div>
            )}

            {modalKey === 'pillar4_sacred_trust' && (
              <div className="grid grid-cols-2 gap-1.5 keep-cols sm:flex sm:items-center sm:justify-between sm:gap-2">
                <Link
                  href="/structure"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 sm:px-3 text-xs sm:text-sm font-medium text-[#1A1C1E] hover:bg-gray-50"
                >
                  <FileCheck2 className="h-3.5 w-3.5 shrink-0 text-[#E06D5E]" />
                  <span className="truncate">View Bylaws</span>
                </Link>
                <button
                  type="button"
                  onClick={() => notify(`RA 10173 & Safe Environment check: ${safeEnvPct}% cleared.`)}
                  className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#E06D5E] px-2.5 sm:px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#cc5b4c]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Safe Env Audit</span>
                </button>
              </div>
            )}

            {modalKey === 'pillar4_living_record' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setVerifiedPulseAt(new Date().toLocaleTimeString());
                    notify(chainVerification.reason);
                  }}
                  className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2 sm:px-3 text-xs sm:text-sm font-medium text-[#1A1C1E] hover:bg-gray-50"
                >
                  <History className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                  <span className="truncate">Verify</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadCsv(
                      'wwme-dop-audit-log.csv',
                      [
                        ['Seq', 'Action', 'Entity', 'Actor', 'Timestamp', 'RecordHash'],
                        ...sortedAuditLogs.map((l) => [
                          String(l.sequence_num),
                          l.action,
                          l.entity_type,
                          l.changed_by,
                          l.changed_at,
                          l.record_hash,
                        ]),
                      ]
                    );
                    notify('Audit log exported.');
                  }}
                  className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-gray-200 bg-white px-2 sm:px-3 text-xs sm:text-sm font-medium text-[#1A1C1E] hover:bg-gray-50"
                >
                  <Download className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Export</span>
                </button>
                <Link
                  href="/audit-log"
                  onClick={onClose}
                  className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1 rounded-xl bg-[#CB333B] px-2 sm:px-4 text-xs sm:text-sm font-medium text-white hover:bg-[#b02a31]"
                >
                  <Archive className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Archive</span>
                </Link>
              </div>
            )}
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
