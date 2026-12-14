'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, Lock, Wallet, X } from 'lucide-react';
import { Button, Input } from '@/components/ui/primitives';
import { formatPHP } from '@/lib/utils';
import type { WeekendOperationalFinance, WeekendRegistration } from '@/types/communio';

interface OperationalFinanceModalProps {
  open: boolean;
  weekendId: string;
  weekendLabel: string;
  finance: WeekendOperationalFinance;
  registrations: WeekendRegistration[];
  sundayTakeReportStatus: 'pending' | 'submitted_to_finance';
  canEdit: boolean;
  onClose: () => void;
  onSave: (finance: WeekendOperationalFinance) => Promise<void> | void;
}

export function computeRegistrationFeeSummary(
  registrations: WeekendRegistration[],
  perCoupleRate: number
) {
  const active = registrations.filter((r) => r.status !== 'cancelled');
  const paidCount = active.filter((r) => r.registrationFeeStatus === 'paid').length;
  const partialCount = active.filter((r) => r.registrationFeeStatus === 'partial').length;
  const unpaidCount = active.filter((r) => r.registrationFeeStatus === 'unpaid').length;
  const waivedCount = active.filter((r) => r.registrationFeeStatus === 'waived_sponsored').length;

  const billableCount = active.filter(
    (r) => r.registrationFeeStatus !== 'waived_sponsored'
  ).length;
  const totalCollected = active.reduce((sum, r) => sum + Math.max(0, Number(r.amountPaid || 0)), 0);
  const expectedTotal = billableCount * Math.max(0, Number(perCoupleRate || 0));
  const pendingBalance = Math.max(0, expectedTotal - totalCollected);

  return {
    activeCount: active.length,
    billableCount,
    paidCount,
    partialCount,
    unpaidCount,
    waivedCount,
    totalCollected,
    expectedTotal,
    pendingBalance,
  };
}

