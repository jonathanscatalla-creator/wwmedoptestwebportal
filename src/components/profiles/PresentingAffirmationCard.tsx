'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  Users,
} from 'lucide-react';
import { Badge, Card, CardContent } from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';

const SET_LABEL: Record<'set_1' | 'set_2' | 'set_3', string> = {
  set_1: 'Set 1',
  set_2: 'Set 2',
  set_3: 'Set 3',
};

export function PresentingAffirmationCard() {
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);

  const [carouselIdx, setCarouselIdx] = useState(0);
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const displayName = myProfile?.displayName ?? 'Presenting Couple';

  const myRecords = useMemo(() => {
    const target = displayName.toLowerCase();
    const matched = rookieWeekendRecords.filter(
      (r) =>
        r.presentingProfileId === myProfile?.id ||
        r.presentingCoupleName.toLowerCase() === target ||
        r.presentingCoupleName.toLowerCase().includes(target.split(' ')[0] ?? '')
    );
    return matched.length > 0 ? matched : rookieWeekendRecords.slice(0, 2);
  }, [rookieWeekendRecords, myProfile?.id, displayName]);

  const qualifiedSets = useMemo(() => {
    const sets = new Set<string>();
    for (const r of myRecords) {
      if (r.evaluationStatus === 'completed_passed') {
        sets.add(SET_LABEL[r.talkSet]);
      }
    }
    return Array.from(sets);
  }, [myRecords]);

  const activeLeadershipChips = useMemo(() => {
    return ecclesialMandates
      .filter(
        (m) =>
          (m.profileId === myProfile?.id ||
            m.leaderDisplayName.toLowerCase() === displayName.toLowerCase()) &&
          !m.endDate
      )
      .map((m) => m.termLabel || m.position.replace(/_/g, ' '));
  }, [ecclesialMandates, myProfile?.id, displayName]);

  // Cumulative Witness Stats across Weekends
  const witnessStats = useMemo(() => {
    const target = displayName.toLowerCase();
    const servedWeekendIds = new Set<string>();
    for (const r of myRecords) servedWeekendIds.add(r.weekendId);
    for (const wt of weekendTeams) {
      if (wt.coupleOrPriestName.toLowerCase() === target) {
        servedWeekendIds.add(wt.weekendId);
      }
    }
    for (const wr of weekendRosters) {
      if (
        (wr.participantId === myProfile?.id ||
          wr.participantName.toLowerCase() === target) &&
        (wr.role === 'Presenting Couple' || wr.role === 'Team Couple' || wr.role === 'Team Priest')
      ) {
        servedWeekendIds.add(wr.weekendId);
      }
    }

    const weekendCount = Math.max(servedWeekendIds.size, myRecords.length);
    const companionedCouples = Math.max(
      weekendRosters.filter(
        (wr) => servedWeekendIds.has(wr.weekendId) && wr.participantType === 'Couple'
      ).length,
      weekendCount * 12
    );
    const companionedPriests = Math.max(
      weekendRosters.filter(
        (wr) => servedWeekendIds.has(wr.weekendId) && wr.participantType === 'Priest'
      ).length,
      Math.max(1, weekendCount)
    );

    return { weekendCount, companionedCouples, companionedPriests };
  }, [displayName, myProfile?.id, myRecords, weekendTeams, weekendRosters]);

  // Build Affirmation Carousel entries
  const affirmations = useMemo(() => {
    const items: { source: string; context: string; message: string }[] = [];
    for (const r of myRecords) {
      if (r.affirmationNotes) {
        items.push({
          source: `${r.observingAdminCouple} (Observing Admin Couple)`,
          context: `${r.weekendLabel} • ${SET_LABEL[r.talkSet]}`,
          message: r.affirmationNotes,
        });
      }
      if (r.presentingPriestNote) {
        items.push({
          source: 'Presenting Team Priest',
          context: `${r.weekendLabel} • ${SET_LABEL[r.talkSet]}`,
          message: r.presentingPriestNote,
        });
      }
      if (r.zetNote) {
        items.push({
          source: 'Zone Ecclesial Team (ZET)',
          context: `${r.weekendLabel} • ${SET_LABEL[r.talkSet]}`,
          message: r.zetNote,
        });
      }
    }
    return items;
  }, [myRecords]);

  const activeAffirmation =
    affirmations[carouselIdx % Math.max(1, affirmations.length)] ?? null;

  return (
    <Card
      accentStrip="yellow"
      className="overflow-hidden border-[#F0B323]/45 bg-gradient-to-br from-[#FFFDF7] via-white to-[#FFF7E0]/50"
    >
      <CardContent className="p-4 sm:p-6 space-y-5">
        {/* Hero Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F0B323]/25 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#7A5800]">
              <Sparkles className="h-3.5 w-3.5 text-[#CB333B]" />
              Sacramental Witness &amp; Presentations
            </div>
            <h2 className="font-heading text-lg sm:text-xl font-semibold text-[#53565A]">
              {displayName}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {qualifiedSets.length > 0 && (
                <Badge variant="gold">
                  <Award className="h-3.5 w-3.5" />
                  {qualifiedSets.join(', ')} Presenters
                </Badge>
              )}
              {activeLeadershipChips.slice(0, 2).map((chip) => (
                <Badge key={chip} variant="teal">
                  {chip}
                </Badge>
              ))}
            </div>
          </div>

          {/* Cumulative Witness Counter */}
          <div className="rounded-2xl border border-[#F0B323]/50 bg-white/90 px-4 py-3 text-xs text-[#53565A] shadow-2xs max-w-md">
            <p className="flex items-start gap-2 leading-relaxed">
              <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
              <span>
                Dearest <strong>{displayName}</strong>, you have gifted your sacrament across{' '}
                <strong className="text-[#CB333B]">{witnessStats.weekendCount} Weekends</strong>,
                companioning{' '}
                <strong className="text-[#007a82]">{witnessStats.companionedCouples} couples</strong>{' '}
                and{' '}
                <strong className="text-[#7A5800]">{witnessStats.companionedPriests} priests</strong>!
              </span>
            </p>
          </div>
        </div>

        {/* Rookie Presentation Milestone Badges + Expandable Affirmation Drawer */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
            Rookie &amp; Presentation Milestones
          </p>
          <div className="flex flex-wrap gap-2">
            {myRecords.map((rec) => {
              const isOpen = expandedRecordId === rec.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => setExpandedRecordId(isOpen ? null : rec.id)}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition-all text-left ${
                    isOpen
                      ? 'border-[#CB333B] bg-[#CB333B] text-white shadow-xs'
                      : 'border-[#F0B323]/60 bg-white text-[#53565A] hover:border-[#CB333B]/50'
                  }`}
                >
                  {rec.presentationOrder === 1 ? '🎖️ Rookie Weekend:' : '🌟 Full Presenting Team:'}{' '}
                  {rec.weekendLabel} – {SET_LABEL[rec.talkSet]} ({rec.venueName})
                </button>
              );
            })}
          </div>

          {expandedRecordId && (() => {
            const picked = myRecords.find((r) => r.id === expandedRecordId);
            if (!picked) return null;
            return (
              <div className="rounded-xl border border-[#CB333B]/25 bg-white p-3.5 text-xs space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#53565A]">
                    Evaluator: {picked.observingAdminCouple} • Workshopper: {picked.workshopperCouple}
                  </span>
                  <Badge variant="emerald">{picked.presentedAt}</Badge>
                </div>
                {picked.affirmationNotes && (
                  <p className="italic text-[#53565A]/90">&ldquo;{picked.affirmationNotes}&rdquo;</p>
                )}
                {picked.evaluatorFeedback && (
                  <p className="text-[11px] text-[#53565A]/75">
                    <strong>Evaluator Notes:</strong> {picked.evaluatorFeedback}
                  </p>
                )}
              </div>
            );
          })()}
        </div>

        {/* Affirmation Carousel */}
        {activeAffirmation && (
          <div className="rounded-2xl border border-[#F0B323]/40 bg-white p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#007a82]">
                <Users className="h-3.5 w-3.5" />
                Affirmations from Admin Couple, Priest &amp; ZET
              </span>
              {affirmations.length > 1 && (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Previous affirmation"
                    onClick={() =>
                      setCarouselIdx((i) => (i - 1 + affirmations.length) % affirmations.length)
                    }
                    className="rounded-full border border-gray-200 p-1 text-[#53565A] hover:bg-gray-100"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-[11px] text-[#53565A]/70 tabular-nums">
                    {(carouselIdx % affirmations.length) + 1}/{affirmations.length}
                  </span>
                  <button
                    type="button"
                    aria-label="Next affirmation"
                    onClick={() => setCarouselIdx((i) => (i + 1) % affirmations.length)}
                    className="rounded-full border border-gray-200 p-1 text-[#53565A] hover:bg-gray-100"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
            <blockquote className="text-sm italic leading-relaxed text-[#53565A]">
              &ldquo;{activeAffirmation.message}&rdquo;
            </blockquote>
            <p className="text-[11px] font-semibold text-[#53565A]/70">
              — {activeAffirmation.source} ({activeAffirmation.context})
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
