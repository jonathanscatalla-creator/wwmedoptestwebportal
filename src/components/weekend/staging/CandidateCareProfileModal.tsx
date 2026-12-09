'use client';

import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  CheckCircle2,
  HeartPulse,
  Plus,
  Save,
  Utensils,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWeekendName } from '@/lib/utils';
import type { CandidateCouple, CandidatePipelineStage, WeekendBatch } from '@/types/communio';

interface CandidateCareProfileModalProps {
  open: boolean;
  onClose: () => void;
  weekend: WeekendBatch;
  canEdit: boolean;
}

const STAGE_OPTIONS: Array<{ value: CandidatePipelineStage; label: string }> = [
  { value: 'inquired', label: 'Inquired' },
  { value: 'invited_sponsor', label: 'Sponsor Assigned' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'deposit_paid', label: 'Deposit Paid' },
  { value: 'room_assigned', label: 'Room Assigned' },
  { value: 'ready', label: 'Ready for Weekend' },
];

export function CandidateCareProfileModal({
  open,
  onClose,
  weekend,
  canEdit,
}: CandidateCareProfileModalProps) {
  const candidates = useCommunioStore((s) => s.candidates);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const updateCandidateMinorDetails = useCommunioStore((s) => s.updateCandidateMinorDetails);
  const updateCandidateRoom = useCommunioStore((s) => s.updateCandidateRoom);
  const updateCandidatePipelineStage = useCommunioStore((s) => s.updateCandidatePipelineStage);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDietary, setEditDietary] = useState('');
  const [editMobility, setEditMobility] = useState('');
  const [editRoom, setEditRoom] = useState('');
  const [editParish, setEditParish] = useState('');
  const [editContact, setEditContact] = useState('');

  const [addingOpen, setAddingOpen] = useState(false);
  const [newHusband, setNewHusband] = useState('');
  const [newWife, setNewWife] = useState('');
  const [newParish, setNewParish] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDietary, setNewDietary] = useState('');
  const [newMobility, setNewMobility] = useState('');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  const weekendCandidates = useMemo(
    () => candidates.filter((c) => c.weekendId === weekend.id),
    [candidates, weekend.id]
  );

  if (!open) return null;

  const beginEdit = (c: CandidateCouple) => {
    setEditingId(c.id);
    setEditDietary(c.dietaryRestrictions || '');
    setEditMobility(c.medicalMobilityNotes || '');
    setEditRoom(c.roomNumber || '');
    setEditParish(c.homeParish || '');
    setEditContact(c.contactNumber || '');
  };

  const handleSaveCare = (candidateId: string) => {
    updateCandidateMinorDetails(candidateId, {
      dietaryRestrictions: editDietary.trim() || 'None',
      medicalMobilityNotes: editMobility.trim() || 'None',
      homeParish: editParish.trim(),
      contactNumber: editContact.trim(),
    });
    if (editRoom.trim()) {
      updateCandidateRoom(candidateId, editRoom.trim());
    }
    setEditingId(null);
    setSavedBanner('Candidate pastoral & dietary care notes updated.');
    setTimeout(() => setSavedBanner(null), 3000);
  };

  const handleQuickAddCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHusband.trim() || !newWife.trim()) return;
    addCandidate({
      weekendId: weekend.id,
      husbandName: newHusband.trim(),
      husbandNickname: newHusband.trim().split(' ')[0],
      wifeName: newWife.trim(),
      wifeNickname: newWife.trim().split(' ')[0],
      contactNumber: newPhone.trim() || '+63 917 000 0000',
      homeParish: newParish.trim() || 'Diocese of Parañaque',
      weddingAnniversary: '',
      dietaryRestrictions: newDietary.trim() || 'None',
      medicalMobilityNotes: newMobility.trim() || 'None',
      roomNumber: '',
      regFeeStatus: 'pending',
      amountPaid: 0,
      palancaReceived: false,
      pipelineStage: 'confirmed',
      sponsorCouple: 'Pillar 1 Invitation',
      loveLetterCount: 0,
      checkedIn: false,
      nametagIssued: false,
      roomKeyIssued: false,
    });
    setNewHusband('');
    setNewWife('');
    setNewParish('');
    setNewPhone('');
    setNewDietary('');
    setNewMobility('');
    setAddingOpen(false);
    setSavedBanner('Candidate couple warmly welcomed to this Weekend!');
    setTimeout(() => setSavedBanner(null), 3000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with upper-right pinned Close button */}
        <div className="relative bg-gradient-to-r from-[#CB333B] to-[#53565A] pl-5 pr-16 py-4 text-white shrink-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#F0B323] flex items-center gap-1.5">
            <HeartPulse className="h-3.5 w-3.5" />
            Stage 1 Pastoral Care &amp; Hospitality
          </p>
          <h2 className="mt-0.5 text-lg font-extrabold">
            Candidate Care &amp; Rooming Notes — {formatWeekendName(weekend.startDate)}
          </h2>
          <p className="text-xs text-white/85">
            Track dietary needs, ground-floor mobility requests, mixed-faith or pastoral notes for
            the Team Priest.
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Candidate Care & Rooming Notes"
            className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {savedBanner && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              {savedBanner}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Showing <strong>{weekendCandidates.length}</strong> registered attendee
              {weekendCandidates.length === 1 ? '' : 's'} for {formatWeekendName(weekend.startDate)}.
            </p>
            {canEdit && (
              <button
                type="button"
                onClick={() => setAddingOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#00A3AD] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#008b94] transition"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingOpen ? 'Cancel Add' : 'Add Candidate Couple'}
              </button>
            )}
          </div>

          {canEdit && addingOpen && (
            <form
              onSubmit={handleQuickAddCandidate}
              className="rounded-xl border border-[#00A3AD]/40 bg-[#00A3AD]/5 p-4 space-y-3 text-xs"
            >
              <p className="font-extrabold text-[#007a82]">
                Quick-Add Candidate Couple to {formatWeekendName(weekend.startDate)}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  required
                  type="text"
                  placeholder="Husband Full Name *"
                  value={newHusband}
                  onChange={(e) => setNewHusband(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  type="text"
                  placeholder="Wife Full Name *"
                  value={newWife}
                  onChange={(e) => setNewWife(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Home Parish"
                  value={newParish}
                  onChange={(e) => setNewParish(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Mobile Number"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Dietary Restrictions (e.g. Diabetic, Vegetarian, Nut Allergy)"
                  value={newDietary}
                  onChange={(e) => setNewDietary(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Mobility / Pastoral Notes (e.g. Ground-floor room, Mixed-faith)"
                  value={newMobility}
                  onChange={(e) => setNewMobility(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingOpen(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#CB333B] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#b02b32]"
                >
                  Welcome Couple to Weekend
                </button>
              </div>
            </form>
          )}

          {weekendCandidates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
              No candidate couples are registered for this Weekend yet. Use &ldquo;Add Candidate
              Couple&rdquo; above or register candidates through the Weekend Registration page.
            </div>
          ) : (
            <div className="space-y-3">
              {weekendCandidates.map((c) => {
                const isEditing = editingId === c.id;
                const hasDietary =
                  c.dietaryRestrictions &&
                  c.dietaryRestrictions.trim() !== '' &&
                  !/^none$/i.test(c.dietaryRestrictions.trim());
                const hasMobility =
                  c.medicalMobilityNotes &&
                  c.medicalMobilityNotes.trim() !== '' &&
                  !/^none$/i.test(c.medicalMobilityNotes.trim());

                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {(c.wifeNickname || c.wifeName).trim() ? (
                            <>
                              {c.husbandNickname || c.husbandName} ❤️ {c.wifeNickname || c.wifeName}
                              <span className="ml-2 text-xs font-normal text-slate-500">
                                ({c.husbandName} &amp; {c.wifeName})
                              </span>
                            </>
                          ) : (
                            <>
                              {c.husbandName}
                              {c.husbandNickname && c.husbandNickname !== c.husbandName && (
                                <span className="ml-2 text-xs font-normal text-slate-500">
                                  ({c.husbandNickname})
                                </span>
                              )}
                            </>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {c.homeParish || 'Diocese of Parañaque'} · {c.contactNumber} · Room:{' '}
                          <strong className="text-slate-700">{c.roomNumber || 'Unassigned'}</strong>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Candidate invitation status"
                          disabled={!canEdit}
                          value={c.pipelineStage}
                          onChange={(e) =>
                            updateCandidatePipelineStage(
                              c.id,
                              e.target.value as CandidatePipelineStage
                            )
                          }
                          className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-[11px] font-bold text-slate-700"
                        >
                          {STAGE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        {canEdit && !isEditing && (
                          <button
                            type="button"
                            onClick={() => beginEdit(c)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            Edit Care Notes
                          </button>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 space-y-2.5 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <label className="block">
                            <span className="text-[11px] font-bold text-slate-700">
                              Dietary Restrictions
                            </span>
                            <input
                              type="text"
                              value={editDietary}
                              onChange={(e) => setEditDietary(e.target.value)}
                              placeholder="e.g. Diabetic, No Pork, Allergies"
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-bold text-slate-700">
                              Mobility / Ground-Floor / Pastoral Notes
                            </span>
                            <input
                              type="text"
                              value={editMobility}
                              onChange={(e) => setEditMobility(e.target.value)}
                              placeholder="e.g. Ground-floor room, Mixed-faith, Priest care"
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-bold text-slate-700">
                              Room Assignment
                            </span>
                            <input
                              type="text"
                              value={editRoom}
                              onChange={(e) => setEditRoom(e.target.value)}
                              placeholder="e.g. Room 104 (Ground Floor)"
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </label>
                          <label className="block">
                            <span className="text-[11px] font-bold text-slate-700">
                              Home Parish
                            </span>
                            <input
                              type="text"
                              value={editParish}
                              onChange={(e) => setEditParish(e.target.value)}
                              className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </label>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-600"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveCare(c.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#00A3AD] px-3 py-1 text-xs font-bold text-white hover:bg-[#008b94]"
                          >
                            <Save className="h-3.5 w-3.5" />
                            Save Notes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div
                          className={`rounded-lg border px-3 py-2 flex items-start gap-2 ${
                            hasDietary
                              ? 'border-amber-200 bg-amber-50/70 text-amber-950'
                              : 'border-slate-100 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <Utensils className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-700" />
                          <div>
                            <span className="font-bold text-[10px] uppercase tracking-wider block">
                              Dietary &amp; Meal Care
                            </span>
                            <span>{c.dietaryRestrictions || 'None reported'}</span>
                          </div>
                        </div>

                        <div
                          className={`rounded-lg border px-3 py-2 flex items-start gap-2 ${
                            hasMobility
                              ? 'border-rose-200 bg-rose-50/70 text-rose-950'
                              : 'border-slate-100 bg-slate-50 text-slate-500'
                          }`}
                        >
                          <Accessibility className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#CB333B]" />
                          <div>
                            <span className="font-bold text-[10px] uppercase tracking-wider block">
                              Mobility &amp; Pastoral Notes (For Priest)
                            </span>
                            <span>{c.medicalMobilityNotes || 'None reported'}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#53565A] px-4 py-2 text-xs font-bold text-white hover:bg-slate-700 transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
