'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEVEN_TEAM_VOTER_SLOTS } from '@/lib/weekend-staging';
import { formatWeekendName } from '@/lib/utils';
import type {
  PreTeamVoteChoice,
  PresentingTeamVoterSlot,
  WeekendBatch,
} from '@/types/communio';

interface PreTeamDiscernmentDrawerProps {
  open: boolean;
  onClose: () => void;
  weekend: WeekendBatch;
  canVote: boolean;
  actorName: string;
  actorProfileId?: string;
}

export function PreTeamDiscernmentDrawer({
  open,
  onClose,
  weekend,
  canVote,
  actorName,
  actorProfileId,
}: PreTeamDiscernmentDrawerProps) {
  const candidates = useCommunioStore((s) => s.candidates);
  const votes = useCommunioStore((s) => s.weekendPreTeamDiscernments);
  const castPreTeamDiscernmentVote = useCommunioStore((s) => s.castPreTeamDiscernmentVote);

  const [activeSlot, setActiveSlot] = useState<PresentingTeamVoterSlot>('setter_1_h');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const weekendCandidates = useMemo(
    () => candidates.filter((c) => c.weekendId === weekend.id),
    [candidates, weekend.id]
  );

  const weekendVotes = useMemo(
    () => votes.filter((v) => v.weekendId === weekend.id),
    [votes, weekend.id]
  );

  if (!open) return null;

  const activeSlotMeta =
    SEVEN_TEAM_VOTER_SLOTS.find((s) => s.slot === activeSlot) ?? SEVEN_TEAM_VOTER_SLOTS[0];

  const handleCastVote = (candidateId: string, choice: PreTeamVoteChoice) => {
    if (!canVote) return;
    const key = `${candidateId}:${activeSlot}`;
    castPreTeamDiscernmentVote({
      weekendId: weekend.id,
      candidateId,
      voterSlot: activeSlot,
      voterProfileId: actorProfileId,
      voterName: `${activeSlotMeta.label} (${actorName})`,
      vote: choice,
      pastoralComments: commentDrafts[key] ?? '',
    });
    setStatusNotice(
      `Prayerful discernment recorded for ${activeSlotMeta.label}. Individual responses stay confidential until all 7 presenting team members have shared.`
    );
    setTimeout(() => setStatusNotice(null), 3500);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-2xl border-l border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with upper-right pinned Close button */}
        <div className="relative bg-gradient-to-r from-[#53565A] via-[#46494d] to-[#CB333B] pl-5 pr-16 py-4 text-white shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F0B323]">
              <Lock className="h-3 w-3" />
              Sunday Morning Confidential Session
            </span>
          </div>
          <h2 className="mt-1 text-lg font-extrabold">
            Sunday Pre-Team Prayerful Discernment
          </h2>
          <p className="text-xs text-white/85">
            {formatWeekendName(weekend.startDate)} · 7 Presenting Team Members (3 Couples + Team
            Priest)
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pre-Team Discernment"
            className="absolute right-3.5 top-3.5 z-10 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Confidentiality & Active Team Member Selector */}
        <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5 space-y-3 shrink-0">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 flex items-start gap-2.5">
            <EyeOff className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Confidential Team Discernment:</strong> Each team member&apos;s response
              remains private until all <strong>7 Presenting Team members</strong> have
              prayerfully shared their discernment for a couple.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-extrabold text-slate-700">
              Presenting Team Member (7 Members):
            </label>
            <select
              aria-label="Select Presenting Team Member Seat"
              value={activeSlot}
              onChange={(e) => setActiveSlot(e.target.value as PresentingTeamVoterSlot)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800"
            >
              {SEVEN_TEAM_VOTER_SLOTS.map((s) => (
                <option key={s.slot} value={s.slot}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {statusNotice && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              {statusNotice}
            </div>
          )}

          {weekendCandidates.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-xs text-slate-500">
              No candidate couples are registered for this Weekend batch yet. Once couples are
              registered in Phase 1, they will automatically appear here for Sunday morning
              Pre-Team discernment.
            </div>
          ) : (
            weekendCandidates.map((cand) => {
              const candVotes = weekendVotes.filter((v) => v.candidateId === cand.id);
              const myVote = candVotes.find((v) => v.voterSlot === activeSlot);
              const uniqueSlotsCount = new Set(candVotes.map((v) => v.voterSlot)).size;
              const isUnlocked = uniqueSlotsCount >= 7;

              const yesCount = candVotes.filter((v) => v.vote === 'discern_yes').length;
              const notYetCount = candVotes.filter((v) => v.vote === 'discern_not_yet').length;
              const abstainCount = candVotes.filter((v) => v.vote === 'abstain').length;
              const commentKey = `${cand.id}:${activeSlot}`;

              return (
                <div
                  key={cand.id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                        <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                        {(cand.wifeNickname || cand.wifeName).trim()
                          ? `${cand.husbandNickname || cand.husbandName} ❤️ ${cand.wifeNickname || cand.wifeName}`
                          : cand.husbandName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {cand.homeParish || 'Diocese of Parañaque'} · Room{' '}
                        {cand.roomNumber || 'TBA'}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                        isUnlocked
                          ? 'border-emerald-200 bg-emerald-100 text-emerald-800'
                          : 'border-slate-200 bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isUnlocked ? (
                        <>
                          <Unlock className="h-3 w-3" />
                          All 7 Shared Together
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" />
                          Private ({uniqueSlotsCount}/7 Shared)
                        </>
                      )}
                    </span>
                  </div>

                  {/* Active Team Member Private Discernment Controls */}
                  {canVote && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700">
                          Private Discernment for {activeSlotMeta.label}
                        </span>
                        {myVote && (
                          <span className="font-extrabold text-emerald-700">
                            Recorded (
                            {myVote.vote === 'discern_yes'
                              ? 'Discern Yes'
                              : myVote.vote === 'discern_not_yet'
                              ? 'Not Yet'
                              : 'Abstain'}
                            )
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        placeholder="Optional private pastoral reflection for discernment..."
                        value={commentDrafts[commentKey] ?? myVote?.pastoralComments ?? ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({
                            ...prev,
                            [commentKey]: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleCastVote(cand.id, 'discern_yes')}
                          className={`rounded-lg px-2.5 py-2 text-xs font-extrabold transition ${
                            myVote?.vote === 'discern_yes'
                              ? 'bg-emerald-600 text-white shadow-sm'
                              : 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
                          }`}
                        >
                          Discern Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCastVote(cand.id, 'discern_not_yet')}
                          className={`rounded-lg px-2.5 py-2 text-xs font-extrabold transition ${
                            myVote?.vote === 'discern_not_yet'
                              ? 'bg-[#CB333B] text-white shadow-sm'
                              : 'border border-red-200 bg-white text-[#CB333B] hover:bg-red-50'
                          }`}
                        >
                          Not Yet
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCastVote(cand.id, 'abstain')}
                          className={`rounded-lg px-2.5 py-2 text-xs font-extrabold transition ${
                            myVote?.vote === 'abstain'
                              ? 'bg-[#53565A] text-white shadow-sm'
                              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          Abstain
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Sealed vs Unlocked Tally */}
                  {isUnlocked ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-emerald-950 flex items-center gap-1.5">
                          <Sparkles className="h-3.5 w-3.5 text-[#F0B323]" />
                          All 7 Presenting Team Responses Shared
                        </span>
                        <span className="font-extrabold text-emerald-800">
                          Yes: {yesCount} · Not Yet: {notYetCount} · Abstain: {abstainCount}
                        </span>
                      </div>
                      {yesCount === 7 && (
                        <p className="text-[11px] font-bold text-emerald-900 flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Joyful 7/7 Pre-Team Discernment Unity — Ready for Pillar 2 Pre-Team
                          Invitation!
                        </p>
                      )}
                      {candVotes.some((v) => v.pastoralComments) && (
                        <div className="border-t border-emerald-200/70 pt-2 space-y-1">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800">
                            Team Pastoral Reflections:
                          </p>
                          {candVotes
                            .filter((v) => v.pastoralComments)
                            .map((v) => (
                              <p key={v.id} className="text-[11px] text-emerald-950">
                                • &ldquo;{v.pastoralComments}&rdquo;
                              </p>
                            ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-600 flex items-center justify-between">
                      <span>
                        Summary opens once all 7 presenting team members have shared in prayer.
                      </span>
                      <span className="font-extrabold text-slate-800">{uniqueSlotsCount}/7</span>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 flex justify-end shrink-0">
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
  );
}
