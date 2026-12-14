'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  HeartHandshake,
  Mail,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { Button, Input, Select } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { normalizeNameKey } from '@/lib/weekend-pillar-sync';
import type {
  SalubongConfirmation,
  SalubongRoleType,
  WeekendRegistration,
} from '@/types/communio';

function createSalubongId(): string {
  return `sal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export interface PrayerCoupleCrossCheckRow {
  registrationId: string;
  candidateLabel: string;
  prayerCoupleName: string;
  salubongConfirmed: boolean;
  palancaReady: boolean;
  vigilCandleReady: boolean;
  status: 'ready' | 'incomplete_readiness' | 'unconfirmed_salubong' | 'unassigned';
}

export function computePrayerCoupleCrossChecks(
  registrations: WeekendRegistration[],
  confirmations: SalubongConfirmation[]
): PrayerCoupleCrossCheckRow[] {
  const activeRegs = registrations.filter((r) => r.status !== 'cancelled');
  return activeRegs.map((reg) => {
    const candidateLabel =
      reg.applicantType === 'priest' || !reg.wifeName.trim()
        ? reg.husbandName
        : `${reg.husbandNickname || reg.husbandName.split(' ')[0]} & ${reg.wifeNickname || reg.wifeName.split(' ')[0]}`;

    const pcName = reg.prayerCoupleName.trim();
    if (!pcName) {
      return {
        registrationId: reg.id,
        candidateLabel,
        prayerCoupleName: '',
        salubongConfirmed: false,
        palancaReady: Boolean(reg.palancaReady),
        vigilCandleReady: Boolean(reg.vigilCandleReady),
        status: 'unassigned',
      };
    }

    const pcKey = normalizeNameKey(pcName);
    const matchedSalubong = confirmations.find((c) => {
      if (!c.confirmed) return false;
      const cKey = normalizeNameKey(c.attendeeName);
      return cKey === pcKey || cKey.includes(pcKey) || pcKey.includes(cKey);
    });

    const salubongConfirmed = Boolean(matchedSalubong);
    const palancaReady = Boolean(reg.palancaReady || matchedSalubong?.palancaReady);
    const vigilCandleReady = Boolean(reg.vigilCandleReady || matchedSalubong?.vigilCandleReady);

    const status: PrayerCoupleCrossCheckRow['status'] = !salubongConfirmed
      ? 'unconfirmed_salubong'
      : palancaReady && vigilCandleReady
        ? 'ready'
        : 'incomplete_readiness';

    return {
      registrationId: reg.id,
      candidateLabel,
      prayerCoupleName: pcName,
      salubongConfirmed,
      palancaReady,
      vigilCandleReady,
      status,
    };
  });
}

interface SalubongCoordinationModalProps {
  open: boolean;
  weekendId: string;
  weekendLabel: string;
  salubongEnrichmentBy: string;
  confirmations: SalubongConfirmation[];
  registrations: WeekendRegistration[];
  canEdit: boolean;
  onClose: () => void;
  onSavePresenter: (presenterName: string) => Promise<void> | void;
  onUpsertConfirmation: (item: SalubongConfirmation) => Promise<void> | void;
  onDeleteConfirmation: (rsvpId: string) => Promise<void> | void;
}

const ROLE_LABELS: Record<SalubongRoleType, string> = {
  prayer_couple: 'Prayer Couple',
  community_member: 'Community Member',
  guest: 'Guest / Family',
};

function SalubongModalBody({
  weekendId,
  salubongEnrichmentBy,
  confirmations,
  registrations,
  canEdit,
  onSavePresenter,
  onUpsertConfirmation,
  onDeleteConfirmation,
}: Omit<SalubongCoordinationModalProps, 'open' | 'weekendLabel' | 'onClose'>) {
  const [presenter, setPresenter] = useState(salubongEnrichmentBy);
  const [savingPresenter, setSavingPresenter] = useState(false);
  const [presenterSaved, setPresenterSaved] = useState(false);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<SalubongRoleType>('prayer_couple');
  const [newForCandidate, setNewForCandidate] = useState('');
  const [newHeadcount, setNewHeadcount] = useState(2);
  const [newPalanca, setNewPalanca] = useState(true);
  const [newCandle, setNewCandle] = useState(true);
  const [adding, setAdding] = useState(false);

  const crossChecks = useMemo(
    () => computePrayerCoupleCrossChecks(registrations, confirmations),
    [registrations, confirmations]
  );

  const confirmedTotalHeads = confirmations
    .filter((c) => c.confirmed)
    .reduce((sum, c) => sum + Math.max(1, c.headcount || 1), 0);

  async function handleSavePresenter() {
    if (!canEdit) return;
    setSavingPresenter(true);
    try {
      await onSavePresenter(presenter.trim());
      setPresenterSaved(true);
      setTimeout(() => setPresenterSaved(false), 2200);
    } finally {
      setSavingPresenter(false);
    }
  }

  async function handleAddAttendee(e: React.FormEvent) {
    e.preventDefault();
    if (!canEdit || !newName.trim()) return;
    setAdding(true);
    try {
      const nowIso = new Date().toISOString();
      await onUpsertConfirmation({
        id: createSalubongId(),
        weekendId,
        attendeeName: newName.trim(),
        role: newRole,
        forCandidateName: newForCandidate.trim(),
        headcount: Math.max(1, Math.min(20, Number(newHeadcount || 2))),
        palancaReady: newPalanca,
        vigilCandleReady: newCandle,
        confirmed: true,
        notes: '',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      setNewName('');
      setNewForCandidate('');
      setNewHeadcount(2);
    } finally {
      setAdding(false);
    }
  }

  async function handleQuickConfirmPrayerCouple(row: PrayerCoupleCrossCheckRow) {
    if (!canEdit || !row.prayerCoupleName) return;
    const nowIso = new Date().toISOString();
    await onUpsertConfirmation({
      id: createSalubongId(),
      weekendId,
      attendeeName: row.prayerCoupleName,
      role: 'prayer_couple',
      forCandidateName: row.candidateLabel,
      headcount: 2,
      palancaReady: row.palancaReady,
      vigilCandleReady: row.vigilCandleReady,
      confirmed: true,
      notes: 'Confirmed from Prayer-Couple Cross-Check',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-5">
      {/* 1. Salubong Enrichment Presenter */}
      <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
            Salubong Enrichment Presenter (1:30 PM Sunday)
          </p>
          {presenterSaved && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex-1">
            <RosterNameAutocomplete
              value={presenter}
              onChange={setPresenter}
              placeholder="Assign couple or priest giving the Salubong Enrichment..."
              disabled={!canEdit}
            />
          </div>
          {canEdit && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={savingPresenter}
              onClick={handleSavePresenter}
            >
              {savingPresenter ? 'Saving...' : 'Save Presenter'}
            </Button>
          )}
        </div>
      </div>

      {/* 2. Automatic Prayer-Couple Cross-Check */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
              Prayer-Couple Cross-Check (Salubong + Palanca + Vigil Candle)
            </p>
            <p className="text-[11px] text-[#53565A]/70">
              Compares each candidate&apos;s assigned Prayer Couple against confirmed Salubong RSVPs.
            </p>
          </div>
        </div>

        {crossChecks.length === 0 ? (
          <p className="text-xs text-[#53565A]/70">No active prospective attendees for this batch yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {crossChecks.map((row) => (
              <div
                key={row.registrationId}
                className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#53565A] truncate">
                    {row.candidateLabel}
                    <span className="font-normal text-[#53565A]/70">
                      {' '}
                      → {row.prayerCoupleName || 'Unassigned Prayer Couple'}
                    </span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px]">
                    <span
                      className={
                        row.salubongConfirmed ? 'font-medium text-emerald-700' : 'font-semibold text-[#CB333B]'
                      }
                    >
                      {row.salubongConfirmed ? 'Salubong RSVP Confirmed' : 'Salubong Unconfirmed'}
                    </span>
                    <span
                      className={
                        row.palancaReady ? 'text-emerald-700' : 'text-amber-700'
                      }
                    >
                      Palanca: {row.palancaReady ? 'Ready' : 'Pending'}
                    </span>
                    <span
                      className={
                        row.vigilCandleReady ? 'text-emerald-700' : 'text-amber-700'
                      }
                    >
                      Vigil Candle: {row.vigilCandleReady ? 'Ready' : 'Pending'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {row.status === 'ready' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Ready
                    </span>
                  ) : row.status === 'unconfirmed_salubong' ? (
                    canEdit ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleQuickConfirmPrayerCouple(row)}
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Confirm RSVP
                      </Button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#CB333B]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Unconfirmed
                      </span>
                    )
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {row.status === 'unassigned' ? 'Assign Couple' : 'Check Palanca/Candle'}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Confirmed Salubong Attendees List & Quick Add */}
      <div className="rounded-xl border border-gray-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
            <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
            Confirmed Salubong Attendees ({confirmations.filter((c) => c.confirmed).length} entries •{' '}
            <span className="tabular-nums">{confirmedTotalHeads}</span> pax)
          </p>
        </div>

        {canEdit && (
          <form
            onSubmit={handleAddAttendee}
            className="grid grid-cols-1 gap-2.5 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 sm:grid-cols-12"
          >
            <div className="sm:col-span-4">
              <RosterNameAutocomplete
                value={newName}
                onChange={setNewName}
                placeholder="Couple or member name *"
              />
            </div>
            <div className="sm:col-span-3">
              <Select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as SalubongRoleType)}
                className="h-9 text-xs bg-white"
              >
                <option value="prayer_couple">Prayer Couple</option>
                <option value="community_member">Community Member</option>
                <option value="guest">Guest / Family</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Input
                type="number"
                min={1}
                max={20}
                value={newHeadcount}
                onChange={(e) => setNewHeadcount(Number(e.target.value || 1))}
                placeholder="Pax"
                className="h-9 text-xs bg-white tabular-nums"
              />
            </div>
            <div className="sm:col-span-3 flex items-center justify-end">
              <Button type="submit" variant="primary" size="sm" disabled={adding} className="w-full">
                <Plus className="h-3.5 w-3.5" />
                {adding ? 'Adding...' : 'Add RSVP'}
              </Button>
            </div>
            <div className="sm:col-span-6">
              <Input
                value={newForCandidate}
                onChange={(e) => setNewForCandidate(e.target.value)}
                placeholder="Praying for candidate couple (optional)"
                className="h-8 text-xs bg-white"
              />
            </div>
            <div className="sm:col-span-6 flex flex-wrap items-center gap-4 px-1">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#53565A]">
                <input
                  type="checkbox"
                  checked={newPalanca}
                  onChange={(e) => setNewPalanca(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#CB333B]"
                />
                Palanca Ready
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#53565A]">
                <input
                  type="checkbox"
                  checked={newCandle}
                  onChange={(e) => setNewCandle(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#F0B323]"
                />
                Vigil Candle Ready
              </label>
            </div>
          </form>
        )}

        {confirmations.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-[#53565A]/70">
            No Salubong confirmations recorded yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
            {confirmations.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-2 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#53565A]">
                      {item.attendeeName}
                    </span>
                    <span className="text-[11px] font-medium text-[#007a82]">
                      {ROLE_LABELS[item.role]}
                    </span>
                    <span className="text-[11px] text-[#53565A]/70 tabular-nums">
                      ({item.headcount} pax)
                    </span>
                  </div>
                  {item.forCandidateName && (
                    <p className="text-[11px] text-[#53565A]/70">
                      Praying for: {item.forCandidateName}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() =>
                      onUpsertConfirmation({
                        ...item,
                        palancaReady: !item.palancaReady,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      item.palancaReady
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <Mail className="h-3 w-3" />
                    Palanca
                  </button>
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() =>
                      onUpsertConfirmation({
                        ...item,
                        vigilCandleReady: !item.vigilCandleReady,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold transition-colors ${
                      item.vigilCandleReady
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-slate-200 bg-white text-slate-500'
                    }`}
                  >
                    <Flame className="h-3 w-3" />
                    Candle
                  </button>
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => onDeleteConfirmation(item.id)}
                      aria-label={`Remove ${item.attendeeName}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-[#CB333B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function SalubongCoordinationModal(props: SalubongCoordinationModalProps) {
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
      aria-label="Salubong Coordination"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-[#FFFDF7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-heading text-base sm:text-lg font-semibold text-[#53565A] flex items-center gap-2">
              <HeartHandshake className="h-5 w-5 text-[#CB333B] shrink-0" />
              <span>Salubong Coordination — {weekendLabel}</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Enrichment presenter, confirmed Salubong attendees &amp; Prayer-Couple cross-check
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

        <SalubongModalBody
          key={`${props.weekendId}-${props.salubongEnrichmentBy}`}
          weekendId={props.weekendId}
          salubongEnrichmentBy={props.salubongEnrichmentBy}
          confirmations={props.confirmations}
          registrations={props.registrations}
          canEdit={props.canEdit}
          onSavePresenter={props.onSavePresenter}
          onUpsertConfirmation={props.onUpsertConfirmation}
          onDeleteConfirmation={props.onDeleteConfirmation}
        />

        <div className="flex items-center justify-end border-t border-slate-200 bg-[#FAFAF8] px-5 py-3">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
