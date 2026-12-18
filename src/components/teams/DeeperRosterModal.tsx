'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Compass, Plus, Sparkles, X } from 'lucide-react';
import { Button, Input, Select, Textarea } from '@/components/ui/primitives';
import { RosterNameAutocomplete } from '@/components/weekend/RosterNameAutocomplete';
import { formatWeekendName } from '@/lib/utils';
import type {
  DeeperAttendeeHandoff,
  DeeperWeekendBatch,
  PreTeamCandidate,
  WeekendBatch,
} from '@/types/communio';

function createDeeperBatchId(): string {
  return `dp-net-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
}

function createAttendeeKey(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `att-${slug || Date.now()}`;
}

interface DeeperRosterModalProps {
  open: boolean;
  batch: DeeperWeekendBatch | null;
  preTeamCandidates: PreTeamCandidate[];
  upcomingWeekends: WeekendBatch[];
  canEdit: boolean;
  onClose: () => void;
  onSave: (batch: DeeperWeekendBatch) => Promise<void> | void;
  onLaunchSet1Pairing: (handoff: DeeperAttendeeHandoff, deeperEndDate: string) => void;
}

export function DeeperRosterModal(props: DeeperRosterModalProps) {
  const { open, onClose } = props;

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
      role="dialog"
      aria-modal="true"
      aria-label="National Deeper Weekend Roster & Commissioning Handoff"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <DeeperRosterBody key={props.batch?.id ?? 'new-deeper'} {...props} />
      </div>
    </div>
  );
}

function DeeperRosterBody({
  batch,
  preTeamCandidates,
  upcomingWeekends,
  canEdit,
  onClose,
  onSave,
  onLaunchSet1Pairing,
}: DeeperRosterModalProps) {
  const isNew = !batch;
  const [batchLabel, setBatchLabel] = useState(batch?.batchLabel ?? '');
  const [startDate, setStartDate] = useState(batch?.startDate ?? '');
  const [endDate, setEndDate] = useState(batch?.endDate ?? '');
  const [venue, setVenue] = useState(batch?.venue ?? '');
  const [nationalCouple, setNationalCouple] = useState(batch?.nationalPresentingCouple ?? '');
  const [nationalPriest, setNationalPriest] = useState(batch?.nationalPresentingPriest ?? '');
  const [notes, setNotes] = useState(batch?.notes ?? '');
  const [handoffs, setHandoffs] = useState<Record<string, DeeperAttendeeHandoff>>(
    batch?.attendeeHandoffs ?? {}
  );
  const [addCandidateId, setAddCandidateId] = useState('');
  const [customAttendeeName, setCustomAttendeeName] = useState('');
  const [saving, setSaving] = useState(false);

  const handoffList = Object.values(handoffs);

  const handleAddAttendee = () => {
    if (!canEdit) return;
    if (addCandidateId) {
      const found = preTeamCandidates.find((c) => c.id === addCandidateId);
      if (!found) return;
      const key = found.profileId || found.id;
      setHandoffs((prev) => ({
        ...prev,
        [key]: prev[key] ?? {
          profileId: key,
          coupleName: found.coupleName,
          attended: false,
          outlineProvided: false,
          workshopperName: '',
          targetRookieWeekendId: upcomingWeekends[0]?.id ?? '',
        },
      }));
      setAddCandidateId('');
      return;
    }

    if (customAttendeeName.trim()) {
      const key = createAttendeeKey(customAttendeeName);
      setHandoffs((prev) => ({
        ...prev,
        [key]: {
          profileId: key,
          coupleName: customAttendeeName.trim(),
          attended: false,
          outlineProvided: false,
          workshopperName: '',
          targetRookieWeekendId: upcomingWeekends[0]?.id ?? '',
        },
      }));
      setCustomAttendeeName('');
    }
  };

  const updateHandoff = (key: string, patch: Partial<DeeperAttendeeHandoff>) => {
    setHandoffs((prev) => {
      const current = prev[key];
      if (!current) return prev;
      return { ...prev, [key]: { ...current, ...patch } };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canEdit || !batchLabel.trim()) return;
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const attendeeProfileIds = Object.keys(handoffs);
      const nextBatch: DeeperWeekendBatch = {
        id: batch?.id ?? createDeeperBatchId(),
        tier: 'national_net',
        batchLabel: batchLabel.trim(),
        startDate,
        endDate,
        venue: venue.trim(),
        nationalPresentingCouple: nationalCouple.trim(),
        nationalPresentingPriest: nationalPriest.trim(),
        attendeeProfileIds,
        attendeeHandoffs: handoffs,
        notes: notes.trim(),
        createdAt: batch?.createdAt ?? nowIso,
        updatedAt: nowIso,
      };
      await onSave(nextBatch);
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
            National Ecclesial Team (NET) · Deeper Weekend Gateway
          </p>
          <h2 className="mt-0.5 font-heading text-lg font-medium text-[#53565A] truncate">
            {isNew ? 'add national deeper weekend' : batch.batchLabel}
          </h2>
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
        {/* NET Batch Metadata */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">
              NET Deeper Batch Label *
            </label>
            <Input
              required
              disabled={!canEdit}
              value={batchLabel}
              onChange={(e) => setBatchLabel(e.target.value)}
              placeholder="e.g., NET National Deeper Weekend — Q1 2027 (Luzon South)"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Start Date</label>
            <Input
              type="text"
              disabled={!canEdit}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              placeholder="e.g., 2027, Q1 2027, or Mar 12, 2027"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">End Date</label>
            <Input
              type="text"
              disabled={!canEdit}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              placeholder="e.g., 2027, Mar 2027, or Mar 14, 2027"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">Retreat House / Venue</label>
            <Input
              disabled={!canEdit}
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g., St. Joseph Friary / Retreat and Spirituality Center"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">
              National Deeper Presenting Couple
            </label>
            <Input
              disabled={!canEdit}
              value={nationalCouple}
              onChange={(e) => setNationalCouple(e.target.value)}
              placeholder="e.g., Rene❤️Liza Mendoza (NET)"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#53565A]">
              National Deeper Presenting Priest
            </label>
            <Input
              disabled={!canEdit}
              value={nationalPriest}
              onChange={(e) => setNationalPriest(e.target.value)}
              placeholder="e.g., Fr. Noel Azupardo (NET)"
            />
          </div>
        </div>

        {/* 3-Part Commissioning Handoff Roster */}
        <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
                <Compass className="h-4 w-4 text-[#CB333B]" />
                Diocesan Attendees &amp; 3-Part Commissioning Handoff
              </h3>
              <p className="text-xs text-[#53565A]/70">
                Mark Deeper attendance, AO2019 Weekend Outline delivery, Set 1 Workshopper assignment, and tentative Rookie Weekend.
              </p>
            </div>
            <span className="text-xs font-medium text-[#53565A] tabular-nums">
              {handoffList.length} Attendee{handoffList.length === 1 ? '' : 's'}
            </span>
          </div>

          {canEdit && (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <Select
                  value={addCandidateId}
                  onChange={(e) => setAddCandidateId(e.target.value)}
                  className="text-xs bg-white"
                >
                  <option value="">Add from Pre-Team Pipeline...</option>
                  {preTeamCandidates
                    .filter((c) => !handoffs[c.profileId || c.id])
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.coupleName} {c.zetEndorsed ? '(ZET Endorsed)' : '(Pending ZET)'}
                      </option>
                    ))}
                </Select>
              </div>
              <div className="sm:col-span-5">
                <Input
                  value={customAttendeeName}
                  onChange={(e) => setCustomAttendeeName(e.target.value)}
                  placeholder="Or enter couple/priest name..."
                  className="text-xs bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddAttendee}
                  disabled={!addCandidateId && !customAttendeeName.trim()}
                  className="w-full"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </div>
            </div>
          )}

          {handoffList.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 bg-white p-5 text-center text-xs text-[#53565A]/70">
              No diocesan Pre-Teams assigned to this Deeper batch yet.
            </p>
          ) : (
            <div className="space-y-3">
              {handoffList.map((item) => (
                <div
                  key={item.profileId}
                  className="rounded-xl border border-gray-200 bg-white p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#53565A]">{item.coupleName}</span>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-xs text-[#53565A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.attended}
                          disabled={!canEdit}
                          onChange={(e) =>
                            updateHandoff(item.profileId, { attended: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#CB333B]"
                        />
                        <span>Attended Deeper</span>
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-[#53565A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.outlineProvided}
                          disabled={!canEdit}
                          onChange={(e) =>
                            updateHandoff(item.profileId, { outlineProvided: e.target.checked })
                          }
                          className="h-4 w-4 accent-[#CB333B]"
                        />
                        <span>1. AO2019 Outline Given</span>
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <RosterNameAutocomplete
                        label="2. Set 1 Workshopping Couple"
                        value={item.workshopperName}
                        entityFilter="couple"
                        disabled={!canEdit}
                        onChange={(name) =>
                          updateHandoff(item.profileId, { workshopperName: name })
                        }
                        placeholder="Assign certified 3-setter couple..."
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        3. Tentative Rookie Weekend Target
                      </label>
                      <Select
                        value={item.targetRookieWeekendId ?? ''}
                        disabled={!canEdit}
                        onChange={(e) =>
                          updateHandoff(item.profileId, { targetRookieWeekendId: e.target.value })
                        }
                        className="text-xs"
                      >
                        <option value="">Select target Weekend...</option>
                        {upcomingWeekends.map((w) => (
                          <option key={w.id} value={w.id}>
                            {formatWeekendName(w.startDate)} — {w.venueName}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  {canEdit && item.workshopperName.trim() && (
                    <div className="flex justify-end border-t border-gray-100 pt-2">
                      <button
                        type="button"
                        onClick={() => onLaunchSet1Pairing(item, endDate || startDate)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#CB333B] hover:underline"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                        Create / Sync Set 1 Pairing in Matrix
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#53565A]">
            NET Coordination &amp; Sponsorship Notes
          </label>
          <Textarea
            rows={2}
            disabled={!canEdit}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Registration remittance, carpool notes, or NET liaison contact..."
          />
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-gray-200 pt-4">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            {canEdit ? 'Cancel' : 'Close'}
          </Button>
          {canEdit && (
            <Button type="submit" variant="primary" size="sm" disabled={saving || !batchLabel.trim()}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : isNew ? 'Add Deeper Batch' : 'Save Deeper Roster'}
            </Button>
          )}
        </div>
      </form>
    </>
  );
}
