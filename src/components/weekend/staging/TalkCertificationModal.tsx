'use client';

import React, { useState } from 'react';
import { AlertTriangle, BookOpenCheck, Lock, Save, ShieldCheck, X } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { TALK_READINESS_META } from '@/lib/weekend-staging';
import type { TalkReadinessState, WeekendTalkReadinessItem } from '@/types/communio';

interface TalkCertificationModalProps {
  open: boolean;
  onClose: () => void;
  weekendId: string;
  talk: WeekendTalkReadinessItem | null;
  t21Deadline: string;
  isPastT21: boolean;
  canEdit: boolean;
}

export function TalkCertificationModal({
  open,
  onClose,
  weekendId,
  talk,
  t21Deadline,
  isPastT21,
  canEdit,
}: TalkCertificationModalProps) {
  if (!open || !talk) return null;

  return (
    <TalkCertificationModalBody
      key={`${weekendId}-${talk.talkNumber}-${talk.status}-${talk.certifiedAt ?? 'none'}`}
      weekendId={weekendId}
      talk={talk}
      t21Deadline={t21Deadline}
      isPastT21={isPastT21}
      canEdit={canEdit}
      onClose={onClose}
    />
  );
}

interface BodyProps {
  weekendId: string;
  talk: WeekendTalkReadinessItem;
  t21Deadline: string;
  isPastT21: boolean;
  canEdit: boolean;
  onClose: () => void;
}

function TalkCertificationModalBody({
  weekendId,
  talk,
  t21Deadline,
  isPastT21,
  canEdit,
  onClose,
}: BodyProps) {
  const updateStagingTalkReadiness = useCommunioStore((s) => s.updateStagingTalkReadiness);

  const [presenterName, setPresenterName] = useState(talk.presenterName);
  const [workshopperCoupleName, setWorkshopperCoupleName] = useState(
    talk.workshopperCoupleName || ''
  );
  const [status, setStatus] = useState<TalkReadinessState>(talk.status);
  const [certifiedByWorkshopper, setCertifiedByWorkshopper] = useState<boolean>(
    talk.certifiedByWorkshopper
  );
  const [notes, setNotes] = useState(talk.notes || '');

  const presenterTypeLabel =
    talk.assignedPresenterType === 'set_1'
      ? '1st Setter Couple'
      : talk.assignedPresenterType === 'set_2'
      ? '2nd Setter Couple'
      : talk.assignedPresenterType === 'set_3'
      ? '3rd Setter Couple'
      : 'Presenting Team Priest';

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedStatus: TalkReadinessState = certifiedByWorkshopper
      ? 'certified_locked'
      : status === 'certified_locked'
      ? 'in_workshopping'
      : status;

    updateStagingTalkReadiness(weekendId, talk.talkNumber, {
      presenterName: presenterName.trim() || talk.presenterName,
      workshopperCoupleName: workshopperCoupleName.trim(),
      status: resolvedStatus,
      certifiedByWorkshopper,
      notes: notes.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with upper-right pinned Close button */}
        <div className="relative bg-gradient-to-r from-[#53565A] to-[#CB333B] pl-5 pr-16 py-4 text-white">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#F0B323] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-900">
              Talk #{talk.talkNumber} · {talk.dayLabel}
            </span>
            <span className="text-[11px] font-semibold text-white/85">
              {presenterTypeLabel}
            </span>
          </div>
          <h2 className="mt-1 text-lg font-extrabold">{talk.talkTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Talk Certification modal"
            className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 space-y-4 text-xs">
          {isPastT21 && !certifiedByWorkshopper && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 flex items-start gap-2 text-red-900">
              <AlertTriangle className="h-4 w-4 text-[#CB333B] shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">3-Week Talk Readiness Target Passed ({t21Deadline})</p>
                <p className="text-[11px] mt-0.5">
                  In keeping with our WWME guidelines, let’s complete workshopping this talk soon
                  so the whole team can enter final prayerful preparation with peace of heart.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="font-bold text-slate-700">Assigned Presenter</span>
              <input
                type="text"
                disabled={!canEdit}
                value={presenterName}
                onChange={(e) => setPresenterName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 disabled:bg-slate-50"
              />
            </label>
            <label className="block">
              <span className="font-bold text-slate-700">Workshopper Couple / Peer Priest</span>
              <input
                type="text"
                disabled={!canEdit}
                placeholder="e.g. Enjie❤️Edna Vargas"
                value={workshopperCoupleName}
                onChange={(e) => setWorkshopperCoupleName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-800 disabled:bg-slate-50"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="font-bold text-slate-700 block">Talk Readiness Stage</span>
            <div className="grid grid-cols-3 gap-2">
              {(['drafting', 'in_workshopping', 'certified_locked'] as TalkReadinessState[]).map(
                (st) => {
                  const meta = TALK_READINESS_META[st];
                  const selected = status === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => {
                        setStatus(st);
                        setCertifiedByWorkshopper(st === 'certified_locked');
                      }}
                      className={`rounded-xl border p-2.5 text-center text-[11px] font-extrabold transition ${
                        selected
                          ? 'border-[#CB333B] bg-[#CB333B]/10 text-[#CB333B] ring-1 ring-[#CB333B]'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {st === 'certified_locked' && (
                        <Lock className="h-3.5 w-3.5 mx-auto mb-1 text-emerald-700" />
                      )}
                      {meta.shortLabel}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <label className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 cursor-pointer">
            <input
              type="checkbox"
              disabled={!canEdit}
              checked={certifiedByWorkshopper}
              onChange={(e) => {
                const checked = e.target.checked;
                setCertifiedByWorkshopper(checked);
                setStatus(checked ? 'certified_locked' : 'in_workshopping');
              }}
              className="mt-0.5 h-4 w-4 accent-emerald-600"
            />
            <div className="text-emerald-950">
              <span className="font-extrabold flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                Workshopper Readiness Affirmation
              </span>
              <span className="block text-[11px] text-emerald-900 mt-0.5">
                Affirms that this talk is faithful to the WWME Philippines National Secretariat
                outline, timing, and heartfelt personal couple/priest witness.
              </span>
            </div>
          </label>

          <label className="block">
            <span className="font-bold text-slate-700 flex items-center gap-1">
              <BookOpenCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
              Workshopping &amp; Coaching Notes
            </span>
            <textarea
              rows={3}
              disabled={!canEdit}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record workshopping date, timing adjustments, or outline notes..."
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-800 disabled:bg-slate-50"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            {canEdit && (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#CB333B] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#b02b32]"
              >
                <Save className="h-3.5 w-3.5" />
                Save Talk Status
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
