'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Ban,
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
import {
  ProofPurgedBadge,
  ReceiptCountPill,
  ReceiptUploaderField,
  SingleModalReceiptViewerPane,
} from '@/components/structure/FinanceReceiptVaultUI';
import { MonthlyReconciliationPanel } from '@/components/structure/MonthlyReconciliationPanel';
import { FinanceProofRetentionPanel } from '@/components/structure/FinanceProofRetentionPanel';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  TREASURY_CATEGORY_LABELS,
  TREASURY_CATEGORY_OPTIONS,
  computeDynamicBudgetLines,
} from '@/lib/finance-stewardship-seed';
import { syncLedgerEntryToFirestore } from '@/lib/firebase-sync';
import { filterWeekendGiftsForRole } from '@/lib/sustain-weekend-sync';
import { auth } from '@/lib/firebase';
import { cn, formatPHP } from '@/lib/utils';
import type {
  FinanceAnnualBudgetLine,
  FinanceComplianceAuthority,
  FinanceReceiptAttachment,
  FinanceSpecialFundingKind,
  Talk12OfferingKind,
  TreasuryLedgerCategory,
  TreasuryTransactionPaymentMethod,
  WeekendLedgerEntry,
} from '@/types/communio';

interface FinanceStewardshipWorkspaceProps {
  onNotify?: (msg: string) => void;
}

interface AuditVerifyState {
  status: 'idle' | 'verifying' | 'valid' | 'tampered' | 'error';
  message: string;
}

type TreasuryDrillView =
  | { kind: 'tx_form'; editingId?: string }
  | { kind: 'void_confirm'; entryId: string }
  | { kind: 'receipts'; entryId: string }
  | { kind: 'reconciliation_statement'; reconciliationId: string }
  | { kind: 'checkbook' }
  | { kind: 'budget'; lineId: string }
  | { kind: 'special' }
  | null;

type Talk12DrillView =
  | { kind: 'add_offering' }
  | { kind: 'gift_proof'; giftId: string }
  | null;

type ComplianceDrillView = { kind: 'add_filing' } | null;

