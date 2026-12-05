'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, HandHeart, Link2, X } from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { normalizeNameKey, resolveWeekendPresentingTeam } from '@/lib/weekend-pillar-sync';
import { formatWeekendTitleName } from '@/lib/utils';
import type {
  PresenterWeekendAvailability,
  WeekendBatch,
  WeekendTeamAssignment,
  WorkshopPairing,
} from '@/types/communio';

export interface WeekendSlottingDraft {
  presentingCouple1: string;
  presentingCouple2: string;
  presentingCouple3: string;
  presentingPriest: string;
  adminCouple: string;
}

interface WeekendTeamSlotModalProps {
  open: boolean;
  weekend: WeekendBatch | null;
  weekendTeams: WeekendTeamAssignment[];
  availabilities: PresenterWeekendAvailability[];
  pairings: WorkshopPairing[];
  canEdit: boolean;
  onClose: () => void;
  onSave: (weekend: WeekendBatch, draft: WeekendSlottingDraft) => Promise<void> | void;
}

export function WeekendTeamSlotModal(props: WeekendTeamSlotModalProps) {
  const { open, onClose } = props;

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !props.weekend) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Weekend Team Slotting"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <WeekendTeamSlotBody key={props.weekend.id} {...props} weekend={props.weekend} />
      </div>
    </div>
  );
}

