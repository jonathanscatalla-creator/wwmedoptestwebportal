'use client';

import { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { usePermissions } from '@/hooks/usePermissions';
import { useCommunioStore } from '@/store/useCommunioStore';

const SET_LABEL: Record<'set_1' | 'set_2' | 'set_3', string> = {
  set_1: 'Set 1',
  set_2: 'Set 2',
  set_3: 'Set 3',
};

export function PresentingAffirmationCard() {
  const { isZET, role } = usePermissions();
  const canEditWeekends =
    isZET || role === 'pillar_weekend' || role === 'pillar_teams';
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);

  const [carouselIdx, setCarouselIdx] = useState(0);
  const [popupOpen, setPopupOpen] = useState(false);
  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);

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
    <>
    <Card
      accentStrip="yellow"
      role="button"
      tabIndex={0}
      onClick={() => setPopupOpen(true)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setPopupOpen(true);
        }
      }}
      className="cursor-pointer overflow-hidden border-[#F0B323]/45 bg-gradient-to-br from-[#FFFDF7] via-white to-[#FFF7E0]/50 transition-shadow hover:shadow-md"
    >
      <CardContent className="p-4 sm:p-6 space-y-5">
        {/* Hero Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <EntityTagButton
              variant="gold"
              icon={<Sparkles className="h-3.5 w-3.5 text-[#CB333B]" />}
              target={{
                kind: 'info',
                category: 'sacramental witness',
                title: displayName,
                subtitle: `${witnessStats.weekendCount} Weekends Presented`,
                summary: `Dearest ${displayName}, your love has blessed ${witnessStats.weekendCount} Weekends, inspiring ${witnessStats.companionedCouples} couples and ${witnessStats.companionedPriests} priests.`,
              }}
            >
              Sacramental Witness &amp; Presentations
            </EntityTagButton>
            <h2 className="font-heading text-lg sm:text-xl font-semibold text-[#53565A]">
              {displayName}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {qualifiedSets.length > 0 && (
                <EntityTagButton
                  variant="gold"
                  icon={<Award className="h-3.5 w-3.5" />}
                  showChevron
                  target={{ kind: 'dossier', profileId: myProfile?.id, displayName }}
                >
                  {qualifiedSets.join(', ')} Presenters
                </EntityTagButton>
              )}
              {activeLeadershipChips.slice(0, 2).map((chip) => (
                <EntityTagButton
                  key={chip}
                  variant="teal"
                  showChevron
                  target={{ kind: 'dossier', profileId: myProfile?.id, displayName }}
                >
                  {chip}
                </EntityTagButton>
              ))}
            </div>
          </div>

          {/* Cumulative Witness Counter */}
          <div className="rounded-2xl border border-[#F0B323]/50 bg-white/90 px-4 py-3 text-xs text-[#53565A] shadow-2xs max-w-md">
            <p className="flex items-start gap-2 leading-relaxed">
              <Heart className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
              <span>
                Dearest <strong>{displayName}</strong>, your love has blessed{' '}
                <strong className="text-[#CB333B]">{witnessStats.weekendCount} Weekends</strong>,
                inspiring{' '}
                <strong className="text-[#007a82]">{witnessStats.companionedCouples} couples</strong>{' '}
                and{' '}
                <strong className="text-[#7A5800]">{witnessStats.companionedPriests} priests</strong>!
              </span>
            </p>
          </div>
        </div>

        {/* Rookie Presentation Milestone Tags — Live Clickable Weekends */}
        <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
            Rookie &amp; Presentation Milestones
          </p>
          <div className="flex flex-wrap gap-2">
            {myRecords.map((rec) => (
              <EntityTagButton
                key={rec.id}
                variant="gold"
                size="sm"
                icon={<Calendar className="h-3.5 w-3.5 text-[#00A3AD]" />}
                showChevron
                target={{ kind: 'weekend', weekendId: rec.weekendId }}
              >
                {rec.presentationOrder === 1 ? '🎖️ Rookie Weekend:' : '🌟 Full Presenting Team:'}{' '}
                {rec.weekendLabel} – {SET_LABEL[rec.talkSet]} ({rec.venueName})
              </EntityTagButton>
            ))}
          </div>
        </div>

        {/* Affirmation Carousel */}
        {activeAffirmation && (
          <div
            className="rounded-2xl border border-[#F0B323]/40 bg-white p-4 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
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
                    className="cursor-pointer rounded-full border border-gray-200 p-1 text-[#53565A] hover:bg-gray-100"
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
                    className="cursor-pointer rounded-full border border-gray-200 p-1 text-[#53565A] hover:bg-gray-100"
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

    {/* Full-Screen Sacramental Witness & Affirmations Pop-Up */}
    {popupOpen && (
      <div
        className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-3 sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-label="Sacramental Witness & Affirmations"
        onClick={() => setPopupOpen(false)}
      >
        <div
          className="relative w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-3xl max-h-[90svh] overflow-y-auto overflow-x-clip rounded-2xl border border-[#F0B323]/60 bg-white shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-[#F0B323]/35 bg-gradient-to-r from-[#FFFDF7] to-[#FFF7E0]/60 px-5 py-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#CB333B]">
                Sacramental Witness &amp; Words of Affirmation
              </p>
              <h3 className="font-heading text-lg font-semibold text-[#53565A] sm:text-xl">
                {displayName}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPopupOpen(false)}
              aria-label="Close"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-slate-500 hover:bg-slate-200/70 hover:text-[#CB333B]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="space-y-5 p-5">
            <div className="rounded-2xl border border-[#F0B323]/50 bg-[#FFFDF7] p-4 text-sm text-[#53565A] leading-relaxed">
              Dearest <strong>{displayName}</strong>, thank you for sharing the joy of your sacrament across{' '}
              <strong className="text-[#CB333B]">{witnessStats.weekendCount} Weekends</strong>, companioning{' '}
              <strong className="text-[#007a82]">{witnessStats.companionedCouples} couples</strong> and{' '}
              <strong className="text-[#7A5800]">{witnessStats.companionedPriests} priests</strong>!
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]/75">
                Weekends Presented (Tap any Weekend for full details)
              </p>
              <div className="space-y-2">
                {myRecords.map((rec) => (
                  <div
                    key={rec.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setDetailWeekendId(rec.weekendId)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setDetailWeekendId(rec.weekendId);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-[#F0B323]/45 bg-[#FAFAF8] p-3.5 space-y-1.5 transition-colors hover:border-[#CB333B]/50 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-heading text-sm font-semibold text-[#53565A]">
                        <Calendar className="h-4 w-4 text-[#00A3AD]" />
                        {rec.presentationOrder === 1 ? '🎖️ Rookie Weekend:' : '🌟 Full Presenting Team:'}{' '}
                        {rec.weekendLabel} – {SET_LABEL[rec.talkSet]}
                      </span>
                      <EntityTagButton
                        variant="emerald"
                        showChevron
                        target={{ kind: 'weekend', weekendId: rec.weekendId }}
                      >
                        {rec.presentedAt}
                      </EntityTagButton>
                    </div>
                    <p className="text-xs text-[#53565A]/80">
                      Venue: {rec.venueName} • Evaluator: {rec.observingAdminCouple} • Workshopper: {rec.workshopperCouple}
                    </p>
                    {rec.affirmationNotes && (
                      <p className="italic text-xs text-[#53565A]/90">
                        &ldquo;{rec.affirmationNotes}&rdquo;
                      </p>
                    )}
                    {rec.evaluatorFeedback && (
                      <p className="text-xs text-[#53565A]/75">
                        <strong>Evaluator Notes:</strong> {rec.evaluatorFeedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {affirmations.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#007a82]">
                  All Words of Affirmation ({affirmations.length})
                </p>
                <div className="space-y-2">
                  {affirmations.map((a, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1"
                    >
                      <blockquote className="text-sm italic leading-relaxed text-[#53565A]">
                        &ldquo;{a.message}&rdquo;
                      </blockquote>
                      <p className="text-xs font-semibold text-[#53565A]/70">
                        — {a.source} ({a.context})
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )}

    <WeekendDetailModal
      weekendId={detailWeekendId}
      canEdit={canEditWeekends}
      onClose={() => setDetailWeekendId(null)}
    />
    </>
  );
}