export function FinanceStewardshipWorkspace({
  onNotify,
}: FinanceStewardshipWorkspaceProps) {
  const { role, profile, canEditStructurePortfolio } = usePermissions();
  const { firebaseUser } = useFirebaseAuth();
  const canEditFinance = canEditStructurePortfolio('finance');
  const actorName = profile?.coupleNickname || 'Pillar 4 Finance Couple';

  const actorRoleLabel =
    role === 'zet_couple'
      ? 'ZET Couple'
      : role === 'zet_priest'
        ? 'ZET Priest'
        : 'Finance Couple';

  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const monthlyReconciliations = useCommunioStore((s) => s.monthlyReconciliations);
  const addLedgerEntry = useCommunioStore((s) => s.addLedgerEntry);
  const updateLedgerEntry = useCommunioStore((s) => s.updateLedgerEntry);
  const voidLedgerEntry = useCommunioStore((s) => s.voidLedgerEntry);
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

  // Widget 1: Controlled Single-Modal Drill-Down State (Zero Nested Modals)
  const [treasuryModalOpen, setTreasuryModalOpen] = useState(false);
  const [treasuryDrill, setTreasuryDrill] = useState<TreasuryDrillView>(null);
  const [treasuryOpenedFromInline, setTreasuryOpenedFromInline] = useState(false);
  const [treasurySubView, setTreasurySubView] = useState<'ledger' | 'reconciliation'>('ledger');

  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [showVoided, setShowVoided] = useState(true);

  // Manual Transaction Logger Form State
  const [ledDesc, setLedDesc] = useState('');
  const [ledAmount, setLedAmount] = useState('');
  const [ledType, setLedType] = useState<'income' | 'expense'>('income');
  const [ledCategory, setLedCategory] =
    useState<TreasuryLedgerCategory>('pillar_1_weekend');
  const [ledDate, setLedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ledPaymentMethod, setLedPaymentMethod] =
    useState<TreasuryTransactionPaymentMethod>('gcash');
  const [ledReference, setLedReference] = useState('');
  const [ledFundraisingApprovalRef, setLedFundraisingApprovalRef] = useState('');
  const [ledFormError, setLedFormError] = useState<string | null>(null);
  const [ledWeekendId, setLedWeekendId] = useState('');
  const [ledNotes, setLedNotes] = useState('');
  const [ledAttachments, setLedAttachments] = useState<FinanceReceiptAttachment[]>([]);

  // Void confirmation form state
  const [voidReason, setVoidReason] = useState('');

  // Checkbook form state
  const [cbBankLabel, setCbBankLabel] = useState(financeCheckbook.bankAccountLabel);
  const [cbOpening, setCbOpening] = useState(String(financeCheckbook.openingBankBalancePhp));
  const [cbOutstanding, setCbOutstanding] = useState(
    String(financeCheckbook.outstandingChecksPhp)
  );
  const [cbDate, setCbDate] = useState(financeCheckbook.lastReconciledDate);

  // Budget edit form state
  const [bAllocated, setBAllocated] = useState('');
  const [bActual, setBActual] = useState('');
  const [bNotes, setBNotes] = useState('');

  // Special funding form state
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

  // Widget 2: Controlled Single-Modal Drill-Down State
  const [talk12ModalOpen, setTalk12ModalOpen] = useState(false);
  const [talk12Drill, setTalk12Drill] = useState<Talk12DrillView>(null);
  const [talk12OpenedFromInline, setTalk12OpenedFromInline] = useState(false);
  const [t12Kind, setT12Kind] = useState<Talk12OfferingKind>('love_offering');
  const [t12Donor, setT12Donor] = useState('');
  const [t12Amount, setT12Amount] = useState('');
  const [t12Date, setT12Date] = useState(() => new Date().toISOString().slice(0, 10));
  const [t12Status, setT12Status] = useState<'pledged' | 'fulfilled'>('fulfilled');
  const [t12WeekendId, setT12WeekendId] = useState('');
  const [t12Notes, setT12Notes] = useState('');

  // Widget 3: Controlled Single-Modal Drill-Down State
  const [complianceModalOpen, setComplianceModalOpen] = useState(false);
  const [complianceDrill, setComplianceDrill] = useState<ComplianceDrillView>(null);
  const [complianceOpenedFromInline, setComplianceOpenedFromInline] = useState(false);
  const [filTitle, setFilTitle] = useState('');
  const [filAuthority, setFilAuthority] =
    useState<FinanceComplianceAuthority>('zone_board');
  const [filDueDate, setFilDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [filNotes, setFilNotes] = useState('');

  const weekendById = useMemo(
    () => new Map(weekends.map((w) => [w.id, w])),
    [weekends]
  );

  // Dynamic 4-Pillar Annual Budget lines reflecting manual Treasury Ledger outflows live
  const dynamicBudgetLines = useMemo(
    () => computeDynamicBudgetLines(financeAnnualBudget, ledgerEntries),
    [financeAnnualBudget, ledgerEntries]
  );

  // Computed Treasury Metrics (voided transactions are excluded from active balances)
  const treasuryStats = useMemo(() => {
    const activeEntries = ledgerEntries.filter((e) => e.status !== 'voided');
    const totalIncome = activeEntries
      .filter((e) => e.entryType === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    const totalExpense = activeEntries
      .filter((e) => e.entryType === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    const netLedgerBalance = totalIncome - totalExpense;
    const reconciledBankBalance =
      financeCheckbook.openingBankBalancePhp +
      netLedgerBalance -
      financeCheckbook.outstandingChecksPhp;

    const totalBudgetAllocated = dynamicBudgetLines.reduce(
      (sum, b) => sum + b.allocatedPhp,
      0
    );
    const totalBudgetActual = dynamicBudgetLines.reduce(
      (sum, b) => sum + b.effectiveSpentPhp,
      0
    );
    const budgetPercent =
      totalBudgetAllocated > 0
        ? Math.round((totalBudgetActual / totalBudgetAllocated) * 100)
        : 0;
    return {
      activeCount: activeEntries.length,
      voidedCount: ledgerEntries.length - activeEntries.length,
      totalIncome,
      totalExpense,
      netLedgerBalance,
      reconciledBankBalance,
      totalBudgetAllocated,
      totalBudgetActual,
      budgetPercent,
    };
  }, [ledgerEntries, financeCheckbook, dynamicBudgetLines]);

  const filteredLedgerEntries = useMemo(() => {
    return ledgerEntries.filter((e) => {
      if (!showVoided && e.status === 'voided') return false;
      if (ledgerFilter !== 'all' && e.entryType !== ledgerFilter) return false;
      return true;
    });
  }, [ledgerEntries, ledgerFilter, showVoided]);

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

  // --- Single-Modal Navigation Helpers ---
  const openTreasuryDrill = (drill: Exclude<TreasuryDrillView, null>, fromInline: boolean) => {
    setTreasuryDrill(drill);
    setTreasuryOpenedFromInline(fromInline);
    setTreasuryModalOpen(true);
  };

  const closeOrReturnTreasuryDrill = () => {
    setTreasuryDrill(null);
    if (treasuryOpenedFromInline) {
      setTreasuryModalOpen(false);
      setTreasuryOpenedFromInline(false);
    }
  };

  const openRecordTransaction = (fromInline: boolean) => {
    setLedDesc('');
    setLedAmount('');
    setLedType('income');
    setLedCategory('pillar_1_weekend');
    setLedDate(new Date().toISOString().slice(0, 10));
    setLedPaymentMethod('gcash');
    setLedReference('');
    setLedFundraisingApprovalRef('');
    setLedFormError(null);
    setLedWeekendId('');
    setLedNotes('');
    setLedAttachments([]);
    openTreasuryDrill({ kind: 'tx_form' }, fromInline);
  };

  const openEditLedger = (entry: WeekendLedgerEntry, fromInline: boolean) => {
    setLedDesc(entry.description);
    setLedAmount(String(entry.amount));
    setLedType(entry.entryType);
    setLedCategory(entry.category);
    setLedDate(entry.recordedAt);
    setLedPaymentMethod(entry.paymentMethod ?? 'cash');
    setLedReference(entry.referenceNumber ?? '');
    setLedFundraisingApprovalRef(entry.fundraisingApprovalRef ?? '');
    setLedFormError(null);
    setLedWeekendId(entry.weekendId ?? '');
    setLedNotes(entry.notes ?? '');
    setLedAttachments(entry.attachments ?? []);
    openTreasuryDrill({ kind: 'tx_form', editingId: entry.id }, fromInline);
  };

  const openVoidLedger = (entry: WeekendLedgerEntry, fromInline: boolean) => {
    setVoidReason('');
    openTreasuryDrill({ kind: 'void_confirm', entryId: entry.id }, fromInline);
  };

  const openCheckbookDrill = (fromInline: boolean) => {
    setCbBankLabel(financeCheckbook.bankAccountLabel);
    setCbOpening(String(financeCheckbook.openingBankBalancePhp));
    setCbOutstanding(String(financeCheckbook.outstandingChecksPhp));
    setCbDate(financeCheckbook.lastReconciledDate);
    openTreasuryDrill({ kind: 'checkbook' }, fromInline);
  };

  const openBudgetDrill = (line: FinanceAnnualBudgetLine, fromInline: boolean) => {
    setBAllocated(String(line.allocatedPhp));
    setBActual(String(line.actualSpentPhp));
    setBNotes(line.notes ?? '');
    openTreasuryDrill({ kind: 'budget', lineId: line.id }, fromInline);
  };

  const syncLedgerEntryIfSignedIn = (entry: WeekendLedgerEntry | undefined) => {
    if (!entry || !firebaseUser?.emailVerified) return;
    void syncLedgerEntryToFirestore(entry, firebaseUser.uid, [firebaseUser.uid]).catch(() => {
      // Optimistic Zustand state preserved; PortalCloudSyncProvider reconciles
    });
  };

  const handleSaveLedger = (e: FormEvent) => {
    e.preventDefault();
    setLedFormError(null);
    const numeric = Number(ledAmount);
    if (!ledDesc.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      setLedFormError('Please enter a description and a positive amount in PHP.');
      return;
    }

    // WWME Statutes Article 9.3 Fundraising Approval Gate
    if (ledCategory === 'approved_fundraising' && !ledFundraisingApprovalRef.trim()) {
      setLedFormError(
        'WWME Statutes Article 9.3 Gate: Fundraising entries require a ZET / Zone Board / Council Approval Reference (e.g., Board Minute ID, Approval Date, or Council Memo Reference) before saving.'
      );
      return;
    }

    const editingId = treasuryDrill?.kind === 'tx_form' ? treasuryDrill.editingId : undefined;
    const cleanedPayload = {
      weekendId: ledWeekendId || '',
      description: ledDesc.trim(),
      amount: Math.round(numeric),
      entryType: ledType,
      category: ledCategory,
      recordedAt: ledDate,
      paymentMethod: ledPaymentMethod,
      referenceNumber: ledReference.trim() || undefined,
      fundraisingApprovalRef:
        ledCategory === 'approved_fundraising'
          ? ledFundraisingApprovalRef.trim()
          : undefined,
      notes: ledNotes.trim() || undefined,
      attachments: ledAttachments,
    };

    if (editingId) {
      updateLedgerEntry(editingId, cleanedPayload);
      const updated = useCommunioStore
        .getState()
        .ledgerEntries.find((item) => item.id === editingId);
      syncLedgerEntryIfSignedIn(updated);
      onNotify?.('Manual transaction updated, recalculated, and logged to SHA-256 audit trail.');
    } else {
      const created = addLedgerEntry(cleanedPayload);
      syncLedgerEntryIfSignedIn(created);
      onNotify?.('Manual transaction recorded, synced to Firestore, and chained to audit trail.');
    }
    closeOrReturnTreasuryDrill();
  };

  const handleConfirmVoid = (e: FormEvent) => {
    e.preventDefault();
    if (treasuryDrill?.kind !== 'void_confirm' || !voidReason.trim()) return;
    voidLedgerEntry(treasuryDrill.entryId, voidReason.trim(), actorName);
    const updated = useCommunioStore
      .getState()
      .ledgerEntries.find((item) => item.id === treasuryDrill.entryId);
    syncLedgerEntryIfSignedIn(updated);
    onNotify?.('Transaction voided (preserved for audit trail) and balances recalculated.');
    closeOrReturnTreasuryDrill();
  };

  const handleUpdateEntryAttachments = (
    entryId: string,
    nextAttachments: FinanceReceiptAttachment[],
    notifyMsg: string
  ) => {
    updateLedgerEntry(entryId, { attachments: nextAttachments });
    const updated = useCommunioStore
      .getState()
      .ledgerEntries.find((item) => item.id === entryId);
    syncLedgerEntryIfSignedIn(updated);
    onNotify?.(notifyMsg);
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
      lastReconciledBy: actorName,
    });
    closeOrReturnTreasuryDrill();
    onNotify?.('Checkbook reconciliation updated and recorded in audit trail.');
  };

  const handleSaveBudgetLine = (e: FormEvent) => {
    e.preventDefault();
    if (treasuryDrill?.kind !== 'budget') return;
    const targetLine = financeAnnualBudget.find((b) => b.id === treasuryDrill.lineId);
    if (!targetLine) return;
    const alloc = Number(bAllocated);
    const act = Number(bActual);
    if (!Number.isFinite(alloc) || alloc < 0 || !Number.isFinite(act) || act < 0) return;
    updateFinanceBudgetLine(targetLine.id, {
      allocatedPhp: Math.round(alloc),
      actualSpentPhp: Math.round(act),
      notes: bNotes.trim(),
    });
    closeOrReturnTreasuryDrill();
    onNotify?.(`Updated annual budget for ${targetLine.pillarLabel}.`);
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
    closeOrReturnTreasuryDrill();
    onNotify?.('Special funding / pro-rata cost-sharing record added.');
  };

  const closeOrReturnTalk12Drill = () => {
    setTalk12Drill(null);
    if (talk12OpenedFromInline) {
      setTalk12ModalOpen(false);
      setTalk12OpenedFromInline(false);
    }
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
    closeOrReturnTalk12Drill();
    onNotify?.('Talk 12 love offering / pledge logged for Finance tracking.');
  };

  const closeOrReturnComplianceDrill = () => {
    setComplianceDrill(null);
    if (complianceOpenedFromInline) {
      setComplianceModalOpen(false);
      setComplianceOpenedFromInline(false);
    }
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
    closeOrReturnComplianceDrill();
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

  // --- Widget 1 Single-Modal Drill-Down Views ---
  const treasuryDetailMeta = useMemo(() => {
    if (!treasuryDrill) return null;

    if (treasuryDrill.kind === 'tx_form') {
      const isEditing = Boolean(treasuryDrill.editingId);
      const isLegacyCategory = !TREASURY_CATEGORY_OPTIONS.some((o) => o.value === ledCategory);
      return {
        title: isEditing ? 'edit manual transaction' : 'record manual transaction',
        subtitle:
          'Manual stewardship entry — no live bank or e-wallet connections. Logged to Firestore & SHA-256 audit chain.',
        view: (
          <form onSubmit={handleSaveLedger} className="space-y-4 p-4 sm:p-6">
            <div className="rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-3.5 py-2.5 text-xs text-[#005f66]">
              <strong>Manual Stewardship Record:</strong> Finance records cash, GCash, bank transfer,
              or check movements directly from official receipts and screenshots — zero external bank
              or e-wallet APIs are connected.
            </div>

            {/* Type Toggle: Inflow vs Outflow */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#53565A]">
                Transaction Type <span className="text-[#CB333B]">*</span>
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setLedType('income')}
                  className={cn(
                    'min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                    ledType === 'income'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
                  )}
                >
                  + Inflow (Income / Offering)
                </button>
                <button
                  type="button"
                  onClick={() => setLedType('expense')}
                  className={cn(
                    'min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition-colors',
                    ledType === 'expense'
                      ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
                      : 'border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
                  )}
                >
                  − Outflow (Expense / Remittance)
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="fin-led-desc" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Description <span className="text-[#CB333B]">*</span>
              </label>
              <Input
                id="fin-led-desc"
                value={ledDesc}
                onChange={(e) => setLedDesc(e.target.value)}
                placeholder="e.g., Venue deposit for October Weekend or GCash Talk 12 offering"
                className="min-h-[44px]"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="fin-led-amt" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Amount (Php) <span className="text-[#CB333B]">*</span>
                </label>
                <Input
                  id="fin-led-amt"
                  type="number"
                  min={1}
                  step="1"
                  value={ledAmount}
                  onChange={(e) => setLedAmount(e.target.value)}
                  placeholder="e.g., 8500"
                  className="min-h-[44px] tabular-nums"
                  required
                />
              </div>
              <div>
                <label htmlFor="fin-led-date" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Date <span className="text-[#CB333B]">*</span>
                </label>
                <Input
                  id="fin-led-date"
                  type="date"
                  value={ledDate}
                  onChange={(e) => setLedDate(e.target.value)}
                  className="min-h-[44px]"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="fin-led-method" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Payment Method <span className="text-[#CB333B]">*</span>
                </label>
                <Select
                  id="fin-led-method"
                  value={ledPaymentMethod}
                  onChange={(e) =>
                    setLedPaymentMethod(e.target.value as TreasuryTransactionPaymentMethod)
                  }
                  className="min-h-[44px]"
                >
                  {PAYMENT_METHOD_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <label htmlFor="fin-led-ref" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Reference / Check No. (optional)
                </label>
                <Input
                  id="fin-led-ref"
                  value={ledReference}
                  onChange={(e) => setLedReference(e.target.value)}
                  placeholder="e.g., GCash Ref #884210 / BPI Check #00421"
                  className="min-h-[44px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="fin-led-cat" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Category <span className="text-[#CB333B]">*</span>
                </label>
                <Select
                  id="fin-led-cat"
                  value={ledCategory}
                  onChange={(e) =>
                    setLedCategory(e.target.value as TreasuryLedgerCategory)
                  }
                  className="min-h-[44px]"
                >
                  {TREASURY_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                  {isLegacyCategory && (
                    <option value={ledCategory}>
                      {TREASURY_CATEGORY_LABELS[ledCategory] ?? ledCategory}
                    </option>
                  )}
                </Select>
              </div>
              <div>
                <label htmlFor="fin-led-wknd" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Link to Weekend (optional)
                </label>
                <Select
                  id="fin-led-wknd"
                  value={ledWeekendId}
                  onChange={(e) => setLedWeekendId(e.target.value)}
                  className="min-h-[44px]"
                >
                  <option value="">General Diocesan Treasury (No specific Weekend)</option>
                  {weekends.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title || `Batch #${w.batchNumber}`} ({w.startDate})
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            {/* WWME Statutes Article 9.3 Fundraising Approval Gate */}
            {ledCategory === 'approved_fundraising' && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-3.5 space-y-2.5">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-amber-950">
                      WWME Statutes Article 9.3 — Council / Zone Board Approval Required
                    </p>
                    <p className="text-[11px] leading-relaxed text-amber-900/90">
                      WWME fundraising requires prior ZET / Zone Board / Council approval. Enter
                      the Board Minute ID, Approval Date, or Council Memo Reference to unlock
                      saving.
                    </p>
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="fin-led-fundraising-ref"
                    className="mb-1 block text-xs font-semibold text-amber-950"
                  >
                    ZET / Zone Board / Council Approval Reference{' '}
                    <span className="text-[#CB333B]">*</span>
                  </label>
                  <Input
                    id="fin-led-fundraising-ref"
                    value={ledFundraisingApprovalRef}
                    onChange={(e) => {
                      setLedFundraisingApprovalRef(e.target.value);
                      if (ledFormError) setLedFormError(null);
                    }}
                    placeholder="e.g., ZB-2026-08-14 / Council Memo #04 — Love in Action Benefit"
                    className="min-h-[44px] bg-white"
                  />
                </div>
                {financeSpecialFunding.some(
                  (f) => f.kind === 'zet_fundraising' && f.approvedByZetOrBoard
                ) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-900">
                      Quick-fill approved track:
                    </span>
                    {financeSpecialFunding
                      .filter((f) => f.kind === 'zet_fundraising' && f.approvedByZetOrBoard)
                      .map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => {
                            setLedFundraisingApprovalRef(
                              `Zone Board Approved (${f.referenceDate}) — ${f.title}`
                            );
                            if (ledFormError) setLedFormError(null);
                          }}
                          className="min-h-[34px] cursor-pointer rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100/70"
                        >
                          {f.title} ({f.referenceDate})
                        </button>
                      ))}
                  </div>
                )}
              </div>
            )}

            {ledFormError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-[#FFF5F5] px-3.5 py-2.5 text-xs font-semibold text-[#CB333B]"
              >
                {ledFormError}
              </div>
            )}

            <div>
              <label htmlFor="fin-led-notes" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Notes (optional)
              </label>
              <Textarea
                id="fin-led-notes"
                rows={2}
                value={ledNotes}
                onChange={(e) => setLedNotes(e.target.value)}
                placeholder="Retreat house OR #, bank branch, or context for Zone Board review…"
              />
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-3.5">
              <ReceiptUploaderField
                kind="finance_receipt"
                uploadedByName={actorName}
                attachments={ledAttachments}
                onChange={setLedAttachments}
                maxFiles={5}
                label="Receipt Photos, GCash / Bank Screenshots, or PDFs"
                helperText="Locked strictly to Pillar 4 Finance & ZET only (RA 10173). Never visible to Pillars 1, 2, 3, or regular members."
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeOrReturnTreasuryDrill}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="min-h-[44px]">
                <CheckCircle2 className="h-4 w-4" />
                {isEditing ? 'Update Transaction' : 'Save Transaction'}
              </Button>
            </div>
          </form>
        ),
      };
    }

    if (treasuryDrill.kind === 'void_confirm') {
      const target = ledgerEntries.find((e) => e.id === treasuryDrill.entryId);
      if (!target) return null;
      return {
        title: 'void ledger transaction',
        subtitle:
          'Voiding removes this amount from active balances & budget actuals while preserving the record in the immutable audit trail.',
        view: (
          <form onSubmit={handleConfirmVoid} className="space-y-4 p-4 sm:p-6">
            <div className="rounded-xl border border-red-200 bg-[#FFF5F5] p-4 text-xs space-y-1">
              <p className="font-semibold text-[#CB333B]">{target.description}</p>
              <p className="text-[#53565A] tabular-nums">
                {target.entryType === 'income' ? '+' : '−'}
                {formatPHP(target.amount)} · {target.recordedAt}
                {target.paymentMethod ? ` · ${PAYMENT_METHOD_LABELS[target.paymentMethod]}` : ''}
                {target.referenceNumber ? ` · Ref: ${target.referenceNumber}` : ''}
              </p>
            </div>
            <div>
              <label htmlFor="void-reason" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Reason for Voiding <span className="text-[#CB333B]">*</span>
              </label>
              <Textarea
                id="void-reason"
                rows={3}
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="e.g., Duplicate entry — replaced by corrected GCash receipt ref #99412"
                required
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={closeOrReturnTreasuryDrill}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="min-h-[44px]">
                <Ban className="h-4 w-4" />
                Confirm Void Entry
              </Button>
            </div>
          </form>
        ),
      };
    }

    if (treasuryDrill.kind === 'receipts') {
      const target = ledgerEntries.find((e) => e.id === treasuryDrill.entryId);
      if (!target) return null;
      const currentAttachments = target.attachments ?? [];
      return {
        title: `receipts · ${target.description}`,
        subtitle: `${target.recordedAt} · ${target.entryType === 'income' ? '+' : '−'}${formatPHP(target.amount)}${
          target.paymentMethod ? ` · ${PAYMENT_METHOD_LABELS[target.paymentMethod]}` : ''
        }${target.referenceNumber ? ` · Ref ${target.referenceNumber}` : ''}`,
        view: (
          <SingleModalReceiptViewerPane
            attachments={currentAttachments}
            canManage={canEditFinance && target.status !== 'voided'}
            uploadKind="finance_receipt"
            uploadedByName={actorName}
            maxFiles={5}
            onAddMore={(newAtt) => {
              handleUpdateEntryAttachments(
                target.id,
                [...currentAttachments, newAtt],
                'Receipt attached to Treasury transaction and logged to audit trail.'
              );
            }}
            onReplace={(oldAtt, newAtt) => {
              handleUpdateEntryAttachments(
                target.id,
                currentAttachments.map((a) => (a.id === oldAtt.id ? newAtt : a)),
                'Receipt replaced and logged to SHA-256 audit trail.'
              );
            }}
            onDelete={(att) => {
              handleUpdateEntryAttachments(
                target.id,
                currentAttachments.filter((a) => a.id !== att.id),
                'Receipt removed from Treasury transaction and logged to audit trail.'
              );
            }}
          />
        ),
      };
    }

    if (treasuryDrill.kind === 'reconciliation_statement') {
      const targetRec = monthlyReconciliations.find(
        (r) => r.id === treasuryDrill.reconciliationId
      );
      if (!targetRec) return null;
      return {
        title: `reconciliation statement · ${targetRec.monthKey}`,
        subtitle: `${targetRec.bucket.replace('_', ' ')} · Reconciled by ${targetRec.reconciledByName} (${targetRec.reconciledAt.slice(0, 10)})`,
        view: (
          <SingleModalReceiptViewerPane
            attachments={targetRec.statementAttachments ?? []}
            canManage={false}
            privacyBadgeText="RA 10173 Protected · Monthly Bank / GCash Statement Vault (Finance & ZET Only)"
          />
        ),
      };
    }

    if (treasuryDrill.kind === 'checkbook') {
      return {
        title: 'reconcile diocesan checkbook',
        subtitle:
          'Keep chapter bank balance and outstanding checks aligned for Zone Board & Leadership Transmission.',
        view: (
          <form onSubmit={handleSaveCheckbook} className="space-y-4 p-4 sm:p-6">
            <div>
              <label htmlFor="cb-bank" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Bank Account Label
              </label>
              <Input
                id="cb-bank"
                value={cbBankLabel}
                onChange={(e) => setCbBankLabel(e.target.value)}
                className="min-h-[44px]"
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="cb-open" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Opening Bank Balance (PHP)
                </label>
                <Input
                  id="cb-open"
                  type="number"
                  min={0}
                  value={cbOpening}
                  onChange={(e) => setCbOpening(e.target.value)}
                  className="min-h-[44px] tabular-nums"
                  required
                />
              </div>
              <div>
                <label htmlFor="cb-out" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Outstanding Checks (PHP)
                </label>
                <Input
                  id="cb-out"
                  type="number"
                  min={0}
                  value={cbOutstanding}
                  onChange={(e) => setCbOutstanding(e.target.value)}
                  className="min-h-[44px] tabular-nums"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="cb-date" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Last Reconciled Date
              </label>
              <Input
                id="cb-date"
                type="date"
                value={cbDate}
                onChange={(e) => setCbDate(e.target.value)}
                className="min-h-[44px]"
                required
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeOrReturnTreasuryDrill}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="min-h-[44px]">
                Save Reconciliation
              </Button>
            </div>
          </form>
        ),
      };
    }

    if (treasuryDrill.kind === 'budget') {
      const targetLine = dynamicBudgetLines.find((b) => b.id === treasuryDrill.lineId);
      if (!targetLine) return null;
      return {
        title: `edit budget · ${targetLine.pillarLabel.toLowerCase()}`,
        subtitle:
          targetLine.ledgerOutflowsDeltaPhp > 0
            ? `Includes +${formatPHP(targetLine.ledgerOutflowsDeltaPhp)} automatically tallied from manual ledger outflows.`
            : 'FY 2026 Annual Budget allocation and baseline YTD spend.',
        view: (
          <form onSubmit={handleSaveBudgetLine} className="space-y-4 p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="b-alloc" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Annual Allocation (PHP)
                </label>
                <Input
                  id="b-alloc"
                  type="number"
                  min={0}
                  value={bAllocated}
                  onChange={(e) => setBAllocated(e.target.value)}
                  className="min-h-[44px] tabular-nums"
                  required
                />
              </div>
              <div>
                <label htmlFor="b-act" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Baseline Spent YTD (PHP)
                </label>
                <Input
                  id="b-act"
                  type="number"
                  min={0}
                  value={bActual}
                  onChange={(e) => setBActual(e.target.value)}
                  className="min-h-[44px] tabular-nums"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="b-notes" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Stewardship Notes
              </label>
              <Textarea
                id="b-notes"
                rows={2}
                value={bNotes}
                onChange={(e) => setBNotes(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeOrReturnTreasuryDrill}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="min-h-[44px]">
                Update Budget
              </Button>
            </div>
          </form>
        ),
      };
    }

    if (treasuryDrill.kind === 'special') {
      return {
        title: 'record pro-rata share or fundraiser',
        subtitle:
          'Track Deeper Weekend pro-rata cost-sharing across zones, NET interdependence remittances, or ZET/Board-approved fundraising.',
        view: (
          <form onSubmit={handleAddSpecialFunding} className="space-y-4 p-4 sm:p-6">
            <div>
              <label htmlFor="sf-kind" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Track
              </label>
              <Select
                id="sf-kind"
                value={sfKind}
                onChange={(e) => setSfKind(e.target.value as FinanceSpecialFundingKind)}
                className="min-h-[44px]"
              >
                <option value="deeper_pro_rata">Deeper Weekend Pro-Rata Cost-Sharing</option>
                <option value="interdependence">Interdependence Resource Sharing</option>
                <option value="zet_fundraising">ZET / Board-Approved Fundraising</option>
              </Select>
            </div>
            <div>
              <label htmlFor="sf-title" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Title
              </label>
              <Input
                id="sf-title"
                value={sfTitle}
                onChange={(e) => setSfTitle(e.target.value)}
                placeholder="e.g., Q4 Joint Deeper Weekend Venue Share"
                className="min-h-[44px]"
                required
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sf-partner" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Partner Zones / Sponsor
                </label>
                <Input
                  id="sf-partner"
                  value={sfPartner}
                  onChange={(e) => setSfPartner(e.target.value)}
                  placeholder="e.g., DOP & Las Piñas Zones"
                  className="min-h-[44px]"
                />
              </div>
              <div>
                <label htmlFor="sf-pct" className="mb-1 block text-xs font-semibold text-[#53565A]">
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
                  className="min-h-[44px] tabular-nums"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="sf-target" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Target / Share (PHP)
                </label>
                <Input
                  id="sf-target"
                  type="number"
                  min={1}
                  value={sfTarget}
                  onChange={(e) => setSfTarget(e.target.value)}
                  className="min-h-[44px] tabular-nums"
                  required
                />
              </div>
              <div>
                <label htmlFor="sf-rec" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Settled / Raised So Far (PHP)
                </label>
                <Input
                  id="sf-rec"
                  type="number"
                  min={0}
                  value={sfReceived}
                  onChange={(e) => setSfReceived(e.target.value)}
                  className="min-h-[44px] tabular-nums"
                />
              </div>
            </div>
            <div>
              <label htmlFor="sf-notes" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Notes
              </label>
              <Textarea
                id="sf-notes"
                rows={2}
                value={sfNotes}
                onChange={(e) => setSfNotes(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeOrReturnTreasuryDrill}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button type="submit" className="min-h-[44px]">
                Save Record
              </Button>
            </div>
          </form>
        ),
      };
    }

    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    treasuryDrill,
    ledDesc,
    ledAmount,
    ledType,
    ledCategory,
    ledDate,
    ledPaymentMethod,
    ledReference,
    ledFundraisingApprovalRef,
    ledFormError,
    ledWeekendId,
    ledNotes,
    ledAttachments,
    voidReason,
    cbBankLabel,
    cbOpening,
    cbOutstanding,
    cbDate,
    bAllocated,
    bActual,
    bNotes,
    sfKind,
    sfTitle,
    sfPartner,
    sfSharePct,
    sfTarget,
    sfReceived,
    sfNotes,
    ledgerEntries,
    monthlyReconciliations,
    financeSpecialFunding,
    dynamicBudgetLines,
    weekends,
    canEditFinance,
    actorName,
  ]);

  // --- Widget 2 Single-Modal Drill-Down Views ---
  const talk12DetailMeta = useMemo(() => {
    if (!talk12Drill) return null;
    if (talk12Drill.kind === 'gift_proof') {
      const gift = visibleNamedGifts.find((g) => g.id === talk12Drill.giftId);
      if (!gift?.proofAttachment) return null;
      return {
        title: `proof of transfer · ${gift.donorDisplayName}`,
        subtitle: `${gift.amountOrScope} · Named Sponsorship`,
        view: (
          <SingleModalReceiptViewerPane
            attachments={[gift.proofAttachment]}
            canManage={false}
            privacyBadgeText="Protected Gift Proof · Visible to Pillar 4 Finance & ZET"
          />
        ),
      };
    }
    return {
      title: 'record talk 12 love offering or pledge',
      subtitle:
        'Log post-Weekend Talk 12 offerings, named sponsorships, or ongoing pledges with target fulfillment dates.',
      view: (
        <form onSubmit={handleAddTalk12} className="space-y-4 p-4 sm:p-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="t12-kind" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Offering Kind
              </label>
              <Select
                id="t12-kind"
                value={t12Kind}
                onChange={(e) => setT12Kind(e.target.value as Talk12OfferingKind)}
                className="min-h-[44px]"
              >
                <option value="love_offering">Talk 12 Love Offering</option>
                <option value="named_sponsorship">Named Sponsorship</option>
                <option value="ongoing_pledge">Ongoing Pledge</option>
              </Select>
            </div>
            <div>
              <label htmlFor="t12-status" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Status
              </label>
              <Select
                id="t12-status"
                value={t12Status}
                onChange={(e) => setT12Status(e.target.value as 'pledged' | 'fulfilled')}
                className="min-h-[44px]"
              >
                <option value="fulfilled">Fulfilled / Received</option>
                <option value="pledged">Pledged (Pending)</option>
              </Select>
            </div>
          </div>
          <div>
            <label htmlFor="t12-donor" className="mb-1 block text-xs font-semibold text-[#53565A]">
              Named Couple / Love Circle Label
            </label>
            <Input
              id="t12-donor"
              value={t12Donor}
              onChange={(e) => setT12Donor(e.target.value)}
              placeholder="e.g., St. Andrew Love Circle"
              className="min-h-[44px]"
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="t12-amt" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Amount (PHP)
              </label>
              <Input
                id="t12-amt"
                type="number"
                min={1}
                value={t12Amount}
                onChange={(e) => setT12Amount(e.target.value)}
                className="min-h-[44px] tabular-nums"
                required
              />
            </div>
            <div>
              <label htmlFor="t12-date" className="mb-1 block text-xs font-semibold text-[#53565A]">
                Fulfillment Date
              </label>
              <Input
                id="t12-date"
                type="date"
                value={t12Date}
                onChange={(e) => setT12Date(e.target.value)}
                className="min-h-[44px]"
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="t12-wknd" className="mb-1 block text-xs font-semibold text-[#53565A]">
              Allocate to Weekend Batch (optional)
            </label>
            <Select
              id="t12-wknd"
              value={t12WeekendId}
              onChange={(e) => setT12WeekendId(e.target.value)}
              className="min-h-[44px]"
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
            <label htmlFor="t12-notes" className="mb-1 block text-xs font-semibold text-[#53565A]">
              Notes
            </label>
            <Textarea
              id="t12-notes"
              rows={2}
              value={t12Notes}
              onChange={(e) => setT12Notes(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={closeOrReturnTalk12Drill}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button type="submit" className="min-h-[44px]">
              Save Offering
            </Button>
          </div>
        </form>
      ),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    talk12Drill,
    visibleNamedGifts,
    t12Kind,
    t12Status,
    t12Donor,
    t12Amount,
    t12Date,
    t12WeekendId,
    t12Notes,
    weekends,
  ]);

  return (
    <div id="portfolio-finance" className="space-y-6 min-w-0">
      {/* =====================================================================
          WIDGET 1: DIOCESAN TREASURY LEDGER & ANNUAL BUDGET (SINGLE-MODAL DRILL-DOWN)
         ===================================================================== */}
      <AdaptiveWidgetCard
        title="diocesan treasury ledger & annual budget"
        category="Pillar 4 · Finance · Treasury & Annual Plan"
        subtitle="Manual transaction logger, receipt vault, checkbook reconciliation, 4-pillar budget & audit chain"
        icon={<Landmark className="h-5 w-5" />}
        iconContainerClass="bg-[#F0B323]/15 text-[#8A6200]"
        accent="gold"
        open={treasuryModalOpen}
        onOpenChange={(next) => {
          setTreasuryModalOpen(next);
          if (!next) {
            setTreasuryDrill(null);
            setTreasuryOpenedFromInline(false);
          }
        }}
        detailView={treasuryDetailMeta?.view}
        detailTitle={treasuryDetailMeta?.title}
        detailSubtitle={treasuryDetailMeta?.subtitle}
        backLabel={treasuryOpenedFromInline ? 'Back' : 'Back to Treasury Ledger'}
        onBackToList={closeOrReturnTreasuryDrill}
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
          <div className={cn('space-y-5 min-w-0', !isInModal ? 'p-4 sm:p-6' : 'p-4 sm:p-5')}>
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
                    Manual cash, GCash, bank transfer, and check logging with private receipt vault,
                    checkbook reconciliation, Pillars 1–4 budget vs. actuals, and SHA-256 audit chain.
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
                  Active manual &amp; audited postings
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

            {/* Primary Sub-View Switcher: Ledger & Budget vs. Monthly Reconciliation (Inline Desktop + Single-Modal Mobile/Tablet) */}
            <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-3">
              <button
                type="button"
                onClick={() => setTreasurySubView('ledger')}
                className={cn(
                  'min-h-[44px] cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                  treasurySubView === 'ledger'
                    ? 'bg-[#53565A] text-white'
                    : 'border border-gray-200 bg-[#FAF9F6] text-[#53565A] hover:bg-gray-100'
                )}
              >
                Treasury Ledger &amp; Annual Budget
              </button>
              <button
                type="button"
                onClick={() => setTreasurySubView('reconciliation')}
                className={cn(
                  'inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition-colors',
                  treasurySubView === 'reconciliation'
                    ? 'bg-[#00A3AD] text-white'
                    : 'border border-gray-200 bg-[#FAF9F6] text-[#53565A] hover:bg-gray-100'
                )}
              >
                <span>Monthly Reconciliation</span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                    treasurySubView === 'reconciliation'
                      ? 'bg-white/20 text-white'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  )}
                >
                  {monthlyReconciliations.length}
                </span>
              </button>
            </div>

            {treasurySubView === 'reconciliation' ? (
              <MonthlyReconciliationPanel
                canEditFinance={canEditFinance}
                actorName={actorName}
                actorRoleLabel={actorRoleLabel}
                onOpenStatementViewer={(rec) =>
                  openTreasuryDrill(
                    { kind: 'reconciliation_statement', reconciliationId: rec.id },
                    !isInModal
                  )
                }
                onNotify={onNotify}
              />
            ) : (
              <>
            {/* Action Toolbar: + Record Transaction, Checkbook Reconciliation, Verify Audit Chain */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-y border-gray-100 py-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'income', 'expense'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLedgerFilter(tab)}
                    className={cn(
                      'min-h-[44px] sm:min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      ledgerFilter === tab
                        ? 'bg-[#53565A] text-white'
                        : 'bg-[#FAF9F6] text-[#53565A] hover:bg-gray-100'
                    )}
                  >
                    {tab === 'all'
                      ? `All (${treasuryStats.activeCount})`
                      : tab === 'income'
                        ? 'Inflows'
                        : 'Outflows'}
                  </button>
                ))}
                {treasuryStats.voidedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowVoided((prev) => !prev)}
                    className={cn(
                      'min-h-[44px] sm:min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      showVoided
                        ? 'border-gray-300 bg-white text-[#53565A]'
                        : 'border-gray-200 bg-[#FAF9F6] text-[#53565A]/65'
                    )}
                  >
                    {showVoided
                      ? `Hide Voided (${treasuryStats.voidedCount})`
                      : `Show Voided (${treasuryStats.voidedCount})`}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {canEditFinance && (
                  <>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => openRecordTransaction(!isInModal)}
                      className="min-h-[44px]"
                    >
                      <Plus className="h-4 w-4" />
                      Record Transaction
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => openCheckbookDrill(!isInModal)}
                      className="min-h-[44px] sm:min-h-[40px]"
                    >
                      <Wallet className="h-3.5 w-3.5" />
                      Reconcile Checkbook
                    </Button>
                  </>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleVerifyAuditChain()}
                  disabled={auditVerify.status === 'verifying'}
                  className="min-h-[44px] sm:min-h-[40px]"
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

            {/* Responsive Ledger Cards / Rows (Zero horizontal overflow at 360px) */}
            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white overflow-hidden">
              {filteredLedgerEntries.slice(0, 15).map((entry) => {
                const isVoided = entry.status === 'voided';
                const linkedWeekend = entry.weekendId
                  ? weekendById.get(entry.weekendId)
                  : undefined;
                const attachmentCount = entry.attachments?.length ?? 0;

                return (
                  <div
                    key={entry.id}
                    className={cn(
                      'flex flex-col gap-2.5 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between text-xs transition-colors',
                      isVoided ? 'bg-gray-50/90 opacity-75' : 'hover:bg-[#FAF9F6]/70'
                    )}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11px] text-[#53565A]/75">
                          {entry.recordedAt}
                        </span>
                        <span className="rounded-md bg-[#FAF9F6] border border-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-[#53565A]">
                          {TREASURY_CATEGORY_LABELS[entry.category] ?? entry.category}
                        </span>
                        {entry.paymentMethod && (
                          <span className="rounded-md bg-[#F0FAFB] border border-[#00A3AD]/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#007a82]">
                            {PAYMENT_METHOD_LABELS[entry.paymentMethod]}
                          </span>
                        )}
                        {isVoided && (
                          <span className="rounded-md bg-red-50 border border-red-200 px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#CB333B]">
                            Voided
                          </span>
                        )}
                      </div>

                      <p
                        className={cn(
                          'font-semibold text-[#53565A] break-words',
                          isVoided && 'line-through text-[#53565A]/65'
                        )}
                      >
                        {entry.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#53565A]/70">
                        {entry.referenceNumber && (
                          <span className="font-mono">Ref: {entry.referenceNumber}</span>
                        )}
                        {entry.fundraisingApprovalRef && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                            <ShieldCheck className="h-3 w-3 text-amber-700" />
                            Art. 9.3 Approval: {entry.fundraisingApprovalRef}
                          </span>
                        )}
                        {linkedWeekend && (
                          <span className="text-[#8A6200] font-medium">
                            · {linkedWeekend.title || `Batch #${linkedWeekend.batchNumber}`}
                          </span>
                        )}
                        {entry.id.startsWith('led-wfr-') && (
                          <span className="font-semibold text-emerald-700">
                            · Posted from Audited Weekend Report
                          </span>
                        )}
                        {entry.notes && <span className="break-words">· {entry.notes}</span>}
                        {isVoided && entry.voidReason && (
                          <span className="font-medium text-[#CB333B]">
                            · Void reason: {entry.voidReason}
                          </span>
                        )}
                      </div>
                      {attachmentCount === 0 && entry.proofPurged && (
                        <div className="pt-1">
                          <ProofPurgedBadge stamp={entry.proofPurged} compact />
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end shrink-0">
                      <span
                        className={cn(
                          'font-heading text-sm font-bold tabular-nums whitespace-nowrap',
                          isVoided
                            ? 'line-through text-[#53565A]/50'
                            : entry.entryType === 'income'
                              ? 'text-emerald-700'
                              : 'text-[#CB333B]'
                        )}
                      >
                        {entry.entryType === 'income' ? '+' : '−'}
                        {formatPHP(entry.amount)}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(attachmentCount > 0 || (canEditFinance && !isVoided)) && (
                          <ReceiptCountPill
                            count={attachmentCount}
                            showWhenEmpty={canEditFinance && !isVoided}
                            compact
                            label={
                              attachmentCount === 1
                                ? '1 Receipt'
                                : attachmentCount > 1
                                  ? `${attachmentCount} Images`
                                  : undefined
                            }
                            onClick={() =>
                              openTreasuryDrill({ kind: 'receipts', entryId: entry.id }, !isInModal)
                            }
                          />
                        )}

                        {canEditFinance && !isVoided && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditLedger(entry, !isInModal)}
                              aria-label={`Edit ${entry.description}`}
                              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50 hover:text-[#007a82] cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openVoidLedger(entry, !isInModal)}
                              aria-label={`Void ${entry.description}`}
                              className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#CB333B] cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredLedgerEntries.length === 0 && (
                <p className="px-4 py-6 text-center text-xs text-[#53565A]/70">
                  No ledger entries match this filter yet.
                </p>
              )}
            </div>

            {/* Row 2: Annual Budget vs. Actuals Across Pillars 1–4 (Dynamic Live Recalculation) */}
            <div className="space-y-2.5 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-heading text-sm font-medium lowercase text-[#53565A]">
                  annual budget vs. actuals (pillars 1–4)
                </h3>
                <span className="text-[11px] text-[#53565A]/70 tabular-nums">
                  FY 2026 Live Operating Plan
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {dynamicBudgetLines.map((line) => {
                  const pct =
                    line.allocatedPhp > 0
                      ? Math.min(
                          100,
                          Math.round((line.effectiveSpentPhp / line.allocatedPhp) * 100)
                        )
                      : 0;
                  const over = line.effectiveSpentPhp > line.allocatedPhp;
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
                            onClick={() => openBudgetDrill(line, !isInModal)}
                            className="inline-flex min-h-[38px] min-w-[38px] shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#CB333B] cursor-pointer"
                            aria-label={`Edit budget for ${line.pillarLabel}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                        <span className="font-semibold text-[#53565A]">
                          {formatPHP(line.effectiveSpentPhp)} spent
                        </span>
                        <span className="text-[#53565A]/75">
                          / {formatPHP(line.allocatedPhp)} ({pct}%)
                        </span>
                      </div>
                      {line.ledgerOutflowsDeltaPhp > 0 && (
                        <p className="text-[10px] font-medium text-[#007a82] tabular-nums">
                          Includes +{formatPHP(line.ledgerOutflowsDeltaPhp)} from manual ledger outflows
                        </p>
                      )}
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
                    onClick={() => openTreasuryDrill({ kind: 'special' }, !isInModal)}
                    className="min-h-[44px] sm:min-h-[40px]"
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
              </>
            )}
          </div>
        )}
      </AdaptiveWidgetCard>

      {/* =====================================================================
          WIDGET 2: TALK 12 ONGOING LOVE OFFERINGS & PLEDGES (SINGLE-MODAL)
         ===================================================================== */}
      <AdaptiveWidgetCard
        title="talk 12 ongoing love offerings & pledges"
        category="Pillar 4 · Finance · Continuing Generosity"
        subtitle="Talk 12 offerings, named sponsorships, ZET-confirmed anonymous totals & fulfillment dates"
        icon={<HeartHandshake className="h-5 w-5" />}
        iconContainerClass="bg-[#00A3AD]/12 text-[#007a82]"
        accent="teal"
        open={talk12ModalOpen}
        onOpenChange={(next) => {
          setTalk12ModalOpen(next);
          if (!next) {
            setTalk12Drill(null);
            setTalk12OpenedFromInline(false);
          }
        }}
        detailView={talk12DetailMeta?.view}
        detailTitle={talk12DetailMeta?.title}
        detailSubtitle={talk12DetailMeta?.subtitle}
        backLabel={talk12OpenedFromInline ? 'Back' : 'Back to Offerings'}
        onBackToList={closeOrReturnTalk12Drill}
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
          <div className={cn('space-y-4 min-w-0', !isInModal ? 'p-4 sm:p-6' : 'p-4 sm:p-5')}>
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
                Members give through <strong>Sustain the Next Weekend</strong> below. Anonymous donor identities and proof screenshots remain strictly ZET-only — Finance sees only unattributed confirmed line items.
              </span>
              {canEditFinance && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setTalk12Drill({ kind: 'add_offering' });
                    setTalk12OpenedFromInline(!isInModal);
                    setTalk12ModalOpen(true);
                  }}
                  className="min-h-[44px] sm:min-h-[40px] shrink-0"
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

              {/* Unattributed ZET-Confirmed Anonymous Gift Summaries (ZERO donor identity or proof) */}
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
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {gift.proofAttachment && (
                      <ReceiptCountPill
                        count={1}
                        label="Proof"
                        compact
                        onClick={() => {
                          setTalk12Drill({ kind: 'gift_proof', giftId: gift.id });
                          setTalk12OpenedFromInline(!isInModal);
                          setTalk12ModalOpen(true);
                        }}
                      />
                    )}
                    <span className="font-heading text-sm font-bold text-[#53565A] tabular-nums">
                      {gift.estimatedAmountPhp
                        ? formatPHP(gift.estimatedAmountPhp)
                        : 'Sponsorship'}
                    </span>
                  </div>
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
        open={complianceModalOpen}
        onOpenChange={(next) => {
          setComplianceModalOpen(next);
          if (!next) {
            setComplianceDrill(null);
            setComplianceOpenedFromInline(false);
          }
        }}
        detailView={
          complianceDrill?.kind === 'add_filing' ? (
            <form onSubmit={handleAddComplianceFiling} className="space-y-4 p-4 sm:p-6">
              <div>
                <label htmlFor="fil-title" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Filing / Statement Title
                </label>
                <Input
                  id="fil-title"
                  value={filTitle}
                  onChange={(e) => setFilTitle(e.target.value)}
                  placeholder="e.g., Mid-Year Zone Financial Review"
                  className="min-h-[44px]"
                  required
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="fil-auth" className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Reporting Authority
                  </label>
                  <Select
                    id="fil-auth"
                    value={filAuthority}
                    onChange={(e) =>
                      setFilAuthority(e.target.value as FinanceComplianceAuthority)
                    }
                    className="min-h-[44px]"
                  >
                    <option value="zone_board">Zone Board</option>
                    <option value="national_net">National Ecclesial Team (NET)</option>
                    <option value="world_council">Asian Secretariat / World Council</option>
                    <option value="civil_sec">Civil Registry / SEC</option>
                    <option value="diocesan_chancery">Diocese of Parañaque Chancery</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="fil-due" className="mb-1 block text-xs font-semibold text-[#53565A]">
                    Due Date
                  </label>
                  <Input
                    id="fil-due"
                    type="date"
                    value={filDueDate}
                    onChange={(e) => setFilDueDate(e.target.value)}
                    className="min-h-[44px]"
                    required
                  />
                </div>
              </div>
              <div>
                <label htmlFor="fil-notes" className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Notes
                </label>
                <Textarea
                  id="fil-notes"
                  rows={2}
                  value={filNotes}
                  onChange={(e) => setFilNotes(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={closeOrReturnComplianceDrill}
                  className="min-h-[44px]"
                >
                  Cancel
                </Button>
                <Button type="submit" className="min-h-[44px]">
                  Add Filing
                </Button>
              </div>
            </form>
          ) : undefined
        }
        detailTitle="add civil or canonical financial filing"
        detailSubtitle="Track Zone Board, NET, World Council, SEC, and Chancery financial filings."
        backLabel={complianceOpenedFromInline ? 'Back' : 'Back to Filings'}
        onBackToList={closeOrReturnComplianceDrill}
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
          <div className={cn('space-y-5 min-w-0', !isInModal ? 'p-4 sm:p-6' : 'p-4 sm:p-5')}>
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
                    onClick={() => {
                      setComplianceDrill({ kind: 'add_filing' });
                      setComplianceOpenedFromInline(!isInModal);
                      setComplianceModalOpen(true);
                    }}
                    className="min-h-[44px] sm:min-h-[40px]"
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
                  className="min-h-[44px] sm:min-h-[40px] shrink-0"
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
                      toggleFinanceTransmissionItem(item.id, actorName);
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

            {/* RA 10173 Proof-of-Transaction Retention & Purge (Finance + ZET Only) */}
            <FinanceProofRetentionPanel onNotify={onNotify} />
          </div>
        )}
      </AdaptiveWidgetCard>
    </div>
  );
}