function OperationalFinanceFormBody({
  finance,
  registrations,
  sundayTakeReportStatus,
  canEdit,
  onClose,
  onSave,
}: Omit<OperationalFinanceModalProps, 'open' | 'weekendId' | 'weekendLabel'>) {
  const [draft, setDraft] = useState<WeekendOperationalFinance>(() => ({
    perCoupleRate: finance.perCoupleRate,
    venueDepositPaid: finance.venueDepositPaid,
    venueBalanceDue: finance.venueBalanceDue,
    suppliesBudget: finance.suppliesBudget,
    paraphernaliaBudget: finance.paraphernaliaBudget ?? 0,
    marketingBudget: finance.marketingBudget ?? 0,
    notes: finance.notes ?? '',
  }));
  const [saving, setSaving] = useState(false);

  const feeSummary = computeRegistrationFeeSummary(registrations, draft.perCoupleRate);
  const totalOperationalBudget =
    Math.max(0, draft.suppliesBudget) +
    Math.max(0, draft.paraphernaliaBudget ?? 0) +
    Math.max(0, draft.marketingBudget ?? 0);
  const totalRetreatHouseCost =
    Math.max(0, draft.venueDepositPaid) + Math.max(0, draft.venueBalanceDue);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      await onSave({
        perCoupleRate: Math.max(0, Number(draft.perCoupleRate || 0)),
        venueDepositPaid: Math.max(0, Number(draft.venueDepositPaid || 0)),
        venueBalanceDue: Math.max(0, Number(draft.venueBalanceDue || 0)),
        suppliesBudget: Math.max(0, Number(draft.suppliesBudget || 0)),
        paraphernaliaBudget: Math.max(0, Number(draft.paraphernaliaBudget || 0)),
        marketingBudget: Math.max(0, Number(draft.marketingBudget || 0)),
        notes: (draft.notes ?? '').trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* 1. Auto-Tallied Registration Fees Summary */}
        <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              Registration Fees Summary (Auto-Tallied from Attendees)
            </p>
            <span className="text-[11px] font-medium text-[#53565A]/70 tabular-nums">
              {feeSummary.paidCount} Paid • {feeSummary.partialCount} Partial •{' '}
              {feeSummary.unpaidCount} Unpaid • {feeSummary.waivedCount} Waived
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-medium text-[#53565A]/70">Collected Fees</p>
              <p className="mt-1 font-mono text-lg font-bold text-emerald-700 tabular-nums">
                {formatPHP(feeSummary.totalCollected)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-medium text-[#53565A]/70">Pending Fees</p>
              <p className="mt-1 font-mono text-lg font-bold text-amber-700 tabular-nums">
                {formatPHP(feeSummary.pendingBalance)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="text-[11px] font-medium text-[#53565A]/70">
                Expected ({feeSummary.billableCount} billable)
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-[#53565A] tabular-nums">
                {formatPHP(feeSummary.expectedTotal)}
              </p>
            </div>
          </div>
        </div>

        {/* 2. Retreat House Costs */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              Retreat House Costs
            </p>
            <span className="font-mono text-xs font-semibold text-[#53565A] tabular-nums">
              Total Venue Commitment: {formatPHP(totalRetreatHouseCost)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Per-Couple Rate (PHP)</span>
              <Input
                type="number"
                min={0}
                step={100}
                value={draft.perCoupleRate}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    perCoupleRate: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="h-9 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Venue Deposit Paid (PHP)</span>
              <Input
                type="number"
                min={0}
                step={500}
                value={draft.venueDepositPaid}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    venueDepositPaid: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="h-9 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Remaining Balance Due (PHP)</span>
              <Input
                type="number"
                min={0}
                step={500}
                value={draft.venueBalanceDue}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    venueBalanceDue: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="h-9 text-xs font-mono tabular-nums"
              />
            </label>
          </div>
        </div>

        {/* 3. Pre-Weekend Operational Budget */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              Operational Budget (Supplies, Paraphernalia &amp; Invitation)
            </p>
            <span className="font-mono text-xs font-semibold text-[#53565A] tabular-nums">
              Subtotal: {formatPHP(totalOperationalBudget)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Supplies Budget (PHP)</span>
              <Input
                type="number"
                min={0}
                step={100}
                value={draft.suppliesBudget}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    suppliesBudget: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="h-9 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Paraphernalia &amp; Liturgy (PHP)</span>
              <Input
                type="number"
                min={0}
                step={100}
                value={draft.paraphernaliaBudget ?? 0}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    paraphernaliaBudget: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="h-9 text-xs font-mono tabular-nums"
              />
            </label>
            <label className="space-y-1 text-xs font-medium text-[#53565A]">
              <span>Invitation / Marketing (PHP)</span>
              <Input
                type="number"
                min={0}
                step={100}
                value={draft.marketingBudget ?? 0}
                disabled={!canEdit}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    marketingBudget: Math.max(0, Number(e.target.value || 0)),
                  }))
                }
                className="h-9 text-xs font-mono tabular-nums"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs font-medium text-[#53565A]">
            <span>Operational Finance Notes</span>
            <textarea
              rows={2}
              value={draft.notes ?? ''}
              disabled={!canEdit}
              onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              placeholder="Venue check due date, sponsor commitments, supply receipts..."
              className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-[#53565A] focus:border-[#CB333B] focus:outline-none"
            />
          </label>
        </div>

        {/* 4. Strict Confidentiality Guardrail — Non-Monetary Status Only */}
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#53565A]" />
            <div>
              <p className="text-xs font-semibold text-[#53565A]">
                Sunday Take Report:{' '}
                <span
                  className={
                    sundayTakeReportStatus === 'submitted_to_finance'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }
                >
                  {sundayTakeReportStatus === 'submitted_to_finance'
                    ? 'Submitted to Finance'
                    : 'Pending'}
                </span>
              </p>
              <p className="text-[11px] text-[#53565A]/75">
                Sunday Talk 12 Love Offering figures are strictly confidential to the Presenting
                Team, Structure Finance, and ZET and are never displayed here.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-[#FAFAF8] px-5 py-3.5">
        <Button type="button" variant="outline" size="sm" onClick={onClose}>
          Cancel
        </Button>
        {canEdit && (
          <Button type="submit" variant="primary" size="sm" disabled={saving}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Operational Finances'}
          </Button>
        )}
      </div>
    </form>
  );
}

export function OperationalFinanceModal(props: OperationalFinanceModalProps) {
  const { open, onClose, weekendLabel } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Pre-Weekend Operational Finances"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FFFDF7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold text-[#53565A] flex items-center gap-2">
              <Wallet className="h-5 w-5 text-[#CB333B] shrink-0" />
              <span>Pre-Weekend Operational Finances — {weekendLabel}</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Registration fees, retreat house deposit/balance &amp; pre-Weekend operational budget
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <OperationalFinanceFormBody
          key={`${props.weekendId}-${props.finance.perCoupleRate}-${props.finance.venueDepositPaid}-${props.finance.venueBalanceDue}`}
          finance={props.finance}
          registrations={props.registrations}
          sundayTakeReportStatus={props.sundayTakeReportStatus}
          canEdit={props.canEdit}
          onClose={props.onClose}
          onSave={props.onSave}
        />
      </div>
    </div>
  );
}
