'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  HeartHandshake,
  Lock,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  ProofPurgedBadge,
  ReceiptCountPill,
  SingleModalReceiptViewerPane,
} from '@/components/structure/FinanceReceiptVaultUI';
import {
  FINANCIAL_REPORT_STATUS_META,
  computeWeekendFinancialTotals,
  createBlankWeekendFinancialReport,
  formatPeso,
} from '@/lib/weekend-financial-report';
import { formatWeekendName } from '@/lib/utils';
import type {
  FinanceReceiptAttachment,
  FinancialTeamSignOffSlot,
  WeekendBatch,
  WeekendCheckCollection,
  WeekendCommittedPledge,
  WeekendExpenseReceiptKey,
  WeekendFinancialReport,
} from '@/types/communio';

interface WeekendFinancialReportModalProps {
  open: boolean;
  onClose: () => void;
  weekend: WeekendBatch | null;
  initialMode?: 'admin' | 'audit';
}

type ModalTab = 'take' | 'expenses' | 'certification';

const DENOMINATIONS: Array<{
  key:
    | 'cash1000Pcs'
    | 'cash500Pcs'
    | 'cash200Pcs'
    | 'cash100Pcs'
    | 'cash50Pcs'
    | 'cash20Pcs';
  label: string;
  value: number;
  accent: string;
}> = [
  { key: 'cash1000Pcs', label: '₱1,000', value: 1000, accent: 'bg-sky-50 border-sky-200 text-sky-900' },
  { key: 'cash500Pcs', label: '₱500', value: 500, accent: 'bg-amber-50 border-amber-200 text-amber-900' },
  { key: 'cash200Pcs', label: '₱200', value: 200, accent: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  { key: 'cash100Pcs', label: '₱100', value: 100, accent: 'bg-violet-50 border-violet-200 text-violet-900' },
  { key: 'cash50Pcs', label: '₱50', value: 50, accent: 'bg-rose-50 border-rose-200 text-rose-900' },
  { key: 'cash20Pcs', label: '₱20', value: 20, accent: 'bg-orange-50 border-orange-200 text-orange-900' },
];

function formatDateTime(iso?: string): string {
  if (!iso) return 'Not yet signed';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function WeekendFinancialReportModal({
  open,
  onClose,
  weekend,
  initialMode = 'admin',
}: WeekendFinancialReportModalProps) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);

  const perms = useMemo(() => {
    const isZet = activeRole === 'zet_couple' || activeRole === 'zet_priest';
    const isFinanceStructure =
      activeRole === 'pillar_structure' || activeRole === 'pillar_structure_finance';
    const isWeekendAdmin = activeRole === 'pillar_weekend';
    return {
      canViewReport: isZet || isFinanceStructure || isWeekendAdmin,
      canPrepareAndEdit: isZet || isFinanceStructure || isWeekendAdmin,
      canCertifyTeam: isZet || isWeekendAdmin,
      canAuditFinance: isZet || isFinanceStructure,
    };
  }, [activeRole]);

  const currentProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId),
    [communityProfiles, claimedProfileId]
  );

  const existingReport = useMemo(
    () =>
      weekend
        ? weekendFinancialReports.find((r) => r.weekendId === weekend.id) ?? null
        : null,
    [weekend, weekendFinancialReports]
  );

  if (!open || !weekend) return null;

  if (!perms.canViewReport) {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="relative bg-[#CB333B] pl-5 pr-16 py-4 text-white">
            <h2 className="text-base font-extrabold tracking-tight flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#F0B323]" />
              Confidential Weekend Stewardship
            </h2>
            <p className="text-xs text-white/85 mt-0.5">
              {formatWeekendName(weekend.startDate)} Weekend
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Weekend Financial Report modal"
              className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="p-6 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3">
              <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-950 space-y-1">
                <p className="font-bold">Access Restricted per WWME General Guidelines</p>
                <p className="text-xs leading-relaxed text-amber-900">
                  Individual Weekend Takes, Love Offering counts, and retreat house balance sheets
                  are strictly confidential and accessible only to the assigned Weekend Admin
                  Couple, Presenting Team, Finance Couple (Pillar 4: Structure), and the Zone
                  Ecclesial Team (ZET).
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-[#53565A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const initialReport: WeekendFinancialReport =
    existingReport ??
    createBlankWeekendFinancialReport(
      weekend,
      weekendTeams,
      weekendRosters,
      currentProfile?.id ?? 'cp-master-zet',
      currentProfile?.displayName ?? 'Weekend Admin Couple'
    );

  return (
    <WeekendFinancialReportModalBody
      key={`${weekend.id}-${existingReport?.id ?? 'draft'}-${initialMode}`}
      weekend={weekend}
      initialReport={initialReport}
      isPersisted={Boolean(existingReport)}
      initialMode={initialMode}
      perms={perms}
      actorName={currentProfile?.displayName ?? 'WWME Officer'}
      actorProfileId={currentProfile?.id ?? 'cp-master-zet'}
      onClose={onClose}
    />
  );
}

interface ModalBodyProps {
  weekend: WeekendBatch;
  initialReport: WeekendFinancialReport;
  isPersisted: boolean;
  initialMode: 'admin' | 'audit';
  perms: {
    canViewReport: boolean;
    canPrepareAndEdit: boolean;
    canCertifyTeam: boolean;
    canAuditFinance: boolean;
  };
  actorName: string;
  actorProfileId: string;
  onClose: () => void;
}

function WeekendFinancialReportModalBody({
  weekend,
  initialReport,
  isPersisted,
  initialMode,
  perms,
  actorName,
  actorProfileId,
  onClose,
}: ModalBodyProps) {
  const saveWeekendFinancialReport = useCommunioStore((s) => s.saveWeekendFinancialReport);
  const submitWeekendFinancialReport = useCommunioStore((s) => s.submitWeekendFinancialReport);
  const auditWeekendFinancialReport = useCommunioStore((s) => s.auditWeekendFinancialReport);
  const attachReportExpenseReceipt = useCommunioStore((s) => s.attachReportExpenseReceipt);
  const removeReportExpenseReceipt = useCommunioStore((s) => s.removeReportExpenseReceipt);
  const attachReportCheckReceipt = useCommunioStore((s) => s.attachReportCheckReceipt);
  const removeReportCheckReceipt = useCommunioStore((s) => s.removeReportCheckReceipt);
  const attachReportPledgeReceipt = useCommunioStore((s) => s.attachReportPledgeReceipt);
  const removeReportPledgeReceipt = useCommunioStore((s) => s.removeReportPledgeReceipt);

  const [draft, setDraft] = useState<WeekendFinancialReport>(initialReport);
  const [activeTab, setActiveTab] = useState<ModalTab>(
    initialMode === 'audit' ? 'certification' : 'take'
  );
  const [auditNotes, setAuditNotes] = useState<string>(initialReport.financeAuditNotes ?? '');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );
  const [dirty, setDirty] = useState<boolean>(!isPersisted);
  const [receiptViewer, setReceiptViewer] = useState<
    | { kind: 'expense'; key: WeekendExpenseReceiptKey; label: string }
    | { kind: 'check'; checkId: string; label: string }
    | { kind: 'pledge'; pledgeId: string; label: string }
    | null
  >(null);

  const totals = useMemo(() => computeWeekendFinancialTotals(draft), [draft]);
  const statusMeta = FINANCIAL_REPORT_STATUS_META[draft.status];

  const isLocked =
    draft.status === 'audited_approved' && !perms.canAuditFinance;
  const canEditNumbers =
    perms.canPrepareAndEdit &&
    draft.status !== 'audited_approved' &&
    (draft.status !== 'submitted' || perms.canAuditFinance);

  const patchDraft = (patch: Partial<WeekendFinancialReport>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setDirty(true);
    setFeedback(null);
  };

  const adjustDenom = (
    key:
      | 'cash1000Pcs'
      | 'cash500Pcs'
      | 'cash200Pcs'
      | 'cash100Pcs'
      | 'cash50Pcs'
      | 'cash20Pcs',
    nextVal: number
  ) => {
    patchDraft({ [key]: Math.max(0, Math.floor(Number.isFinite(nextVal) ? nextVal : 0)) });
  };

  const addCheckRow = () => {
    const next: WeekendCheckCollection = {
      id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      checkDate: weekend.endDate || new Date().toISOString().slice(0, 10),
      bankName: '',
      checkNumber: '',
      amount: 0,
      isPostDated: false,
      cleared: false,
    };
    patchDraft({ checks: [...draft.checks, next] });
  };

  const updateCheckRow = (id: string, patch: Partial<WeekendCheckCollection>) => {
    patchDraft({
      checks: draft.checks.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const removeCheckRow = (id: string) => {
    patchDraft({ checks: draft.checks.filter((c) => c.id !== id) });
  };

  const addPledgeRow = () => {
    const next: WeekendCommittedPledge = {
      id: `plg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      donorLabel: 'Anonymous Member',
      targetFulfillmentDate: new Date(Date.now() + 21 * 86400000).toISOString().slice(0, 10),
      amount: 0,
      isFulfilled: false,
    };
    patchDraft({ pledges: [...draft.pledges, next] });
  };

  const updatePledgeRow = (id: string, patch: Partial<WeekendCommittedPledge>) => {
    patchDraft({
      pledges: draft.pledges.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  const removePledgeRow = (id: string) => {
    patchDraft({ pledges: draft.pledges.filter((p) => p.id !== id) });
  };

  // --- Finance & ZET Receipt Vault Handlers (Zero Nested Modals) ---
  const currentViewerAttachments: FinanceReceiptAttachment[] = useMemo(() => {
    if (!receiptViewer || !perms.canAuditFinance) return [];
    if (receiptViewer.kind === 'expense') {
      return draft.expenseReceipts?.[receiptViewer.key] ?? [];
    }
    if (receiptViewer.kind === 'check') {
      return draft.checks.find((c) => c.id === receiptViewer.checkId)?.attachments ?? [];
    }
    return draft.pledges.find((p) => p.id === receiptViewer.pledgeId)?.attachments ?? [];
  }, [receiptViewer, perms.canAuditFinance, draft]);

  const handleAddVaultReceipt = (att: FinanceReceiptAttachment) => {
    if (!receiptViewer || !perms.canAuditFinance) return;
    if (receiptViewer.kind === 'expense') {
      setDraft((prev) => ({
        ...prev,
        expenseReceipts: {
          ...(prev.expenseReceipts ?? {}),
          [receiptViewer.key]: [...(prev.expenseReceipts?.[receiptViewer.key] ?? []), att],
        },
      }));
      if (isPersisted && draft.id) {
        attachReportExpenseReceipt(draft.id, receiptViewer.key, att);
      } else {
        setDirty(true);
      }
      return;
    }
    if (receiptViewer.kind === 'check') {
      setDraft((prev) => ({
        ...prev,
        checks: prev.checks.map((c) =>
          c.id === receiptViewer.checkId
            ? { ...c, attachments: [...(c.attachments ?? []), att] }
            : c
        ),
      }));
      if (isPersisted && draft.id) {
        attachReportCheckReceipt(draft.id, receiptViewer.checkId, att);
      } else {
        setDirty(true);
      }
      return;
    }
    setDraft((prev) => ({
      ...prev,
      pledges: prev.pledges.map((p) =>
        p.id === receiptViewer.pledgeId
          ? { ...p, attachments: [...(p.attachments ?? []), att] }
          : p
      ),
    }));
    if (isPersisted && draft.id) {
      attachReportPledgeReceipt(draft.id, receiptViewer.pledgeId, att);
    } else {
      setDirty(true);
    }
  };

  const handleDeleteVaultReceipt = (att: FinanceReceiptAttachment) => {
    if (!receiptViewer || !perms.canAuditFinance) return;
    if (receiptViewer.kind === 'expense') {
      setDraft((prev) => ({
        ...prev,
        expenseReceipts: {
          ...(prev.expenseReceipts ?? {}),
          [receiptViewer.key]: (prev.expenseReceipts?.[receiptViewer.key] ?? []).filter(
            (item) => item.id !== att.id
          ),
        },
      }));
      if (isPersisted && draft.id) {
        removeReportExpenseReceipt(draft.id, receiptViewer.key, att.id);
      } else {
        setDirty(true);
      }
      return;
    }
    if (receiptViewer.kind === 'check') {
      setDraft((prev) => ({
        ...prev,
        checks: prev.checks.map((c) =>
          c.id === receiptViewer.checkId
            ? { ...c, attachments: (c.attachments ?? []).filter((item) => item.id !== att.id) }
            : c
        ),
      }));
      if (isPersisted && draft.id) {
        removeReportCheckReceipt(draft.id, receiptViewer.checkId, att.id);
      } else {
        setDirty(true);
      }
      return;
    }
    setDraft((prev) => ({
      ...prev,
      pledges: prev.pledges.map((p) =>
        p.id === receiptViewer.pledgeId
          ? { ...p, attachments: (p.attachments ?? []).filter((item) => item.id !== att.id) }
          : p
      ),
    }));
    if (isPersisted && draft.id) {
      removeReportPledgeReceipt(draft.id, receiptViewer.pledgeId, att.id);
    } else {
      setDirty(true);
    }
  };

  const handleReplaceVaultReceipt = (
    oldAtt: FinanceReceiptAttachment,
    newAtt: FinanceReceiptAttachment
  ) => {
    handleDeleteVaultReceipt(oldAtt);
    handleAddVaultReceipt(newAtt);
  };

  const handleToggleSignOff = (slot: FinancialTeamSignOffSlot) => {
    if (isLocked) return;
    const nowIso = new Date().toISOString();
    const next: WeekendFinancialReport = { ...draft };
    if (slot === 'admin') {
      next.signedByAdminAt = next.signedByAdminAt ? undefined : nowIso;
    } else if (slot === 'priest') {
      next.signedByPriestAt = next.signedByPriestAt ? undefined : nowIso;
    } else if (slot === 'setter_1') {
      next.signedBySetter1At = next.signedBySetter1At ? undefined : nowIso;
    } else if (slot === 'setter_2') {
      next.signedBySetter2At = next.signedBySetter2At ? undefined : nowIso;
    } else if (slot === 'setter_3') {
      next.signedBySetter3At = next.signedBySetter3At ? undefined : nowIso;
    }

    const nextTotals = computeWeekendFinancialTotals(next);
    if (next.status === 'draft' || next.status === 'returned_for_revision') {
      if (nextTotals.allTeamCertified) next.status = 'certified_by_team';
    } else if (next.status === 'certified_by_team' && !nextTotals.allTeamCertified) {
      next.status = 'draft';
    }

    setDraft(next);
    saveWeekendFinancialReport(next);
    setDirty(false);
    setFeedback({
      type: 'success',
      message: 'Team certification updated and saved to the Weekend Financial Report.',
    });
  };

  const handleSaveDraft = () => {
    const id = saveWeekendFinancialReport(draft);
    setDraft((prev) => ({ ...prev, id }));
    setDirty(false);
    setFeedback({
      type: 'success',
      message: 'Weekend Financial Report saved securely.',
    });
  };

  const handleSubmitToFinance = () => {
    const id = saveWeekendFinancialReport(draft);
    const res = submitWeekendFinancialReport(id, draft.adminSignerName || actorName);
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error || 'Unable to submit report.' });
      return;
    }
    setDraft((prev) => ({
      ...prev,
      id,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      submittedByName: draft.adminSignerName || actorName,
    }));
    setDirty(false);
    setFeedback({
      type: 'success',
      message:
        'Certified Weekend Financial Report submitted to the Finance Couple (Pillar 4: Structure).',
    });
  };

  const handleAuditDecision = (decision: 'approve' | 'return') => {
    const id = saveWeekendFinancialReport(draft);
    const res = auditWeekendFinancialReport(
      id,
      decision,
      actorName,
      actorProfileId,
      auditNotes
    );
    if (!res.ok) {
      setFeedback({ type: 'error', message: res.error || 'Unable to record audit decision.' });
      return;
    }
    setDraft((prev) => ({
      ...prev,
      id,
      status: decision === 'approve' ? 'audited_approved' : 'returned_for_revision',
      financeAuditedBy: actorProfileId,
      financeAuditedByName: actorName,
      financeAuditNotes: auditNotes.trim() || prev.financeAuditNotes,
      auditedAt: new Date().toISOString(),
    }));
    setDirty(false);
    setFeedback({
      type: 'success',
      message:
        decision === 'approve'
          ? 'Report reviewed, confirmed, and lovingly recorded in the Diocesan Stewardship Ledger.'
          : 'Report returned to the Weekend Admin Couple with revision notes.',
    });
  };

  const signOffSlots: Array<{
    slot: FinancialTeamSignOffSlot;
    roleLabel: string;
    subtitle: string;
    nameKey:
      | 'adminSignerName'
      | 'priestSignerName'
      | 'setter1SignerName'
      | 'setter2SignerName'
      | 'setter3SignerName';
    signedAt?: string;
  }> = [
    {
      slot: 'admin',
      roleLabel: 'Weekend Admin Couple (Prepared By)',
      subtitle: 'Responsible for closed-door counting and retreat house settlement',
      nameKey: 'adminSignerName',
      signedAt: draft.signedByAdminAt,
    },
    {
      slot: 'priest',
      roleLabel: 'Weekend Team Priest',
      subtitle: 'Ecclesial witness & presenting team certifier',
      nameKey: 'priestSignerName',
      signedAt: draft.signedByPriestAt,
    },
    {
      slot: 'setter_1',
      roleLabel: '1st Setter Couple',
      subtitle: 'Presenting couple witness & certifier',
      nameKey: 'setter1SignerName',
      signedAt: draft.signedBySetter1At,
    },
    {
      slot: 'setter_2',
      roleLabel: '2nd Setter Couple',
      subtitle: 'Presenting couple witness & certifier',
      nameKey: 'setter2SignerName',
      signedAt: draft.signedBySetter2At,
    },
    {
      slot: 'setter_3',
      roleLabel: '3rd Setter Couple',
      subtitle: 'Presenting couple witness & certifier',
      nameKey: 'setter3SignerName',
      signedAt: draft.signedBySetter3At,
    },
  ];

  const isExcess = totals.cashPosition >= 0;
  const isNetPositive = totals.netFinancialPosition >= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-2 sm:p-4 backdrop-blur-sm overflow-y-auto print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="relative my-auto flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 print:max-h-none print:shadow-none print:border-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header — Close button pinned strictly at upper-right */}
        <div className="relative bg-gradient-to-r from-[#CB333B] via-[#b82c34] to-[#53565A] pl-5 pr-16 py-4 text-white shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#F0B323]">
              <HeartHandshake className="h-3.5 w-3.5" />
              WWME Philippines Official Form
            </span>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
            >
              {statusMeta.label}
            </span>
            {dirty && (
              <span className="inline-flex items-center rounded-full bg-[#F0B323] px-2 py-0.5 text-[10px] font-extrabold text-slate-900">
                Unsaved Changes
              </span>
            )}
          </div>
          <h2 className="mt-1.5 text-lg sm:text-xl font-extrabold tracking-tight">
            Weekend Financial Report — {formatWeekendName(weekend.startDate)}
          </h2>
          <p className="text-xs text-white/85 mt-0.5">
            {weekend.startDate} to {weekend.endDate} · {weekend.venueName} · Diocese of Parañaque
          </p>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Weekend Financial Report modal"
            className="absolute right-3 top-3 z-10 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 transition print:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Financial Position Ticker */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 shrink-0">
          <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Weekend Take
            </p>
            <p className="text-sm font-extrabold text-slate-900 mt-0.5">
              {formatPeso(totals.totalWeekendTake)}
            </p>
          </div>
          <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Funds Available (a)
            </p>
            <p className="text-sm font-extrabold text-[#00A3AD] mt-0.5">
              {formatPeso(totals.fundsAvailable)}
            </p>
          </div>
          <div className="rounded-lg bg-white border border-slate-200 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Total Expenses (b)
            </p>
            <p className="text-sm font-extrabold text-[#53565A] mt-0.5">
              {formatPeso(totals.totalExpenses)}
            </p>
          </div>
          <div
            className={`rounded-lg border px-3 py-2 ${
              isExcess
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-red-50 border-red-200'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
              Cash Pos. (a − b)
            </p>
            <p
              className={`text-sm font-extrabold mt-0.5 ${
                isExcess ? 'text-emerald-700' : 'text-[#CB333B]'
              }`}
            >
              {formatPeso(totals.cashPosition, true)}
            </p>
          </div>
          <div className="rounded-lg bg-amber-50/70 border border-amber-200 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Receivables (c)
            </p>
            <p className="text-sm font-extrabold text-amber-900 mt-0.5">
              {formatPeso(totals.receivables)}
            </p>
          </div>
          <div
            className={`rounded-lg border px-3 py-2 ${
              isNetPositive
                ? 'bg-emerald-600 border-emerald-700 text-white'
                : 'bg-[#CB333B] border-red-800 text-white'
            }`}
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-white/85">
              Net Position (a−b+c)
            </p>
            <p className="text-sm font-extrabold mt-0.5">
              {formatPeso(totals.netFinancialPosition, true)}
            </p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-2.5 shrink-0 print:hidden">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('take')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'take'
                  ? 'bg-[#CB333B] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Banknote className="h-3.5 w-3.5" />
              Part I: Cash &amp; Take Counter
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('expenses')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'expenses'
                  ? 'bg-[#CB333B] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              Part II: Expenses &amp; Summary
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('certification')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'certification'
                  ? 'bg-[#CB333B] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <FileCheck2 className="h-3.5 w-3.5" />
              Certification &amp; Finance Audit
              <span
                className={`ml-1 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                  totals.allTeamCertified
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-400 text-slate-900'
                }`}
              >
                {(draft.signedByAdminAt ? 1 : 0) + totals.teamSignedCount}/5
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Form
          </button>
        </div>

        {/* Single-Modal View Swap: Receipt Vault Viewer (Finance & ZET Only) OR Report Body */}
        {receiptViewer && perms.canAuditFinance ? (
          <div className="flex-1 overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3">
              <button
                type="button"
                onClick={() => setReceiptViewer(null)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#CB333B] hover:bg-red-50 transition"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Back to Financial Report</span>
              </button>
              <span className="text-xs font-extrabold text-slate-800">
                Receipts · {receiptViewer.label}
              </span>
            </div>
            {(() => {
              const purgedStamp =
                receiptViewer.kind === 'expense'
                  ? draft.expenseReceiptsPurged?.[receiptViewer.key]
                  : receiptViewer.kind === 'check'
                    ? draft.checks.find((c) => c.id === receiptViewer.checkId)?.proofPurged
                    : draft.pledges.find((p) => p.id === receiptViewer.pledgeId)?.proofPurged;
              return currentViewerAttachments.length === 0 && purgedStamp ? (
                <div className="px-5 pt-4">
                  <ProofPurgedBadge stamp={purgedStamp} />
                </div>
              ) : null;
            })()}
            <SingleModalReceiptViewerPane
              attachments={currentViewerAttachments}
              canManage={perms.canAuditFinance}
              uploadKind="finance_receipt"
              uploadedByName={actorName}
              maxFiles={5}
              onAddMore={handleAddVaultReceipt}
              onReplace={handleReplaceVaultReceipt}
              onDelete={handleDeleteVaultReceipt}
            />
          </div>
        ) : (
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Strict Confidentiality Protocol Notice */}
          <div className="rounded-xl border border-[#F0B323]/60 bg-[#F0B323]/12 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Lock className="h-4 w-4 text-[#7A5800] shrink-0 mt-0.5" />
              <div className="text-xs text-slate-800 leading-relaxed">
                <span className="font-extrabold text-[#7A5800]">
                  Sacred Confidentiality of the Talk 12 Love Offering:
                </span>{' '}
                Counting is conducted privately behind closed doors by the Weekend Presenting Team
                (3 presenting couples &amp; team priest). Individual gifts remain sacred,
                anonymous, and are never shared.
              </div>
            </div>
            <label className="inline-flex items-center gap-2 shrink-0 cursor-pointer rounded-lg bg-white border border-amber-300 px-3 py-1.5 text-xs font-bold text-slate-800">
              <input
                type="checkbox"
                checked={draft.confidentialityAcknowledged}
                disabled={!canEditNumbers}
                onChange={(e) =>
                  patchDraft({ confidentialityAcknowledged: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 accent-[#CB333B]"
              />
              Confidentiality Observed
            </label>
          </div>

          {/* Returned for Revision Alert */}
          {draft.status === 'returned_for_revision' && draft.financeAuditNotes && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-[#CB333B] shrink-0 mt-0.5" />
              <div className="text-xs text-red-900">
                <p className="font-extrabold">
                  Returned by Finance Couple ({draft.financeAuditedByName || 'Pillar 4'})
                </p>
                <p className="mt-0.5">{draft.financeAuditNotes}</p>
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-[#CB333B]'
              }`}
            >
              <span>{feedback.message}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-current opacity-70 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* TAB 1: PART I — WEEKEND TAKE REPORT */}
          {activeTab === 'take' && (
            <div className="space-y-5">
              {/* 1. Cash Collections Denomination Counter */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      1. Cash Collections (Denomination Breakdown)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Count sealed Talk 12 Love Offering envelopes by Philippine Peso bill
                      denomination.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Total Cash Collections
                    </span>
                    <span className="text-base font-extrabold text-[#CB333B]">
                      {formatPeso(totals.totalCashCollections)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
                  {DENOMINATIONS.map((denom) => {
                    const pcs = draft[denom.key] || 0;
                    const subtotal = pcs * denom.value;
                    return (
                      <div
                        key={denom.key}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${denom.accent}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-base font-extrabold">{denom.label}</span>
                          <span className="text-xs font-bold opacity-80">
                            = {formatPeso(subtotal)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!canEditNumbers || pcs <= 0}
                            onClick={() => adjustDenom(denom.key, pcs - 1)}
                            aria-label={`Decrease ${denom.label} pieces`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={pcs}
                            disabled={!canEditNumbers}
                            onChange={(e) =>
                              adjustDenom(denom.key, parseInt(e.target.value || '0', 10))
                            }
                            className="h-8 w-full rounded-lg border border-slate-300 bg-white px-2 text-center text-sm font-extrabold text-slate-900 focus:border-[#CB333B] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={!canEditNumbers}
                            onClick={() => adjustDenom(denom.key, pcs + 1)}
                            aria-label={`Increase ${denom.label} pieces`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <span className="text-[11px] font-semibold opacity-75 shrink-0">
                            pcs
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 2. Check Collections Registry */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      2. Check Collections (Current &amp; Post-Dated Checks)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Current Checks add to Funds Available (a). Post-Dated Checks (PDCs) are
                      tracked under Receivables (c).
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right text-[11px]">
                      <span className="text-slate-500">Current: </span>
                      <span className="font-extrabold text-[#00A3AD]">
                        {formatPeso(totals.totalCurrentChecks)}
                      </span>
                      <span className="mx-1.5 text-slate-300">|</span>
                      <span className="text-slate-500">PDC: </span>
                      <span className="font-extrabold text-amber-700">
                        {formatPeso(totals.totalPostDatedChecks)}
                      </span>
                    </div>
                    {canEditNumbers && (
                      <button
                        type="button"
                        onClick={addCheckRow}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#00A3AD] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#008b94] transition"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Check
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  {draft.checks.length === 0 ? (
                    <p className="px-4 py-5 text-center text-xs text-slate-500">
                      No check collections recorded for this Weekend.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2">Check Date</th>
                          <th className="px-3 py-2">Bank Name</th>
                          <th className="px-3 py-2">Check No.</th>
                          <th className="px-3 py-2 text-center">Post-Dated?</th>
                          <th className="px-3 py-2 text-right">Amount (₱)</th>
                          <th className="px-3 py-2 text-center">Cleared?</th>
                          {perms.canAuditFinance && (
                            <th className="px-3 py-2 text-right print:hidden">Proof</th>
                          )}
                          {canEditNumbers && <th className="px-2 py-2" />}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {draft.checks.map((chk) => (
                          <tr key={chk.id} className="hover:bg-slate-50/60">
                            <td className="px-3 py-2">
                              <input
                                type="date"
                                value={chk.checkDate}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updateCheckRow(chk.id, { checkDate: e.target.value })
                                }
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                placeholder="e.g. BPI BF Homes"
                                value={chk.bankName}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updateCheckRow(chk.id, { bankName: e.target.value })
                                }
                                className="w-full min-w-[130px] rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                placeholder="0012345"
                                value={chk.checkNumber}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updateCheckRow(chk.id, { checkNumber: e.target.value })
                                }
                                className="w-28 rounded border border-slate-300 px-2 py-1 text-xs font-mono"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={chk.isPostDated}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updateCheckRow(chk.id, { isPostDated: e.target.checked })
                                }
                                className="h-4 w-4 accent-[#F0B323]"
                              />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <input
                                type="number"
                                min={0}
                                step="100"
                                value={chk.amount}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updateCheckRow(chk.id, {
                                    amount: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-28 rounded border border-slate-300 px-2 py-1 text-right text-xs font-bold"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={chk.cleared}
                                disabled={!canEditNumbers && !perms.canAuditFinance}
                                onChange={(e) =>
                                  updateCheckRow(chk.id, { cleared: e.target.checked })
                                }
                                className="h-4 w-4 accent-emerald-600"
                              />
                            </td>
                            {perms.canAuditFinance && (
                              <td className="px-3 py-2 text-right print:hidden">
                                <ReceiptCountPill
                                  count={chk.attachments?.length ?? 0}
                                  showWhenEmpty
                                  compact
                                  onClick={() =>
                                    setReceiptViewer({
                                      kind: 'check',
                                      checkId: chk.id,
                                      label: `Check ${chk.bankName || ''} #${chk.checkNumber || '—'}`.trim(),
                                    })
                                  }
                                />
                              </td>
                            )}
                            {canEditNumbers && (
                              <td className="px-2 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => removeCheckRow(chk.id)}
                                  aria-label="Remove check row"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-[#CB333B]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </section>

              {/* 3. Committed Pledges Registry */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-4 py-3 border-b border-slate-200">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      3. Committed Pledges (Receivables)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Keep donor labels anonymous (&ldquo;Anonymous Member&rdquo;) unless a
                      receipt reference is voluntarily requested.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-extrabold text-amber-800">
                      Total Pledges: {formatPeso(totals.totalPledges)}
                    </span>
                    {canEditNumbers && (
                      <button
                        type="button"
                        onClick={addPledgeRow}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F0B323] px-2.5 py-1.5 text-xs font-extrabold text-slate-900 hover:bg-amber-400 transition"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Pledge
                      </button>
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  {draft.pledges.length === 0 ? (
                    <p className="px-4 py-5 text-center text-xs text-slate-500">
                      No committed pledges recorded for this Weekend.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50/70 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2">Donor Identifier / Label</th>
                          <th className="px-3 py-2">Target Fulfillment Date</th>
                          <th className="px-3 py-2 text-right">Amount (₱)</th>
                          <th className="px-3 py-2 text-center">Fulfilled?</th>
                          {perms.canAuditFinance && (
                            <th className="px-3 py-2 text-right print:hidden">Proof</th>
                          )}
                          {canEditNumbers && <th className="px-2 py-2" />}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {draft.pledges.map((plg) => (
                          <tr key={plg.id} className="hover:bg-slate-50/60">
                            <td className="px-3 py-2">
                              <input
                                type="text"
                                placeholder="Anonymous Member"
                                value={plg.donorLabel}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updatePledgeRow(plg.id, { donorLabel: e.target.value })
                                }
                                className="w-full min-w-[160px] rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2">
                              <input
                                type="date"
                                value={plg.targetFulfillmentDate}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updatePledgeRow(plg.id, {
                                    targetFulfillmentDate: e.target.value,
                                  })
                                }
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </td>
                            <td className="px-3 py-2 text-right">
                              <input
                                type="number"
                                min={0}
                                step="100"
                                value={plg.amount}
                                disabled={!canEditNumbers}
                                onChange={(e) =>
                                  updatePledgeRow(plg.id, {
                                    amount: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-28 rounded border border-slate-300 px-2 py-1 text-right text-xs font-bold"
                              />
                            </td>
                            <td className="px-3 py-2 text-center">
                              <input
                                type="checkbox"
                                checked={plg.isFulfilled}
                                disabled={!canEditNumbers && !perms.canAuditFinance}
                                onChange={(e) =>
                                  updatePledgeRow(plg.id, { isFulfilled: e.target.checked })
                                }
                                className="h-4 w-4 accent-emerald-600"
                              />
                            </td>
                            {perms.canAuditFinance && (
                              <td className="px-3 py-2 text-right print:hidden">
                                <ReceiptCountPill
                                  count={plg.attachments?.length ?? 0}
                                  showWhenEmpty
                                  compact
                                  onClick={() =>
                                    setReceiptViewer({
                                      kind: 'pledge',
                                      pledgeId: plg.id,
                                      label: `Pledge · ${plg.donorLabel}`,
                                    })
                                  }
                                />
                              </td>
                            )}
                            {canEditNumbers && (
                              <td className="px-2 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => removePledgeRow(plg.id)}
                                  aria-label="Remove pledge row"
                                  className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-[#CB333B]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </section>

              {/* Part I Grand Total */}
              <div className="rounded-xl bg-[#53565A] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                    Part I Summary — Total Weekend Take
                  </p>
                  <p className="text-xs text-white/85">
                    Cash ({formatPeso(totals.totalCashCollections)}) + Checks (
                    {formatPeso(totals.totalChecks)}) + Committed Pledges (
                    {formatPeso(totals.totalPledges)})
                  </p>
                </div>
                <p className="text-xl font-extrabold text-[#F0B323]">
                  {formatPeso(totals.totalWeekendTake)}
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: PART II — WEEKEND FINANCIAL SUMMARY REPORT */}
          {activeTab === 'expenses' && (
            <div className="space-y-5">
              {/* Funds Available (a) */}
              <div className="rounded-xl border border-[#00A3AD]/35 bg-[#00A3AD]/8 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    1. Funds Available (a)
                  </h3>
                  <p className="text-xs text-slate-600">
                    Total Cash Collections ({formatPeso(totals.totalCashCollections)}) + Current
                    Checks ({formatPeso(totals.totalCurrentChecks)})
                  </p>
                </div>
                <p className="text-lg font-extrabold text-[#007a82]">
                  {formatPeso(totals.fundsAvailable)}
                </p>
              </div>

              {/* 2. Itemized Weekend Expenses (b) */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Building2 className="h-4 w-4 text-[#CB333B]" />
                      2. Itemized Weekend Expenses (b)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Enter actual retreat house billing, supplies, priest honorarium, and
                      operating disbursements.
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Total Expenses (b)
                    </span>
                    <span className="text-base font-extrabold text-slate-900">
                      {formatPeso(totals.totalExpenses)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 p-4 space-y-4">
                  {/* A. Board & Lodging */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#CB333B]">
                        A. Board &amp; Lodging (Retreat House / Venue)
                      </h4>
                      <div className="flex items-center gap-2">
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.A_lodging?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'A_lodging',
                                label: 'A. Board & Lodging',
                              })
                            }
                          />
                        )}
                        <span className="text-xs font-extrabold text-slate-800">
                          Subtotal: {formatPeso(totals.totalBoardAndLodging)}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {/* Team Lodging */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-xs font-bold text-slate-800">Team Couples Lodging</p>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11px] text-slate-600">
                            Couples
                            <input
                              type="number"
                              min={0}
                              value={draft.teamCouplesCount}
                              disabled={!canEditNumbers}
                              onChange={(e) => {
                                const count = Math.max(0, Number(e.target.value) || 0);
                                patchDraft({
                                  teamCouplesCount: count,
                                  expenseTeamLodging: count * (draft.teamLodgingRate || 0),
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                          </label>
                          <label className="text-[11px] text-slate-600">
                            Rate / Couple (₱)
                            <input
                              type="number"
                              min={0}
                              step="100"
                              value={draft.teamLodgingRate}
                              disabled={!canEditNumbers}
                              onChange={(e) => {
                                const rate = Math.max(0, Number(e.target.value) || 0);
                                patchDraft({
                                  teamLodgingRate: rate,
                                  expenseTeamLodging: (draft.teamCouplesCount || 0) * rate,
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                          </label>
                        </div>
                        <label className="block text-[11px] text-slate-600">
                          Actual Amount (₱)
                          <input
                            type="number"
                            min={0}
                            value={draft.expenseTeamLodging}
                            disabled={!canEditNumbers}
                            onChange={(e) =>
                              patchDraft({
                                expenseTeamLodging: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-extrabold text-slate-900"
                          />
                        </label>
                      </div>

                      {/* Candidate Lodging */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-xs font-bold text-slate-800">
                          Participant Couples Lodging
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11px] text-slate-600">
                            Couples
                            <input
                              type="number"
                              min={0}
                              value={draft.candidateCouplesCount}
                              disabled={!canEditNumbers}
                              onChange={(e) => {
                                const count = Math.max(0, Number(e.target.value) || 0);
                                patchDraft({
                                  candidateCouplesCount: count,
                                  expenseCandidateLodging:
                                    count * (draft.candidateLodgingRate || 0),
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                          </label>
                          <label className="text-[11px] text-slate-600">
                            Rate / Couple (₱)
                            <input
                              type="number"
                              min={0}
                              step="100"
                              value={draft.candidateLodgingRate}
                              disabled={!canEditNumbers}
                              onChange={(e) => {
                                const rate = Math.max(0, Number(e.target.value) || 0);
                                patchDraft({
                                  candidateLodgingRate: rate,
                                  expenseCandidateLodging:
                                    (draft.candidateCouplesCount || 0) * rate,
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                          </label>
                        </div>
                        <label className="block text-[11px] text-slate-600">
                          Actual Amount (₱)
                          <input
                            type="number"
                            min={0}
                            value={draft.expenseCandidateLodging}
                            disabled={!canEditNumbers}
                            onChange={(e) =>
                              patchDraft({
                                expenseCandidateLodging: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-extrabold text-slate-900"
                          />
                        </label>
                      </div>

                      {/* Clergy Lodging */}
                      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
                        <p className="text-xs font-bold text-slate-800">
                          Priest / Religious Lodging
                        </p>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="text-[11px] text-slate-600">
                            Clergy
                            <input
                              type="number"
                              min={0}
                              value={draft.priestCount}
                              disabled={!canEditNumbers}
                              onChange={(e) => {
                                const count = Math.max(0, Number(e.target.value) || 0);
                                patchDraft({
                                  priestCount: count,
                                  expensePriestLodging: count * (draft.priestLodgingRate || 0),
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                          </label>
                          <label className="text-[11px] text-slate-600">
                            Rate / Person (₱)
                            <input
                              type="number"
                              min={0}
                              step="100"
                              value={draft.priestLodgingRate}
                              disabled={!canEditNumbers}
                              onChange={(e) => {
                                const rate = Math.max(0, Number(e.target.value) || 0);
                                patchDraft({
                                  priestLodgingRate: rate,
                                  expensePriestLodging: (draft.priestCount || 0) * rate,
                                });
                              }}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-xs font-bold"
                            />
                          </label>
                        </div>
                        <label className="block text-[11px] text-slate-600">
                          Actual Amount (₱)
                          <input
                            type="number"
                            min={0}
                            value={draft.expensePriestLodging}
                            disabled={!canEditNumbers}
                            onChange={(e) =>
                              patchDraft({
                                expensePriestLodging: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-right text-xs font-extrabold text-slate-900"
                          />
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* B–G Operating Line Items */}
                  <div className="pt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          B. Supplies &amp; Materials
                        </span>
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.B_supplies?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'B_supplies',
                                label: 'B. Supplies & Materials',
                              })
                            }
                          />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Workbooks, pens, name tags, badges, folders &amp; stationery
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="50"
                        value={draft.expenseSupplies}
                        disabled={!canEditNumbers}
                        onChange={(e) =>
                          patchDraft({
                            expenseSupplies: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs font-extrabold text-slate-900"
                      />
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          C. Additional Food, Drinks &amp; Toiletries
                        </span>
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.C_food?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'C_food',
                                label: 'C. Food, Drinks & Toiletries',
                              })
                            }
                          />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Coffee station, snacks, drinking water &amp; room toiletries
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="50"
                        value={draft.expenseFoodToiletries}
                        disabled={!canEditNumbers}
                        onChange={(e) =>
                          patchDraft({
                            expenseFoodToiletries: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs font-extrabold text-slate-900"
                      />
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          D. Priest&apos;s Honorarium / Stipend
                        </span>
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.D_stipend?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'D_stipend',
                                label: "D. Priest's Stipend",
                              })
                            }
                          />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Canonical love gift / stipend for the Weekend Team Priest
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="500"
                        value={draft.expensePriestStipend}
                        disabled={!canEditNumbers}
                        onChange={(e) =>
                          patchDraft({
                            expensePriestStipend: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs font-extrabold text-slate-900"
                      />
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3 flex flex-col justify-between gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800">
                          E. Conference Room Rental
                        </span>
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.E_conference?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'E_conference',
                                label: 'E. Conference Room Rental',
                              })
                            }
                          />
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Session hall, chapel audio/AV, or parish function room fee
                      </span>
                      <input
                        type="number"
                        min={0}
                        step="100"
                        value={draft.expenseConferenceHall}
                        disabled={!canEditNumbers}
                        onChange={(e) =>
                          patchDraft({
                            expenseConferenceHall: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs font-extrabold text-slate-900"
                      />
                    </div>

                    {/* F. Air-Conditioning Utility Fees */}
                    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-800 block">
                            F. Air-Conditioning Utility Fees
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Number of rooms × per-room utility rate
                          </span>
                        </div>
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.F_aircon?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'F_aircon',
                                label: 'F. Air-Conditioning Fees',
                              })
                            }
                          />
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <label className="text-[11px] text-slate-600">
                          Rooms
                          <input
                            type="number"
                            min={0}
                            value={draft.airconRoomsCount}
                            disabled={!canEditNumbers}
                            onChange={(e) => {
                              const rooms = Math.max(0, Number(e.target.value) || 0);
                              patchDraft({
                                airconRoomsCount: rooms,
                                expenseAirconFee: rooms * (draft.airconRoomRate || 0),
                              });
                            }}
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                          />
                        </label>
                        <label className="text-[11px] text-slate-600">
                          Rate (₱)
                          <input
                            type="number"
                            min={0}
                            step="50"
                            value={draft.airconRoomRate}
                            disabled={!canEditNumbers}
                            onChange={(e) => {
                              const rate = Math.max(0, Number(e.target.value) || 0);
                              patchDraft({
                                airconRoomRate: rate,
                                expenseAirconFee: (draft.airconRoomsCount || 0) * rate,
                              });
                            }}
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-xs font-bold"
                          />
                        </label>
                        <label className="text-[11px] text-slate-600">
                          Total (₱)
                          <input
                            type="number"
                            min={0}
                            value={draft.expenseAirconFee}
                            disabled={!canEditNumbers}
                            onChange={(e) =>
                              patchDraft({
                                expenseAirconFee: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-right text-xs font-extrabold text-slate-900"
                          />
                        </label>
                      </div>
                    </div>

                    {/* G. Other Miscellaneous Expenses */}
                    <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-800 block">
                          G. Other Miscellaneous Expenses
                        </span>
                        {perms.canAuditFinance && (
                          <ReceiptCountPill
                            count={draft.expenseReceipts?.G_other?.length ?? 0}
                            showWhenEmpty
                            compact
                            className="print:hidden"
                            onClick={() =>
                              setReceiptViewer({
                                kind: 'expense',
                                key: 'G_other',
                                label: 'G. Other Miscellaneous Expenses',
                              })
                            }
                          />
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Description (flowers, gratuities, etc.)"
                          value={draft.expenseOtherDescription}
                          disabled={!canEditNumbers}
                          onChange={(e) =>
                            patchDraft({ expenseOtherDescription: e.target.value })
                          }
                          className="sm:col-span-2 rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={0}
                          step="50"
                          value={draft.expenseOtherAmount}
                          disabled={!canEditNumbers}
                          onChange={(e) =>
                            patchDraft({
                              expenseOtherAmount: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="rounded border border-slate-300 px-2.5 py-1.5 text-right text-xs font-extrabold text-slate-900"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* Part II Canonical Summary Reconciliation Card */}
              <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                  Weekend Financial Summary Reconciliation
                </h3>
                <div className="divide-y divide-slate-200 text-xs">
                  <div className="flex items-center justify-between py-2">
                    <span className="font-semibold text-slate-700">
                      (a) Funds Available (Cash + Current Checks)
                    </span>
                    <span className="font-extrabold text-slate-900">
                      {formatPeso(totals.fundsAvailable)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="font-semibold text-slate-700">
                      (b) Less: Total Itemized Weekend Expenses (A–G)
                    </span>
                    <span className="font-extrabold text-slate-900">
                      ({formatPeso(totals.totalExpenses)})
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2.5">
                    <span className="font-extrabold text-slate-900">
                      Weekend Cash Position (a − b)
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 font-extrabold ${
                        isExcess
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-[#CB333B]'
                      }`}
                    >
                      {isExcess ? 'Excess' : 'Deficit'}: {formatPeso(totals.cashPosition, true)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="font-semibold text-slate-700">
                      (c) Add: Weekend Receivables (Post-Dated Checks + Committed Pledges)
                    </span>
                    <span className="font-extrabold text-amber-800">
                      {formatPeso(totals.receivables)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-3 text-sm">
                    <span className="font-extrabold text-slate-900">
                      Net Weekend Financial Position (a − b + c)
                    </span>
                    <span
                      className={`text-base font-extrabold ${
                        isNetPositive ? 'text-emerald-700' : 'text-[#CB333B]'
                      }`}
                    >
                      {formatPeso(totals.netFinancialPosition, true)}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: DIGITAL TEAM CERTIFICATION & FINANCE AUDIT */}
          {activeTab === 'certification' && (
            <div className="space-y-5">
              {/* Digital Team Certification Checklist */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                      <ClipboardCheck className="h-4 w-4 text-[#CB333B]" />
                      Digital Presenting Team Certification
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Per WWME Philippines Guidelines, the Admin Couple prepares the report and
                      all 4 presenting team units certify its accuracy prior to Finance Couple
                      submission.
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-extrabold ${
                      totals.allTeamCertified
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {totals.allTeamCertified
                      ? 'All 5 Signatures Complete'
                      : `${(draft.signedByAdminAt ? 1 : 0) + totals.teamSignedCount} of 5 Certified`}
                  </span>
                </div>

                <div className="divide-y divide-slate-100">
                  {signOffSlots.map((item) => {
                    const signed = Boolean(item.signedAt);
                    return (
                      <div
                        key={item.slot}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            {signed ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            ) : (
                              <div className="h-4 w-4 rounded-full border-2 border-slate-300 shrink-0" />
                            )}
                            <span className="text-xs font-extrabold text-slate-900">
                              {item.roleLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 pl-6">{item.subtitle}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pl-6 sm:pl-0">
                          <input
                            type="text"
                            value={draft[item.nameKey]}
                            disabled={!canEditNumbers}
                            onChange={(e) => patchDraft({ [item.nameKey]: e.target.value })}
                            className="w-52 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                          />
                          <div className="text-right min-w-[130px]">
                            <span
                              className={`block text-[10px] font-bold ${
                                signed ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {formatDateTime(item.signedAt)}
                            </span>
                          </div>
                          {perms.canCertifyTeam && draft.status !== 'audited_approved' && (
                            <button
                              type="button"
                              onClick={() => handleToggleSignOff(item.slot)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                                signed
                                  ? 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                                  : 'bg-[#00A3AD] text-white hover:bg-[#008b94]'
                              }`}
                            >
                              {signed ? 'Revoke' : 'Certify'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Admin Submission Box */}
              {perms.canPrepareAndEdit &&
                draft.status !== 'submitted' &&
                draft.status !== 'audited_approved' && (
                  <div className="rounded-xl border border-[#CB333B]/25 bg-red-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs font-extrabold text-slate-900">
                        Submit Certified Report to Finance Couple (Pillar 4: Structure)
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Requires closed-door confidentiality acknowledgment and all 5 team digital
                        certifications. Sends an immediate notification to Pillar 4 Finance &amp;
                        ZET.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSubmitToFinance}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#CB333B] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#b02b32] transition shrink-0"
                    >
                      🕊️ Finalize &amp; Submit to Finance Couple
                    </button>
                  </div>
                )}

              {/* Finance Couple Audit & Approval Panel */}
              <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="bg-slate-900 px-4 py-3 text-white flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-[#F0B323]" />
                    <div>
                      <h3 className="text-sm font-extrabold">
                        Pillar 4: Finance Couple Stewardship Review
                      </h3>
                      <p className="text-[11px] text-white/75">
                        Confirm retreat house receipts, post-dated checks, and settlement details
                        before recording in the Diocesan Stewardship Ledger.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  {draft.auditedAt && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
                      <span>
                        <strong>Last Stewardship Review:</strong> {draft.financeAuditedByName || 'Finance Couple'}{' '}
                        ({formatDateTime(draft.auditedAt)})
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {draft.status === 'audited_approved' && (
                          <span className="rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                            Posted to Diocesan Treasury Ledger ✓
                          </span>
                        )}
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.shortLabel}
                        </span>
                      </div>
                    </div>
                  )}

                  {(perms.canAuditFinance || draft.status === 'returned_for_revision') && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Finance Couple Notes &amp; Receipt Verification
                      </label>
                      <textarea
                        rows={3}
                        value={auditNotes}
                        disabled={!perms.canAuditFinance}
                        onChange={(e) => setAuditNotes(e.target.value)}
                        placeholder="Record retreat house OR numbers, deposit reference, or helpful notes for the Weekend Admin Couple..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-[#00A3AD] focus:outline-none disabled:bg-slate-50"
                      />
                    </div>
                  )}

                  {perms.canAuditFinance ? (
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleAuditDecision('return')}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#CB333B] bg-white px-3.5 py-2 text-xs font-extrabold text-[#CB333B] hover:bg-red-50 transition"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Return to Admin with Notes
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAuditDecision('approve')}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-emerald-700 shadow-sm transition"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Confirm &amp; Record in Diocesan Ledger
                      </button>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500">
                      Stewardship review and confirmation are entrusted to our Finance Couple
                      (Pillar 4: Structure) and ZET.
                    </p>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
        )}

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 shrink-0 print:hidden">
          <div className="text-[11px] text-slate-500">
            Prepared by: <strong className="text-slate-700">{draft.preparedByName}</strong>
            {draft.submittedAt && (
              <>
                {' '}
                · Submitted {formatDateTime(draft.submittedAt)}
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canEditNumbers && (
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#53565A] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