function WeekendTeamSlotBody({
  weekend,
  weekendTeams,
  availabilities,
  pairings,
  canEdit,
  onClose,
  onSave,
}: Omit<WeekendTeamSlotModalProps, 'weekend'> & { weekend: WeekendBatch }) {
  const initial = resolveWeekendPresentingTeam(weekend, weekendTeams);
  const [c1, setC1] = useState(initial.presentingCouple1);
  const [c2, setC2] = useState(initial.presentingCouple2);
  const [c3, setC3] = useState(initial.presentingCouple3);
  const [priest, setPriest] = useState(initial.presentingPriest);
  const [admin, setAdmin] = useState(initial.adminCouple);
  const [saving, setSaving] = useState(false);

  const weekendAvailabilities = useMemo(
    () => availabilities.filter((a) => a.weekendId === weekend.id),
    [availabilities, weekend.id]
  );

  // Rookie Weekend Conflict Guardrail against active Workshopping Pairings targeting this Weekend
  const rookieConflicts = useMemo(() => {
    const slotted = [c1, c2, c3, priest, admin].filter(Boolean);
    const slottedKeys = slotted.map(normalizeNameKey);
    const adminKey = normalizeNameKey(admin);
    const warnings: string[] = [];

    for (const p of pairings) {
      if (p.targetWeekendId !== weekend.id) continue;
      const wsKey = normalizeNameKey(p.workshopperName);
      if (!wsKey) continue;
      if (slottedKeys.some((sk) => sk && (sk === wsKey || sk.includes(wsKey) || wsKey.includes(sk)))) {
        warnings.push(
          `Rookie Conflict: ${p.workshopperName} is workshopping Rookie ${p.menteeName} (${p.talkSet.replace('_', ' ').toUpperCase()}) for this Weekend and should not be slotted on the same team.`
        );
      }
      if (adminKey && (adminKey === wsKey || adminKey.includes(wsKey) || wsKey.includes(adminKey))) {
        warnings.push(
          `Observing Admin Conflict: ${admin} cannot serve as Observing Admin Couple for their own mentee (${p.menteeName}).`
        );
      }
    }
    return warnings;
  }, [c1, c2, c3, priest, admin, pairings, weekend.id]);

  const applyAvailability = (avail: PresenterWeekendAvailability) => {
    if (!canEdit) return;
    if (avail.rolePreferred === 'presenting_priest') {
      setPriest(avail.presenterName);
      return;
    }
    if (avail.rolePreferred === 'admin_couple') {
      setAdmin(avail.presenterName);
      return;
    }
    if (avail.preferredTalkSet === 'set_1') {
      setC1(avail.presenterName);
    } else if (avail.preferredTalkSet === 'set_2') {
      setC2(avail.presenterName);
    } else if (avail.preferredTalkSet === 'set_3') {
      setC3(avail.presenterName);
    } else if (!c1) {
      setC1(avail.presenterName);
    } else if (!c2) {
      setC2(avail.presenterName);
    } else {
      setC3(avail.presenterName);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    try {
      await onSave(weekend, {
        presentingCouple1: c1.trim(),
        presentingCouple2: c2.trim(),
        presentingCouple3: c3.trim(),
        presentingPriest: priest.trim(),
        adminCouple: admin.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex items-start justify-between gap-3 border-b border-gray-200 bg-[#FAFAF8] px-5 py-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#53565A]/70">
            Pillar 2 Team Slotting · Syncs Directly with Pillar 1 Weekend Info
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-medium text-[#53565A] truncate">
            {formatWeekendTitleName(weekend.startDate)} Weekend
          </h2>
          <p className="text-xs text-[#53565A]/70 tabular-nums">
            {weekend.startDate} to {weekend.endDate} · {weekend.venueName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Live "Give a Weekend" Availability Submissions */}
        {weekendAvailabilities.length > 0 && (
          <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF6] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
              <HandHeart className="h-4 w-4 text-[#CB333B]" />
              &ldquo;Give a Weekend&rdquo; Availability Submissions ({weekendAvailabilities.length})
            </p>
            <div className="space-y-2">
              {weekendAvailabilities.map((av) => (
                <div
                  key={av.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#53565A]">{av.presenterName}</p>
                    <p className="text-[11px] text-[#53565A]/70">
                      {av.rolePreferred.replace(/_/g, ' ')}
                      {av.preferredTalkSet ? ` · ${av.preferredTalkSet.replace('_', ' ').toUpperCase()}` : ''}
                      {av.notes ? ` · ${av.notes}` : ''}
                    </p>
                  </div>
                  {canEdit && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => applyAvailability(av)}
                    >
                      Assign to Slot
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Conflict Warnings */}
        {rookieConflicts.length > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 space-y-1 text-xs text-amber-950">
            {rookieConflicts.map((warn) => (
              <p key={warn} className="flex items-start gap-1.5 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{warn}</span>
              </p>
            ))}
          </div>
        )}

        {/* 5 Canonical Presenting Team Slots */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <RosterNameAutocomplete
            label="1st Setter (Set 1 Presenting Couple)"
            value={c1}
            entityFilter="couple"
            disabled={!canEdit}
            onChange={setC1}
            placeholder="Assign 1st Setter couple..."
          />
          <RosterNameAutocomplete
            label="2nd Setter (Set 2 Presenting Couple)"
            value={c2}
            entityFilter="couple"
            disabled={!canEdit}
            onChange={setC2}
            placeholder="Assign 2nd Setter couple..."
          />
          <RosterNameAutocomplete
            label="3rd Setter (Set 3 Presenting Couple)"
            value={c3}
            entityFilter="couple"
            disabled={!canEdit}
            onChange={setC3}
            placeholder="Assign 3rd Setter couple..."
          />
          <RosterNameAutocomplete
            label="Weekend Admin Couple"
            value={admin}
            entityFilter="couple"
            disabled={!canEdit}
            onChange={setAdmin}
            placeholder="Assign 3-setter Weekend Admin couple..."
          />
          <div className="sm:col-span-2">
            <RosterNameAutocomplete
              label="Presenting Priest"
              value={priest}
              entityFilter="clergy_religious"
              disabled={!canEdit}
              onChange={setPriest}
              placeholder="Assign Diocesan Presenting Priest..."
            />
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-[#FAFAF8] px-3.5 py-2.5 text-xs text-[#53565A]/80">
          <Link2 className="h-4 w-4 shrink-0 text-[#00A3AD]" />
          <span>
            Saving updates the shared Weekend record and flags it as synced with Pillar 1&apos;s Weekend Info card.
          </span>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-200 pt-4">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {canEdit ? 'Cancel' : 'Close'}
          </Button>
          {canEdit && (
            <Button type="submit" variant="primary" size="sm" disabled={saving}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {saving ? 'Syncing...' : 'Save & Sync to Pillar 1'}
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
