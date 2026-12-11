'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Check,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  Landmark,
  Lock,
  Pencil,
  Plus,
  Printer,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { UniversalCardModal } from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { filterWeekendGiftsForRole } from '@/lib/sustain-weekend-sync';
import { auth } from '@/lib/firebase';
import { cn, formatPHP } from '@/lib/utils';
import type {
  FinanceAnnualBudgetLine,
  FinanceComplianceAuthority,
  FinanceSpecialFundingKind,
  Talk12OfferingKind,
  WeekendLedgerEntry,
} from '@/types/communio';

interface FinanceStewardshipWorkspaceProps {
  onNotify?: (msg: string) => void;
}

interface AuditVerifyState {
  status: 'idle' | 'verifying' | 'valid' | 'tampered' | 'error';
  message: string;
}

export function FinanceStewardshipWorkspace({
  onNotify,
}: FinanceStewardshipWorkspaceProps) {
  const { role, profile, canEditStructurePortfolio } = usePermissions();
  const canEditFinance = canEditStructurePortfolio('finance');

  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const addLedgerEntry = useCommunioStore((s) => s.addLedgerEntry);
  const updateLedgerEntry = useCommunioStore((s) => s.updateLedgerEntry);
  const financeAnnualBudget = useCommunioStore((s) => s.financeAnnualBudget);
  const updateFinanceBudgetLine = useCommunioStore((s) => s.updateFinanceBudgetLine);
  const financeSpecialFunding = useCommunioStore((s) => s.financeSpecialFunding);
  const addFinanceSpecialFunding = useCommunioStore((s) => s.addFinanceSpecialFunding);
  const updateFinanceSpecialFunding = useCommunioStore(
    (s) => s.updateFinanceSpecialFunding
  );
  const financeCheckbook = useCommunioStore((s) => s.financeCheckbook);
  const updateFinanceCheckbook = useCommunioStore((s) => s.updateFinanceCheckbook);
  const financeTalk12Offerings = useCommunioStore((s) => s.financeTalk12Offerings);
  const addFinanceTalk12Offering = useCommunioStore((s) => s.addFinanceTalk12Offering);
  const toggleFinanceTalk12Status = useCommunioStore((s) => s.toggleFinanceTalk12Status);
  const financeComplianceFilings = useCommunioStore((s) => s.financeComplianceFilings);
  const cycleFinanceComplianceStatus = useCommunioStore(
    (s) => s.cycleFinanceComplianceStatus
  );
  const addFinanceComplianceFiling = useCommunioStore(
    (s) => s.addFinanceComplianceFiling
  );
  const financeTransmissionBundle = useCommunioStore(
    (s) => s.financeTransmissionBundle
  );
  const toggleFinanceTransmissionItem = useCommunioStore(
    (s) => s.toggleFinanceTransmissionItem
  );
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendGifts = useCommunioStore((s) => s.weekendGifts);
  const weekendAnonymousGiftSummaries = useCommunioStore(
    (s) => s.weekendAnonymousGiftSummaries
  );
  const auditLogs = useCommunioStore((s) => s.auditLogs);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);

  // Widget 1: Ledger & Annual Budget state
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [editingLedgerId, setEditingLedgerId] = useState<string | null>(null);
  const [ledDesc, setLedDesc] = useState('');
  const [ledAmount, setLedAmount] = useState('');
  const [ledType, setLedType] = useState<'income' | 'expense'>('income');
  const [ledCategory, setLedCategory] =
    useState<WeekendLedgerEntry['category']>('love_offering');
  const [ledDate, setLedDate] = useState(() => new Date().toISOString().slice(0, 10));

  const [checkbookModalOpen, setCheckbookModalOpen] = useState(false);
  const [cbBankLabel, setCbBankLabel] = useState(financeCheckbook.bankAccountLabel);
  const [cbOpening, setCbOpening] = useState(String(financeCheckbook.openingBankBalancePhp));
  const [cbOutstanding, setCbOutstanding] = useState(
    String(financeCheckbook.outstandingChecksPhp)
  );
  const [cbDate, setCbDate] = useState(financeCheckbook.lastReconciledDate);

  const [editingBudgetLine, setEditingBudgetLine] =
    useState<FinanceAnnualBudgetLine | null>(null);
  const [bAllocated, setBAllocated] = useState('');
  const [bActual, setBActual] = useState('');
  const [bNotes, setBNotes] = useState('');

  const [specialModalOpen, setSpecialModalOpen] = useState(false);
  const [sfKind, setSfKind] = useState<FinanceSpecialFundingKind>('deeper_pro_rata');
  const [sfTitle, setSfTitle] = useState('');
  const [sfPartner, setSfPartner] = useState('');
  const [sfSharePct, setSfSharePct] = useState('');
  const [sfTarget, setSfTarget] = useState('');
  const [sfReceived, setSfReceived] = useState('');
  const [sfNotes, setSfNotes] = useState('');

  const [auditVerify, setAuditVerify] = useState<AuditVerifyState>({
    status: 'idle',
    message: '',
  });

  // Widget 2: Talk 12 Ongoing Love Offerings & Pledges state
  const [talk12ModalOpen, setTalk12ModalOpen] = useState(false);
  const [t12Kind, setT12Kind] = useState<Talk12OfferingKind>('love_offering');
  const [t12Donor, setT12Donor] = useState('');
  const [t12Amount, setT12Amount] = useState('');
  const [t12Date, setT12Date] = useState(() => new Date().toISOString().slice(0, 10));
  const [t12Status, setT12Status] = useState<'pledged' | 'fulfilled'>('fulfilled');
  const [t12WeekendId, setT12WeekendId] = useState('');
  const [t12Notes, setT12Notes] = useState('');

  // Widget 3: Civil, Canonical & Leadership Transmission state
  const [filingModalOpen, setFilingModalOpen] = useState(false);
  const [filTitle, setFilTitle] = useState('');
  const [filAuthority, setFilAuthority] =
    useState<FinanceComplianceAuthority>('zone_board');
  const [filDueDate, setFilDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [filNotes, setFilNotes] = useState('');

  // Computed Treasury Metrics
  const treasuryStats = useMemo(() => {
    const totalIncome = ledgerEntries
      .filter((e) => e.entryType === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    const totalExpense = ledgerEntries
      .filter((e) => e.entryType === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    const netLedgerBalance = totalIncome - totalExpense;
    const reconciledBankBalance =
      financeCheckbook.openingBankBalancePhp +
      netLedgerBalance -
      financeCheckbook.outstandingChecksPhp;

    const totalBudgetAllocated = financeAnnualBudget.reduce(
      (sum, b) => sum + b.allocatedPhp,
      0
    );
    const totalBudgetActual = financeAnnualBudget.reduce(
      (sum, b) => sum + b.actualSpentPhp,
      0
    );
    const budgetPercent =
      totalBudgetAllocated > 0
        ? Math.round((totalBudgetActual / totalBudgetAllocated) * 100)
        : 0;
    return {
      totalIncome,
      totalExpense,
      netLedgerBalance,
      reconciledBankBalance,
      totalBudgetAllocated,
      totalBudgetActual,
      budgetPercent,
    };
  }, [ledgerEntries, financeCheckbook, financeAnnualBudget]);

  const filteredLedgerEntries = useMemo(() => {
    if (ledgerFilter === 'all') return ledgerEntries;
    return ledgerEntries.filter((e) => e.entryType === ledgerFilter);
  }, [ledgerEntries, ledgerFilter]);

  // Strict ZET-only anonymous gift filter:
  // Finance sees ONLY named gifts + unattributed ZET-confirmed anonymous gift summaries.
  const visibleNamedGifts = useMemo(
    () =>
      filterWeekendGiftsForRole(weekendGifts, role, claimedProfileId ?? undefined).filter(
        (g) => !g.isAnonymous
      ),
    [weekendGifts, role, claimedProfileId]
  );

  const talk12Stats = useMemo(() => {
    const fulfilledTalk12 = financeTalk12Offerings
      .filter((o) => o.status === 'fulfilled')
      .reduce((sum, o) => sum + o.amountPhp, 0);
    const pledgedTalk12 = financeTalk12Offerings
      .filter((o) => o.status === 'pledged')
      .reduce((sum, o) => sum + o.amountPhp, 0);
    const anonConfirmedPhp = weekendAnonymousGiftSummaries.reduce(
      (sum, s) => sum + (s.estimatedAmountPhp ?? 0),
      0
    );
    const namedConfirmedPhp = visibleNamedGifts
      .filter((g) => g.status === 'confirmed')
      .reduce((sum, g) => sum + (g.estimatedAmountPhp ?? 0), 0);
    return {
      fulfilledTalk12,
      pledgedTalk12,
      anonConfirmedPhp,
      namedConfirmedPhp,
      totalActiveSupport: fulfilledTalk12 + anonConfirmedPhp + namedConfirmedPhp,
    };
  }, [financeTalk12Offerings, weekendAnonymousGiftSummaries, visibleNamedGifts]);

  const transmissionDoneCount = financeTransmissionBundle.filter((i) => i.completed).length;
  const filingsCurrentCount = financeComplianceFilings.filter(
    (f) => f.status === 'current'
  ).length;

  // --- Handlers ---
  const openAddLedger = () => {
    setEditingLedgerId(null);
    setLedDesc('');
    setLedAmount('');
    setLedType('income');
    setLedCategory('love_offering');
    setLedDate(new Date().toISOString().slice(0, 10));
    setLedgerModalOpen(true);
  };

  const openEditLedger = (entry: WeekendLedgerEntry) => {
    setEditingLedgerId(entry.id);
    setLedDesc(entry.description);
    setLedAmount(String(entry.amount));
    setLedType(entry.entryType);
    setLedCategory(entry.category);
    setLedDate(entry.recordedAt);
    setLedgerModalOpen(true);
  };

  const handleSaveLedger = (e: FormEvent) => {
    e.preventDefault();
    const numeric = Number(ledAmount);
    if (!ledDesc.trim() || !Number.isFinite(numeric) || numeric <= 0) return;

    if (editingLedgerId) {
      updateLedgerEntry(editingLedgerId, {
        description: ledDesc.trim(),
        amount: Math.round(numeric),
        entryType: ledType,
        category: ledCategory,
        recordedAt: ledDate,
      });
      onNotify?.('Treasury ledger entry updated and logged to audit trail.');
    } else {
      addLedgerEntry({
        weekendId: weekends[0]?.id ?? 'wknd-oct-26',
        description: ledDesc.trim(),
        amount: Math.round(numeric),
        entryType: ledType,
        category: ledCategory,
        recordedAt: ledDate,
      });
      onNotify?.('New Treasury ledger entry recorded and chained to audit trail.');
    }
    setLedgerModalOpen(false);
  };

  const handleSaveCheckbook = (e: FormEvent) => {
    e.preventDefault();
    const openVal = Number(cbOpening);
    const outVal = Number(cbOutstanding);
    if (!Number.isFinite(openVal) || openVal < 0 || !Number.isFinite(outVal) || outVal < 0) {
      return;
    }
    updateFinanceCheckbook({
      bankAccountLabel: cbBankLabel.trim() || financeCheckbook.bankAccountLabel,
      openingBankBalancePhp: Math.round(openVal),
      outstandingChecksPhp: Math.round(outVal),
      lastReconciledDate: cbDate || new Date().toISOString().slice(0, 10),
      lastReconciledBy: profile?.coupleNickname || 'Pillar 4 Finance Couple',
    });
    setCheckbookModalOpen(false);
    onNotify?.('Checkbook reconciliation updated and recorded in audit trail.');
  };

  const handleSaveBudgetLine = (e: FormEvent) => {
    e.preventDefault();
    if (!editingBudgetLine) return;
    const alloc = Number(bAllocated);
    const act = Number(bActual);
    if (!Number.isFinite(alloc) || alloc < 0 || !Number.isFinite(act) || act < 0) return;
    updateFinanceBudgetLine(editingBudgetLine.id, {
      allocatedPhp: Math.round(alloc),
      actualSpentPhp: Math.round(act),
      notes: bNotes.trim(),
    });
    setEditingBudgetLine(null);
    onNotify?.(`Updated annual budget for ${editingBudgetLine.pillarLabel}.`);
  };

  const handleAddSpecialFunding = (e: FormEvent) => {
    e.preventDefault();
    const targetVal = Number(sfTarget);
    const recVal = Number(sfReceived || '0');
    if (!sfTitle.trim() || !Number.isFinite(targetVal) || targetVal <= 0) return;
    const pct = sfSharePct.trim() ? Number(sfSharePct) : undefined;
    addFinanceSpecialFunding({
      kind: sfKind,
      title: sfTitle.trim(),
      partnerZonesOrSponsor: sfPartner.trim() || 'Diocese of Parañaque Zone Board',
      proRataSharePercent:
        pct !== undefined && Number.isFinite(pct) && pct > 0 && pct <= 100
          ? Math.round(pct)
          : undefined,
      targetOrSharePhp: Math.round(targetVal),
      receivedOrSettledPhp: Number.isFinite(recVal) && recVal >= 0 ? Math.round(recVal) : 0,
      status: recVal >= targetVal ? 'settled' : 'active',
      approvedByZetOrBoard: true,
      referenceDate: new Date().toISOString().slice(0, 10),
      notes: sfNotes.trim() || undefined,
    });
    setSfTitle('');
    setSfPartner('');
    setSfSharePct('');
    setSfTarget('');
    setSfReceived('');
    setSfNotes('');
    setSpecialModalOpen(false);
    onNotify?.('Special funding / pro-rata cost-sharing record added.');
  };

  const handleAddTalk12 = (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(t12Amount);
    if (!t12Donor.trim() || !Number.isFinite(amt) || amt <= 0) return;
    addFinanceTalk12Offering({
      weekendId: t12WeekendId || undefined,
      kind: t12Kind,
      donorLabel: t12Donor.trim(),
      amountPhp: Math.round(amt),
      fulfillmentDate: t12Date,
      status: t12Status,
      notes: t12Notes.trim() || undefined,
    });
    setT12Donor('');
    setT12Amount('');
    setT12Notes('');
    setTalk12ModalOpen(false);
    onNotify?.('Talk 12 love offering / pledge logged for Finance tracking.');
  };

  const handleAddComplianceFiling = (e: FormEvent) => {
    e.preventDefault();
    if (!filTitle.trim()) return;
    const authorityMap: Record<
      FinanceComplianceAuthority,
      { label: string; step: 'Zone Board' | 'NET' | 'World Council' | 'Civil / Chancery' }
    > = {
      zone_board: { label: 'WWME DOP Zone Board', step: 'Zone Board' },
      national_net: { label: 'National Ecclesial Team (NET)', step: 'NET' },
      world_council: {
        label: 'Asian Secretariat · World Council Chain',
        step: 'World Council',
      },
      civil_sec: {
        label: 'Securities & Exchange Commission (Civil)',
        step: 'Civil / Chancery',
      },
      diocesan_chancery: {
        label: 'Diocese of Parañaque Chancery (Canonical)',
        step: 'Civil / Chancery',
      },
    };
    const meta = authorityMap[filAuthority];
    addFinanceComplianceFiling({
      title: filTitle.trim(),
      authority: filAuthority,
      authorityLabel: meta.label,
      reportingChainStep: meta.step,
      dueDate: filDueDate,
      status: 'scheduled',
      notes: filNotes.trim() || undefined,
    });
    setFilTitle('');
    setFilNotes('');
    setFilingModalOpen(false);
    onNotify?.('Compliance filing added to reporting schedule.');
  };

  const handleVerifyAuditChain = async () => {
    setAuditVerify({ status: 'verifying', message: 'Verifying SHA-256 chain on server…' });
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
        setAuditVerify({
          status: 'error',
          message: data.error || 'Could not verify audit chain (sign-in required).',
        });
        return;
      }
      if (data.valid) {
        setAuditVerify({
          status: 'valid',
          message: `All ${data.totalChecked ?? auditLogs.length} immutable SHA-256 audit records verified intact.`,
        });
        onNotify?.('SHA-256 financial audit chain verified intact.');
      } else {
        setAuditVerify({
          status: 'tampered',
          message: `Hash mismatch detected at sequence #${data.tamperedSequence ?? '?'}. Review Change History immediately.`,
        });
      }
    } catch {
      setAuditVerify({
        status: 'error',
        message: 'Network error while contacting /api/audit/verify.',
      });
    }
  };

  const specialKindLabel = (kind: FinanceSpecialFundingKind) => {
    if (kind === 'deeper_pro_rata') return 'Deeper Pro-Rata';
    if (kind === 'interdependence') return 'Interdependence';
    return 'ZET Fundraising';
  };

  const talk12KindLabel = (kind: Talk12OfferingKind) => {
    if (kind === 'named_sponsorship') return 'Named Sponsorship';
    if (kind === 'ongoing_pledge') return 'Ongoing Pledge';
    return 'Talk 12 Love Offering';
  };

  return (
    <div id="portfolio-finance" className="space-y-6 min-w-0">
      {/* =====================================================================
          WIDGET 1: DIOCESAN TREASURY LEDGER & ANNUAL BUDGET
         ===================================================================== */}
      <AdaptiveWidgetCard
        title="diocesan treasury ledger & annual budget"
        category="Pillar 4 · Finance · Treasury & Annual Plan"
        subtitle="Chapter bank balance, checkbook reconciliation, 4-pillar budget, Deeper pro-rata & audit chain"
        icon={<Landmark className="h-5 w-5" />}
        iconContainerClass="bg-[#F0B323]/15 text-[#8A6200]"
        accent="gold"
        metrics={[
          {
            value: formatPHP(treasuryStats.reconciledBankBalance),
            label: 'Bank Balance',
            tone: 'emerald',
          },
          {
            value: `${treasuryStats.budgetPercent}%`,
            label: 'FY Budget Used',
            tone: 'gold',
          },
        ]}
        modalMaxWidthClass="sm:max-w-4xl"
      >
        {({ isInModal }) => (
          <div className={cn('space-y-5 min-w-0', !isInModal && 'p-4 sm:p-6')}>
            {!isInModal && (
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8A6200]">
                    Pillar 4 · Finance Stewardship
                  </p>
                  <h2 className="font-heading text-lg sm:text-xl font-medium lowercase text-[#53565A]">
                    diocesan treasury ledger &amp; annual budget
                  </h2>
                  <p className="text-xs text-[#53565A]/75">
                    Chapter cash &amp; bank balance, checkbook reconciliation, Pillars 1–4 budget vs. actuals, Deeper pro-rata cost-sharing, Interdependence, and ZET-approved fundraising.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 shrink-0">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {canEditFinance ? 'Finance Stewardship' : 'View Only'}
                </span>
              </div>
            )}

            {/* Row 1: Checkbook & Cash/Bank KPI Strip */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#F0B323]/40 bg-[#FFFDF7] p-3.5">
                <p className="text-[11px] font-medium text-[#8A6200]">
                  Reconciled Bank Balance
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-[#53565A] tabular-nums">
                  {formatPHP(treasuryStats.reconciledBankBalance)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70 truncate">
                  Reconciled {financeCheckbook.lastReconciledDate}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5">
                <p className="text-[11px] font-medium text-[#53565A]/75">
                  Ledger Inflows (YTD)
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-emerald-700 tabular-nums">
                  {formatPHP(treasuryStats.totalIncome)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70">
                  Includes audited Weekend postings
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5">
                <p className="text-[11px] font-medium text-[#53565A]/75">
                  Ledger Disbursements (YTD)
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-[#CB333B] tabular-nums">
                  {formatPHP(treasuryStats.totalExpense)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70 tabular-nums">
                  Outstanding checks: {formatPHP(financeCheckbook.outstandingChecksPhp)}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5">
                <p className="text-[11px] font-medium text-[#53565A]/75">
                  Annual Budget Actuals
                </p>
                <p className="mt-1 font-heading text-lg font-bold text-[#53565A] tabular-nums">
                  {formatPHP(treasuryStats.totalBudgetActual)}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70 tabular-nums">
                  of {formatPHP(treasuryStats.totalBudgetAllocated)} (4 Pillars)
                </p>
              </div>
            </div>

            {/* Action Toolbar: Add Entry, Checkbook Reconciliation, Verify Audit Chain */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-y border-gray-100 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'income', 'expense'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLedgerFilter(tab)}
                    className={cn(
                      'min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer capitalize',
                      ledgerFilter === tab
                        ? 'bg-[#53565A] text-white'
                        : 'bg-[#FAF9F6] text-[#53565A] hover:bg-gray-100'
                    )}
                  >
                    {tab === 'all' ? `All (${ledgerEntries.length})` : tab}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEditFinance && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCbBankLabel(financeCheckbook.bankAccountLabel);
                        setCbOpening(String(financeCheckbook.openingBankBalancePhp));
                        setCbOutstanding(String(financeCheckbook.outstandingChecksPhp));
                        setCbDate(financeCheckbook.lastReconciledDate);
                        setCheckbookModalOpen(true);
                      }}
                      className="min-h-[40px]"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      Reconcile Checkbook
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={openAddLedger}
                      className="min-h-[40px]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Ledger Entry
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleVerifyAuditChain()}
                  disabled={auditVerify.status === 'verifying'}
                  className="min-h-[40px]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
                  {auditVerify.status === 'verifying' ? 'Verifying…' : 'Verify Audit Chain'}
                </Button>
              </div>
            </div>

            {auditVerify.status !== 'idle' && (
              <div
                className={cn(
                  'flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium',
                  auditVerify.status === 'valid'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : auditVerify.status === 'tampered' || auditVerify.status === 'error'
                      ? 'border-red-200 bg-red-50 text-[#CB333B]'
                      : 'border-gray-200 bg-[#FAF9F6] text-[#53565A]'
                )}
              >
                <span>{auditVerify.message}</span>
                <Link href="/audit-log" className="underline font-semibold shrink-0">
                  Open Change History
                </Link>
              </div>
            )}

            {/* Ledger Table */}
            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="border-b border-gray-100 bg-[#FAF9F6] text-[11px] uppercase tracking-wide text-[#53565A]/75">
                  <tr>
                    <th className="px-3.5 py-2.5 font-semibold">Date</th>
                    <th className="px-3.5 py-2.5 font-semibold">Description &amp; Category</th>
                    <th className="px-3.5 py-2.5 font-semibold text-right">Amount</th>
                    {canEditFinance && (
                      <th className="px-3.5 py-2.5 font-semibold text-right">Edit</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredLedgerEntries.slice(0, 8).map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#FAF9F6]/60">
                      <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#53565A]/75 whitespace-nowrap">
                        {entry.recordedAt}
                      </td>
                      <td className="px-3.5 py-2.5">
                        <p className="font-medium text-[#53565A]">{entry.description}</p>
                        <p className="text-[11px] text-[#53565A]/65 capitalize">
                          {entry.category.replace('_', ' ')}
                          {entry.id.startsWith('led-wfr-') && (
                            <span className="ml-1.5 font-semibold text-emerald-700">
                              · Posted from Audited Weekend Report
                            </span>
                          )}
                        </p>
                      </td>
                      <td
                        className={cn(
                          'px-3.5 py-2.5 text-right font-semibold tabular-nums whitespace-nowrap',
                          entry.entryType === 'income'
                            ? 'text-emerald-700'
                            : 'text-[#CB333B]'
                        )}
                      >
                        {entry.entryType === 'income' ? '+' : '−'}
                        {formatPHP(entry.amount)}
                      </td>
                      {canEditFinance && (
                        <td className="px-3.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditLedger(entry)}
                            aria-label={`Edit ${entry.description}`}
                            className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#CB333B] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {filteredLedgerEntries.length === 0 && (
                    <tr>
                      <td
                        colSpan={canEditFinance ? 4 : 3}
                        className="px-4 py-6 text-center text-[#53565A]/70"
                      >
                        No ledger entries match this filter yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Row 2: Annual Budget vs. Actuals Across Pillars 1–4 */}
            <div className="space-y-2.5 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                  annual budget vs. actuals (pillars 1–4)
                </h3>
                <span className="text-[11px] text-[#53565A]/70 tabular-nums">
                  FY 2026 Diocesan Operating Plan
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {financeAnnualBudget.map((line) => {
                  const pct =
                    line.allocatedPhp > 0
                      ? Math.min(
                          100,
                          Math.round((line.actualSpentPhp / line.allocatedPhp) * 100)
                        )
                      : 0;
                  const over = line.actualSpentPhp > line.allocatedPhp;
                  return (
                    <div
                      key={line.id}
                      className="rounded-xl border border-gray-200/90 bg-[#FAF9F6] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#53565A] truncate">
                            {line.pillarLabel}
                          </p>
                          <p className="text-[11px] text-[#53565A]/70 truncate">
                            {line.categoryLabel}
                          </p>
                        </div>
                        {canEditFinance && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBudgetLine(line);
                              setBAllocated(String(line.allocatedPhp));
                              setBActual(String(line.actualSpentPhp));
                              setBNotes(line.notes ?? '');
                            }}
                            className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#CB333B] cursor-pointer"
                            aria-label={`Edit budget for ${line.pillarLabel}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-[#53565A]">
                          {formatPHP(line.actualSpentPhp)} spent
                        </span>
                        <span className="text-[#53565A]/75">
                          / {formatPHP(line.allocatedPhp)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200/80">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            over ? 'bg-[#CB333B]' : 'bg-[#00A3AD]'
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Row 3: Deeper Weekend Pro-Rata, Interdependence & ZET Fundraising */}
            <div className="space-y-2.5 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                  deeper pro-rata cost-sharing, interdependence &amp; fundraising
                </h3>
                {canEditFinance && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSpecialModalOpen(true)}
                    className="min-h-[40px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Record Share / Fundraiser
                  </Button>
                )}
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {financeSpecialFunding.map((item) => {
                  const pct =
                    item.targetOrSharePhp > 0
                      ? Math.min(
                          100,
                          Math.round(
                            (item.receivedOrSettledPhp / item.targetOrSharePhp) * 100
                          )
                        )
                      : 0;
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-3.5 space-y-2.5 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#007a82]">
                            {specialKindLabel(item.kind)}
                            {item.proRataSharePercent ? ` · ${item.proRataSharePercent}%` : ''}
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize',
                              item.status === 'settled'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            )}
                          >
                            {item.status}
                          </span>
                        </div>
                        <p className="font-semibold text-[#53565A]">{item.title}</p>
                        <p className="text-[11px] text-[#53565A]/70">
                          {item.partnerZonesOrSponsor}
                        </p>
                      </div>
                      <div className="space-y-1.5 pt-2 border-t border-gray-100">
                        <div className="flex justify-between tabular-nums">
                          <span className="font-semibold text-[#53565A]">
                            {formatPHP(item.receivedOrSettledPhp)}
                          </span>
                          <span className="text-[#53565A]/70">
                            of {formatPHP(item.targetOrSharePhp)}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-[#D49700]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        {canEditFinance && item.status !== 'settled' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateFinanceSpecialFunding(item.id, {
                                receivedOrSettledPhp: item.targetOrSharePhp,
                                status: 'settled',
                              });
                              onNotify?.(`Marked "${item.title}" as settled.`);
                            }}
                            className="mt-1 min-h-[38px] w-full rounded-lg border border-gray-200 bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 transition-colors cursor-pointer"
                          >
                            Mark Settled ✓
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </AdaptiveWidgetCard>

      {/* =====================================================================
          WIDGET 2: TALK 12 ONGOING LOVE OFFERINGS & PLEDGES
         ===================================================================== */}
      <AdaptiveWidgetCard
        title="talk 12 ongoing love offerings & pledges"
        category="Pillar 4 · Finance · Continuing Generosity"
        subtitle="Talk 12 offerings, named sponsorships, ZET-confirmed anonymous totals & fulfillment dates"
        icon={<HeartHandshake className="h-5 w-5" />}
        iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
        accent="teal"
        metrics={[
          {
            value: formatPHP(talk12Stats.totalActiveSupport),
            label: 'Confirmed',
            tone: 'teal',
          },
          {
            value: formatPHP(talk12Stats.pledgedTalk12),
            label: 'Open Pledges',
            tone: 'gold',
          },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
      >
        {({ isInModal }) => (
          <div className={cn('space-y-4 min-w-0', !isInModal && 'p-4 sm:p-6')}>
            {!isInModal && (
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
                    Pillar 4 · Continuing Generosity
                  </p>
                  <h2 className="font-heading text-lg sm:text-xl font-medium lowercase text-[#53565A]">
                    talk 12 ongoing love offerings &amp; pledges
                  </h2>
                  <p className="text-xs text-[#53565A]/75">
                    Track post-Weekend Talk 12 love offerings, named sponsorships, unattributed ZET-confirmed anonymous gift lines, and pledge fulfillment dates.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#00A3AD]/30 bg-[#F4FBFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#007a82] shrink-0">
                  <Lock className="h-3 w-3" />
                  ZET-Only Anonymity
                </span>
              </div>
            )}

            {/* Privacy & Non-Duplication Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-3.5 py-2.5 text-xs text-[#005f66]">
              <span>
                Members give through <strong>Sustain the Next Weekend</strong> below. Anonymous donor identities remain strictly ZET-only — Finance records only unattributed confirmed line items.
              </span>
              {canEditFinance && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setTalk12ModalOpen(true)}
                  className="min-h-[40px] shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Record Offering / Pledge
                </Button>
              )}
            </div>

            {/* Summary Totals */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/75">Talk 12 Fulfilled Offerings</p>
                <p className="mt-0.5 font-heading text-base font-bold text-emerald-700 tabular-nums">
                  {formatPHP(talk12Stats.fulfilledTalk12)}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-[11px] text-[#53565A]/75">Pending Pledge Commitments</p>
                <p className="mt-0.5 font-heading text-base font-bold text-amber-800 tabular-nums">
                  {formatPHP(talk12Stats.pledgedTalk12)}
                </p>
              </div>
              <div className="rounded-xl border border-[#00A3AD]/30 bg-[#F4FBFB] p-3">
                <p className="text-[11px] text-[#007a82]">
                  ZET-Confirmed Anonymous + Named Gifts
                </p>
                <p className="mt-0.5 font-heading text-base font-bold text-[#005f66] tabular-nums">
                  {formatPHP(talk12Stats.anonConfirmedPhp + talk12Stats.namedConfirmedPhp)}
                </p>
              </div>
            </div>

            {/* Offerings, Anonymous Summaries & Named Gifts List */}
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
              {financeTalk12Offerings.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#53565A]">{item.donorLabel}</span>
                      <span className="text-[10px] font-medium uppercase tracking-wider text-[#53565A]/65">
                        {talk12KindLabel(item.kind)}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#53565A]/70">
                      Fulfillment date: <span className="font-mono">{item.fulfillmentDate}</span>
                      {item.notes ? ` · ${item.notes}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="font-heading text-sm font-bold text-[#53565A] tabular-nums">
                      {formatPHP(item.amountPhp)}
                    </span>
                    {canEditFinance ? (
                      <button
                        type="button"
                        onClick={() => {
                          toggleFinanceTalk12Status(item.id);
                          onNotify?.(`Updated pledge status for ${item.donorLabel}.`);
                        }}
                        className={cn(
                          'min-h-[38px] rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer',
                          item.status === 'fulfilled'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        )}
                      >
                        {item.status === 'fulfilled' ? 'Fulfilled ✓' : 'Mark Fulfilled'}
                      </button>
                    ) : (
                      <span className="rounded-full border border-gray-200 bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-semibold capitalize text-[#53565A]">
                        {item.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {/* Unattributed ZET-Confirmed Anonymous Gift Summaries (ZERO donor identity) */}
              {weekendAnonymousGiftSummaries.map((summary) => (
                <div
                  key={summary.id}
                  className="flex flex-wrap items-center justify-between gap-3 bg-[#F9FDFD] px-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                      <span className="font-semibold text-[#005f66]">
                        {summary.summaryLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#53565A]/70">
                      Confirmed privately by ZET on {summary.confirmedAt.slice(0, 10)} · Donor identity strictly ZET-only
                    </p>
                  </div>
                  <span className="font-heading text-sm font-bold text-[#007a82] tabular-nums shrink-0">
                    {summary.estimatedAmountPhp
                      ? formatPHP(summary.estimatedAmountPhp)
                      : summary.amountOrScope}
                  </span>
                </div>
              ))}

              {/* Named Sponsorships from Sustain the Next Weekend (non-anonymous only) */}
              {visibleNamedGifts.map((gift) => (
                <div
                  key={gift.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                >
                  <div className="min-w-0 space-y-0.5">
                    <span className="font-semibold text-[#53565A]">
                      {gift.donorDisplayName}
                    </span>
                    <p className="text-[11px] text-[#53565A]/70">
                      {gift.amountOrScope} · Keep the Dream Alive ({gift.status})
                    </p>
                  </div>
                  <span className="font-heading text-sm font-bold text-[#53565A] tabular-nums shrink-0">
                    {gift.estimatedAmountPhp
                      ? formatPHP(gift.estimatedAmountPhp)
                      : 'Sponsorship'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </AdaptiveWidgetCard>

      {/* =====================================================================
          WIDGET 3: CIVIL, CANONICAL & LEADERSHIP TRANSMISSION READINESS
         ===================================================================== */}
      <AdaptiveWidgetCard
        title="civil, canonical & leadership transmission readiness"
        category="Pillar 4 · Finance · Accountability & Handover"
        subtitle="Zone Board → NET → World Council statements, SEC/Chancery filings & checkbook handover"
        icon={<FileCheck2 className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[
          {
            value: `${filingsCurrentCount}/${financeComplianceFilings.length}`,
            label: 'Filings Current',
            tone: 'emerald',
          },
          {
            value: `${transmissionDoneCount}/${financeTransmissionBundle.length}`,
            label: 'Handover Ready',
            tone: 'red',
          },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
      >
        {({ isInModal }) => (
          <div className={cn('space-y-5 min-w-0', !isInModal && 'p-4 sm:p-6')}>
            {!isInModal && (
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                    Pillar 4 · Accountability &amp; Continuity
                  </p>
                  <h2 className="font-heading text-lg sm:text-xl font-medium lowercase text-[#53565A]">
                    civil, canonical &amp; leadership transmission readiness
                  </h2>
                  <p className="text-xs text-[#53565A]/75">
                    Annual financial statements across the Zone Board → NET → World Council chain, civil/canonical compliance, and bundling the Zone Financial Report &amp; checkbook for outgoing-to-incoming Leadership Transmission.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-[#FAF9F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#53565A] tabular-nums shrink-0">
                  {transmissionDoneCount}/{financeTransmissionBundle.length} Handover Ready
                </span>
              </div>
            )}

            {/* Reporting Chain: Zone Board -> NET -> World Council + Civil/Chancery */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                  annual statements &amp; filings (zone board → net → world council)
                </h3>
                {canEditFinance && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setFilingModalOpen(true)}
                    className="min-h-[40px]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Filing
                  </Button>
                )}
              </div>

              <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
                {financeComplianceFilings.map((filing) => (
                  <div
                    key={filing.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#53565A]">{filing.title}</span>
                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[#007a82]">
                          {filing.reportingChainStep}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#53565A]/70">
                        {filing.authorityLabel} · Due{' '}
                        <span className="font-mono">{filing.dueDate}</span>
                      </p>
                    </div>

                    {canEditFinance ? (
                      <button
                        type="button"
                        onClick={() => {
                          cycleFinanceComplianceStatus(filing.id);
                          onNotify?.(`Updated status for "${filing.title}".`);
                        }}
                        className={cn(
                          'min-h-[38px] shrink-0 rounded-lg border px-3 py-1 text-[11px] font-semibold capitalize transition-colors cursor-pointer',
                          filing.status === 'current'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : filing.status === 'preparing'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-gray-200 bg-[#FAF9F6] text-[#53565A]'
                        )}
                      >
                        {filing.status === 'current' ? 'Current ✓' : filing.status}
                      </button>
                    ) : (
                      <span className="rounded-full border border-gray-200 bg-[#FAF9F6] px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#53565A]">
                        {filing.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Leadership Transmission Handover Bundle */}
            <div className="space-y-2.5 rounded-2xl border border-[#CB333B]/20 bg-[#FFFDFB] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                    leadership transmission handover bundle
                  </h3>
                  <p className="text-xs text-[#53565A]/75">
                    Bundle the Zone Financial Report, physical checkbook, bank signatory transition, and verified audit trail for incoming Finance Couple continuity.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => window.print()}
                  className="min-h-[40px] shrink-0"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Handover Packet
                </Button>
              </div>

              <div className="space-y-2 pt-1">
                {financeTransmissionBundle.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!canEditFinance}
                    onClick={() => {
                      toggleFinanceTransmissionItem(
                        item.id,
                        profile?.coupleNickname || 'Finance Couple'
                      );
                    }}
                    className={cn(
                      'flex min-h-[48px] w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors',
                      item.completed
                        ? 'border-emerald-200 bg-emerald-50/60'
                        : 'border-gray-200 bg-white hover:bg-[#FAF9F6]',
                      canEditFinance ? 'cursor-pointer' : 'cursor-default'
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                        item.completed
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-gray-300 bg-white text-transparent'
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-[#53565A]">{item.label}</span>
                      <span className="block text-[11px] text-[#53565A]/70 mt-0.5">
                        {item.notes}
                        {item.verifiedAt ? ` · Verified ${item.verifiedAt}` : ''}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </AdaptiveWidgetCard>

      {/* =====================================================================
          MODALS FOR WIDGET 1, 2 & 3 EDITS
         ===================================================================== */}
      <UniversalCardModal
        open={ledgerModalOpen}
        onOpenChange={setLedgerModalOpen}
        title={editingLedgerId ? 'edit treasury ledger entry' : 'add treasury ledger entry'}
        entityCategory="Pillar 4 · Diocesan Treasury"
        subtitle="Every ledger creation or edit is automatically recorded in the SHA-256 audit log."
        canEdit={false}
      >
        <form onSubmit={handleSaveLedger} className="space-y-4">
          <div>
            <label htmlFor="fin-led-desc" className="block text-xs font-semibold text-[#53565A] mb-1">
              Description
            </label>
            <Input
              id="fin-led-desc"
              value={ledDesc}
              onChange={(e) => setLedDesc(e.target.value)}
              placeholder="e.g., Venue deposit for October Weekend"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fin-led-type" className="block text-xs font-semibold text-[#53565A] mb-1">
                Entry Type
              </label>
              <Select
                id="fin-led-type"
                value={ledType}
                onChange={(e) => setLedType(e.target.value as 'income' | 'expense')}
              >
                <option value="income">Income / Inflow</option>
                <option value="expense">Expense / Disbursement</option>
              </Select>
            </div>
            <div>
              <label htmlFor="fin-led-cat" className="block text-xs font-semibold text-[#53565A] mb-1">
                Category
              </label>
              <Select
                id="fin-led-cat"
                value={ledCategory}
                onChange={(e) =>
                  setLedCategory(e.target.value as WeekendLedgerEntry['category'])
                }
              >
                <option value="love_offering">Love Offering</option>
                <option value="candidate_fees">Candidate Fees</option>
                <option value="hotel_venue">Hotel &amp; Venue</option>
                <option value="supplies">Supplies &amp; Printing</option>
                <option value="liturgy">Liturgy &amp; Stipend</option>
                <option value="misc">Miscellaneous</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fin-led-amt" className="block text-xs font-semibold text-[#53565A] mb-1">
                Amount (PHP)
              </label>
              <Input
                id="fin-led-amt"
                type="number"
                min={1}
                step="1"
                value={ledAmount}
                onChange={(e) => setLedAmount(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="fin-led-date" className="block text-xs font-semibold text-[#53565A] mb-1">
                Date
              </label>
              <Input
                id="fin-led-date"
                type="date"
                value={ledDate}
                onChange={(e) => setLedDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLedgerModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              <CheckCircle2 className="h-4 w-4" />
              Save Entry
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={checkbookModalOpen}
        onOpenChange={setCheckbookModalOpen}
        title="reconcile diocesan checkbook"
        entityCategory="Pillar 4 · Bank & Checkbook"
        subtitle="Keep chapter bank balance and outstanding checks aligned for Zone Board & Leadership Transmission."
        canEdit={false}
      >
        <form onSubmit={handleSaveCheckbook} className="space-y-4">
          <div>
            <label htmlFor="cb-bank" className="block text-xs font-semibold text-[#53565A] mb-1">
              Bank Account Label
            </label>
            <Input
              id="cb-bank"
              value={cbBankLabel}
              onChange={(e) => setCbBankLabel(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="cb-open" className="block text-xs font-semibold text-[#53565A] mb-1">
                Opening Bank Balance (PHP)
              </label>
              <Input
                id="cb-open"
                type="number"
                min={0}
                value={cbOpening}
                onChange={(e) => setCbOpening(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="cb-out" className="block text-xs font-semibold text-[#53565A] mb-1">
                Outstanding Checks (PHP)
              </label>
              <Input
                id="cb-out"
                type="number"
                min={0}
                value={cbOutstanding}
                onChange={(e) => setCbOutstanding(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="cb-date" className="block text-xs font-semibold text-[#53565A] mb-1">
              Last Reconciled Date
            </label>
            <Input
              id="cb-date"
              type="date"
              value={cbDate}
              onChange={(e) => setCbDate(e.target.value)}
              required
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCheckbookModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Save Reconciliation
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={Boolean(editingBudgetLine)}
        onOpenChange={(open) => {
          if (!open) setEditingBudgetLine(null);
        }}
        title={
          editingBudgetLine
            ? `edit budget · ${editingBudgetLine.pillarLabel.toLowerCase()}`
            : 'edit annual budget'
        }
        entityCategory="FY 2026 Annual Budget"
        canEdit={false}
      >
        <form onSubmit={handleSaveBudgetLine} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="b-alloc" className="block text-xs font-semibold text-[#53565A] mb-1">
                Annual Allocation (PHP)
              </label>
              <Input
                id="b-alloc"
                type="number"
                min={0}
                value={bAllocated}
                onChange={(e) => setBAllocated(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="b-act" className="block text-xs font-semibold text-[#53565A] mb-1">
                Actual Spent YTD (PHP)
              </label>
              <Input
                id="b-act"
                type="number"
                min={0}
                value={bActual}
                onChange={(e) => setBActual(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="b-notes" className="block text-xs font-semibold text-[#53565A] mb-1">
              Stewardship Notes
            </label>
            <Textarea
              id="b-notes"
              rows={2}
              value={bNotes}
              onChange={(e) => setBNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditingBudgetLine(null)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Update Budget
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={specialModalOpen}
        onOpenChange={setSpecialModalOpen}
        title="record pro-rata share or fundraiser"
        entityCategory="Pillar 4 · Interdependence & Shared Weekends"
        subtitle="Track Deeper Weekend pro-rata cost-sharing across zones, NET interdependence remittances, or ZET/Board-approved fundraising."
        canEdit={false}
      >
        <form onSubmit={handleAddSpecialFunding} className="space-y-4">
          <div>
            <label htmlFor="sf-kind" className="block text-xs font-semibold text-[#53565A] mb-1">
              Track
            </label>
            <Select
              id="sf-kind"
              value={sfKind}
              onChange={(e) => setSfKind(e.target.value as FinanceSpecialFundingKind)}
            >
              <option value="deeper_pro_rata">Deeper Weekend Pro-Rata Cost-Sharing</option>
              <option value="interdependence">Interdependence Resource Sharing</option>
              <option value="zet_fundraising">ZET / Board-Approved Fundraising</option>
            </Select>
          </div>
          <div>
            <label htmlFor="sf-title" className="block text-xs font-semibold text-[#53565A] mb-1">
              Title
            </label>
            <Input
              id="sf-title"
              value={sfTitle}
              onChange={(e) => setSfTitle(e.target.value)}
              placeholder="e.g., Q4 Joint Deeper Weekend Venue Share"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sf-partner" className="block text-xs font-semibold text-[#53565A] mb-1">
                Partner Zones / Sponsor
              </label>
              <Input
                id="sf-partner"
                value={sfPartner}
                onChange={(e) => setSfPartner(e.target.value)}
                placeholder="e.g., DOP & Las Piñas Zones"
              />
            </div>
            <div>
              <label htmlFor="sf-pct" className="block text-xs font-semibold text-[#53565A] mb-1">
                Pro-Rata % (optional)
              </label>
              <Input
                id="sf-pct"
                type="number"
                min={1}
                max={100}
                value={sfSharePct}
                onChange={(e) => setSfSharePct(e.target.value)}
                placeholder="35"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sf-target" className="block text-xs font-semibold text-[#53565A] mb-1">
                Target / Share (PHP)
              </label>
              <Input
                id="sf-target"
                type="number"
                min={1}
                value={sfTarget}
                onChange={(e) => setSfTarget(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="sf-rec" className="block text-xs font-semibold text-[#53565A] mb-1">
                Settled / Raised So Far (PHP)
              </label>
              <Input
                id="sf-rec"
                type="number"
                min={0}
                value={sfReceived}
                onChange={(e) => setSfReceived(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="sf-notes" className="block text-xs font-semibold text-[#53565A] mb-1">
              Notes
            </label>
            <Textarea
              id="sf-notes"
              rows={2}
              value={sfNotes}
              onChange={(e) => setSfNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSpecialModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Save Record
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={talk12ModalOpen}
        onOpenChange={setTalk12ModalOpen}
        title="record talk 12 love offering or pledge"
        entityCategory="Pillar 4 · Talk 12 Stewardship"
        subtitle="Log post-Weekend Talk 12 offerings, named sponsorships, or ongoing pledges with target fulfillment dates."
        canEdit={false}
      >
        <form onSubmit={handleAddTalk12} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="t12-kind" className="block text-xs font-semibold text-[#53565A] mb-1">
                Offering Kind
              </label>
              <Select
                id="t12-kind"
                value={t12Kind}
                onChange={(e) => setT12Kind(e.target.value as Talk12OfferingKind)}
              >
                <option value="love_offering">Talk 12 Love Offering</option>
                <option value="named_sponsorship">Named Sponsorship</option>
                <option value="ongoing_pledge">Ongoing Pledge</option>
              </Select>
            </div>
            <div>
              <label htmlFor="t12-status" className="block text-xs font-semibold text-[#53565A] mb-1">
                Status
              </label>
              <Select
                id="t12-status"
                value={t12Status}
                onChange={(e) => setT12Status(e.target.value as 'pledged' | 'fulfilled')}
              >
                <option value="fulfilled">Fulfilled / Received</option>
                <option value="pledged">Pledged (Pending)</option>
              </Select>
            </div>
          </div>
          <div>
            <label htmlFor="t12-donor" className="block text-xs font-semibold text-[#53565A] mb-1">
              Named Couple / Love Circle Label
            </label>
            <Input
              id="t12-donor"
              value={t12Donor}
              onChange={(e) => setT12Donor(e.target.value)}
              placeholder="e.g., St. Andrew Love Circle"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="t12-amt" className="block text-xs font-semibold text-[#53565A] mb-1">
                Amount (PHP)
              </label>
              <Input
                id="t12-amt"
                type="number"
                min={1}
                value={t12Amount}
                onChange={(e) => setT12Amount(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="t12-date" className="block text-xs font-semibold text-[#53565A] mb-1">
                Fulfillment Date
              </label>
              <Input
                id="t12-date"
                type="date"
                value={t12Date}
                onChange={(e) => setT12Date(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="t12-wknd" className="block text-xs font-semibold text-[#53565A] mb-1">
              Allocate to Weekend Batch (optional)
            </label>
            <Select
              id="t12-wknd"
              value={t12WeekendId}
              onChange={(e) => setT12WeekendId(e.target.value)}
            >
              <option value="">General Diocesan Treasury</option>
              {weekends.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.title || `Batch #${w.batchNumber}`} ({w.startDate})
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="t12-notes" className="block text-xs font-semibold text-[#53565A] mb-1">
              Notes
            </label>
            <Textarea
              id="t12-notes"
              rows={2}
              value={t12Notes}
              onChange={(e) => setT12Notes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTalk12ModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Save Offering
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={filingModalOpen}
        onOpenChange={setFilingModalOpen}
        title="add civil or canonical financial filing"
        entityCategory="Pillar 4 · Compliance & Reporting Chain"
        canEdit={false}
      >
        <form onSubmit={handleAddComplianceFiling} className="space-y-4">
          <div>
            <label htmlFor="fil-title" className="block text-xs font-semibold text-[#53565A] mb-1">
              Filing / Statement Title
            </label>
            <Input
              id="fil-title"
              value={filTitle}
              onChange={(e) => setFilTitle(e.target.value)}
              placeholder="e.g., Mid-Year Zone Financial Review"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="fil-auth" className="block text-xs font-semibold text-[#53565A] mb-1">
                Reporting Authority
              </label>
              <Select
                id="fil-auth"
                value={filAuthority}
                onChange={(e) =>
                  setFilAuthority(e.target.value as FinanceComplianceAuthority)
                }
              >
                <option value="zone_board">Zone Board</option>
                <option value="national_net">National Ecclesial Team (NET)</option>
                <option value="world_council">Asian Secretariat / World Council</option>
                <option value="civil_sec">Civil Registry / SEC</option>
                <option value="diocesan_chancery">Diocese of Parañaque Chancery</option>
              </Select>
            </div>
            <div>
              <label htmlFor="fil-due" className="block text-xs font-semibold text-[#53565A] mb-1">
                Due Date
              </label>
              <Input
                id="fil-due"
                type="date"
                value={filDueDate}
                onChange={(e) => setFilDueDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="fil-notes" className="block text-xs font-semibold text-[#53565A] mb-1">
              Notes
            </label>
            <Textarea
              id="fil-notes"
              rows={2}
              value={filNotes}
              onChange={(e) => setFilNotes(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFilingModalOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Add Filing
            </Button>
          </div>
        </form>
      </UniversalCardModal>
    </div>
  );
}
