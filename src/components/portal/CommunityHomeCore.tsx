'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CalendarDays,
  Check,
  Church,
  Copy,
  Heart,
  MapPin,
  MessageCircleHeart,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { CLICKABLE_CARD_CLASS, useUrlModalState } from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  COUPLE_ASPECT_LABELS,
  DIALOGUE_QUESTIONS,
  RELIGIOUS_ASPECT_LABELS,
  type CoupleDialogueAspect,
  type DialogueVocation,
  type ReligiousDialogueAspect,
} from '@/lib/dialogue-questions';
import {
  NINETY_DAY_GUARANTEE_QUESTIONS,
  NINETY_DAY_PRAYER_INTRO,
} from '@/lib/ninety-day-guarantee';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { MissionCallToActionCard } from '@/components/portal/MissionCallToActionCard';
import {
  DialogueGeneratorModal,
  type DialogueSourceTab,
} from '@/components/portal/DialogueGeneratorModal';
import { getDialectCopy, getLocalizedDialogueQuestion } from '@/lib/i18n/dialects';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import {
  MemberEventsCalendarModal,
  type MemberPortalEventItem,
} from '@/components/calendar/MemberEventsCalendarModal';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  formatWeekendName,
  formatWeekendTitleName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';

const TEN_MINUTES_SECONDS = 10 * 60;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const EVENT_TYPE_BADGE: Record<
  string,
  { label: string; variant: 'red' | 'yellow' | 'teal' | 'orange' | 'emerald' | 'slate' }
> = {
  original_weekend: { label: 'Weekend', variant: 'yellow' },
  deeper_weekend: { label: 'Deeper Weekend', variant: 'teal' },
  enrichment_session: { label: 'Enrichment', variant: 'emerald' },
  world_marriage_day: { label: 'World Marriage Day', variant: 'red' },
  family_day: { label: 'Family Day', variant: 'orange' },
  team_convention: { label: 'Convention', variant: 'teal' },
  priest_convention: { label: 'Clergy Conv.', variant: 'yellow' },
  board_meeting: { label: 'Board Meeting', variant: 'slate' },
  team_meeting: { label: 'Team Meeting', variant: 'slate' },
  other: { label: 'DOP Event', variant: 'slate' },
};

/**
 * Shared top experience used identically by both the community home view
 * (/member-portal) and the Presenting Team view (/team-portal):
 *  1. Original Weekend Class Photo Banner
 *  2. Upcoming WWME DOP Events & Interactive Month Calendar
 *  3. 10/10 Daily Dialogue Question Generator + Timer
 */
export function CommunityHomeCore({ mode = 'member' }: { mode?: 'member' | 'team' }) {
  const weekends = useCommunioStore((s) => s.weekends);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const dialectCopy = getDialectCopy(activeDialect);
  const ensureSundayTwinEventsForWeekend = useCommunioStore(
    (s) => s.ensureSundayTwinEventsForWeekend
  );
  const canEditWeekend =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_weekend';

  const [nowMs] = useState(() => Date.now());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarFocusEventId, setCalendarFocusEventId] = useState<string | null>(null);
  const [detailWeekendId, setDetailWeekendId] = useUrlModalState('weekend');

  const openCalendarPopup = (eventId?: string) => {
    setCalendarFocusEventId(eventId ?? null);
    setCalendarOpen(true);
  };

  useEffect(() => {
    const upcoming = weekends.filter((w) => w.status !== 'completed');
    upcoming.forEach((w) => ensureSundayTwinEventsForWeekend(w.id));
  }, [weekends, ensureSundayTwinEventsForWeekend]);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const nextUpcoming = getNextUpcomingWeekend(weekends);
  const daysToNext = nextUpcoming ? getDaysUntilWeekend(nextUpcoming.startDate) : null;

  const myOriginalWeekend = useMemo(() => {
    const allKnown = [
      ...weekends,
      ...SEED_WEEKENDS.filter((sw) => !weekends.some((w) => w.id === sw.id)),
    ];
    if (myProfile?.id === 'cp-master-zet') {
      const mar19 = allKnown.find((w) => w.id === 'wknd-mar-19');
      if (mar19) return mar19;
    }
    if (myProfile?.batchNumber) {
      const byBatch = allKnown.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    return (
      allKnown.find((w) => w.id === 'wknd-mar-19') ??
      allKnown.find((w) => w.status === 'completed') ??
      allKnown[0]
    );
  }, [weekends, myProfile]);

  const upcomingDopEvents = useMemo<MemberPortalEventItem[]>(() => {
    const upcomingWeekends = weekends.filter((w) => w.status !== 'completed');
    const upcomingWeekendIds = new Set(upcomingWeekends.map((w) => w.id));
    const completedWeekendIds = new Set(
      weekends.filter((w) => w.status === 'completed').map((w) => w.id)
    );

    const weekendEntries: MemberPortalEventItem[] = upcomingWeekends.map((w) => ({
      id: `wknd-${w.id}`,
      kind: 'weekend',
      title: `${formatWeekendName(w.startDate)} Weekend`,
      dateStr: w.startDate,
      endDateStr: w.endDate,
      startDatetime: `${w.startDate}T08:00:00+08:00`,
      endDatetime: `${w.endDate}T17:30:00+08:00`,
      venueName: w.venueName,
      subtitle: '',
      eventType: 'original_weekend',
      linkedWeekendId: w.id,
      weekend: w,
    }));

    const EXCLUDED_EVENT_TYPES = new Set([
      'board_meeting',
      'team_meeting',
      'team_convention',
    ]);

    const otherEvents: MemberPortalEventItem[] = communityEvents
      .filter((ev) => {
        if (ev.linkedWeekendId && completedWeekendIds.has(ev.linkedWeekendId)) return false;
        if (
          ev.eventType === 'original_weekend' &&
          !ev.isPreSalubongEnrichment &&
          !ev.isSundaySalubong &&
          ev.linkedWeekendId &&
          upcomingWeekendIds.has(ev.linkedWeekendId)
        ) {
          return false;
        }
        if (EXCLUDED_EVENT_TYPES.has(ev.eventType)) return false;
        if (ev.targetAudience === 'board_only' || ev.targetAudience === 'teams_only') return false;
        if (ev.eventType === 'priest_convention' && myProfile?.entityType !== 'clergy_religious') {
          return false;
        }
        return true;
      })
      .map((ev) => ({
        id: ev.id,
        kind: 'event',
        title: ev.title,
        dateStr: ev.startDatetime.slice(0, 10),
        endDateStr: ev.endDatetime ? ev.endDatetime.slice(0, 10) : undefined,
        startDatetime: ev.startDatetime,
        endDatetime: ev.endDatetime || ev.startDatetime,
        timeLabel: ev.isPreSalubongEnrichment
          ? '1:30 PM – 3:15 PM'
          : ev.isSundaySalubong
          ? '3:30 PM – 5:30 PM'
          : undefined,
        venueName: ev.venueName,
        subtitle: ev.topicOrModuleTitle || ev.description || '',
        speakerOrFacilitator: ev.speakerOrFacilitator,
        eventType: ev.eventType,
        linkedWeekendId: ev.linkedWeekendId,
        isPreSalubongEnrichment: ev.isPreSalubongEnrichment,
        isSundaySalubong: ev.isSundaySalubong,
        weekend: undefined,
      }));

    return [...weekendEntries, ...otherEvents].sort((a, b) => {
      const dateCmp = a.dateStr.localeCompare(b.dateStr);
      if (dateCmp !== 0) return dateCmp;
      return a.startDatetime.localeCompare(b.startDatetime);
    });
  }, [weekends, communityEvents, myProfile?.entityType]);

  // 10/10 Dialogue Generator State
  const [dqSourceTab, setDqSourceTab] = useState<DialogueSourceTab>('ninety_day');
  const [ninetyDayIndex, setNinetyDayIndex] = useState<number>(0);
  const [dqModalOpen, setDqModalOpen] = useState<boolean>(false);
  const [vocation, setVocation] = useState<DialogueVocation>(
    myProfile?.entityType === 'clergy_religious' ? 'religious' : 'couple'
  );
  const [selectedAspect, setSelectedAspect] = useState<string>('all');
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [copiedQuestion, setCopiedQuestion] = useState<boolean>(false);

  const [timerPhase, setTimerPhase] = useState<'writing' | 'sharing'>('writing');
  const [secondsLeft, setSecondsLeft] = useState<number>(TEN_MINUTES_SECONDS);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerPhase === 'writing') {
            setTimerPhase('sharing');
            return TEN_MINUTES_SECONDS;
          }
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerPhase]);

  const ninetyDayNormalizedSet = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return new Set(NINETY_DAY_GUARANTEE_QUESTIONS.map((q) => norm(q.question)));
  }, []);

  const filteredQuestions = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return DIALOGUE_QUESTIONS.filter((q) => {
      if (q.vocation !== vocation) return false;
      if (selectedAspect !== 'all' && q.aspect !== selectedAspect) return false;
      if (ninetyDayNormalizedSet.has(norm(q.question))) return false;
      return true;
    });
  }, [vocation, selectedAspect, ninetyDayNormalizedSet]);

  const activeQuestion =
    filteredQuestions[questionIndex % Math.max(1, filteredQuestions.length)] ??
    DIALOGUE_QUESTIONS[0];

  const currentNinetyDay =
    NINETY_DAY_GUARANTEE_QUESTIONS[ninetyDayIndex] ?? NINETY_DAY_GUARANTEE_QUESTIONS[0];

  const localizedRandomQuestion = getLocalizedDialogueQuestion(activeQuestion, activeDialect);

  const handleVocationSwitch = (next: DialogueVocation) => {
    setVocation(next);
    setSelectedAspect('all');
    setQuestionIndex(0);
  };

  const handleGenerateNextQuestion = () => {
    if (filteredQuestions.length <= 1) return;
    let nextIdx = Math.floor(Math.random() * filteredQuestions.length);
    if (nextIdx === questionIndex % filteredQuestions.length) {
      nextIdx = (nextIdx + 1) % filteredQuestions.length;
    }
    setQuestionIndex(nextIdx);
  };

  const handleCopyQuestion = async () => {
    try {
      const textToCopy =
        dqSourceTab === 'ninety_day'
          ? `Day ${currentNinetyDay.day} of 90 — "${currentNinetyDay.question}"`
          : `10/10 Daily Dialogue Question:\n"${localizedRandomQuestion}"`;
      await navigator.clipboard.writeText(textToCopy);
      setCopiedQuestion(true);
      setTimeout(() => setCopiedQuestion(false), 2000);
    } catch {
      setCopiedQuestion(false);
    }
  };

  const aspectLabels =
    vocation === 'couple' ? COUPLE_ASPECT_LABELS : RELIGIOUS_ASPECT_LABELS;

  const currentAspectLabel =
    vocation === 'couple'
      ? COUPLE_ASPECT_LABELS[activeQuestion.aspect as CoupleDialogueAspect]
      : RELIGIOUS_ASPECT_LABELS[activeQuestion.aspect as ReligiousDialogueAspect];

  return (
    <div className="space-y-4">
      {/* 1. Original Weekend Banner — opens full-featured pop-up without leaving current view */}
      {myOriginalWeekend && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setDetailWeekendId(myOriginalWeekend.id)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setDetailWeekendId(myOriginalWeekend.id);
            }
          }}
          className="group relative block min-h-[124px] sm:h-32 w-full cursor-pointer text-left overflow-hidden rounded-2xl border border-gray-200/80 bg-slate-900 shadow-sm transition-all hover:border-[#CB333B]/50 hover:shadow-md"
        >
          <img
            src={myOriginalWeekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg'}
            alt={`${formatWeekendTitleName(myOriginalWeekend.startDate)} Weekend Class Photo`}
            className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/55 to-slate-950/65" />
          <div className="relative flex min-h-[124px] sm:h-full flex-col items-start justify-end gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-5 text-white">
            <div className="min-w-0 w-full sm:w-auto space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <EntityTagButton
                  variant="gold"
                  icon={<Heart className="h-3 w-3 text-[#CB333B]" />}
                  showChevron
                  className="bg-[#F0B323] text-slate-900 border-[#F0B323] hover:bg-[#D89E1A] hover:text-slate-950"
                  target={{ kind: 'weekend', weekendId: myOriginalWeekend.id }}
                >
                  {myProfile?.entityType === 'clergy_religious'
                    ? 'My Original Weekend'
                    : 'Our Original Weekend'}
                </EntityTagButton>
                <span className="hidden sm:inline text-[11px] font-medium text-white/85">
                  {myOriginalWeekend.venueName} • {myOriginalWeekend.startDate}
                </span>
              </div>
              <h1 className="font-heading text-sm min-[380px]:text-base font-semibold tracking-tight text-white line-clamp-2 sm:truncate sm:text-xl">
                {formatWeekendTitleName(myOriginalWeekend.startDate)} Weekend — Live Your Best Life in Love
              </h1>
            </div>
          </div>
        </div>
      )}

      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={canEditWeekend}
        onClose={() => setDetailWeekendId(null)}
      />

      {/* 2 & 3. 50/50 Split: Mission-Driven Call to Action + Upcoming Events & 10/10 Dialogue Generator */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 fold-hinge-safe items-start">
        {/* LEFT HALF: Mission-Driven Call to Action ("Give a Weekend" / "Invite a Couple or Priest") + Upcoming Events */}
        <div className="space-y-4">
          <MissionCallToActionCard
            mode={mode}
            myProfile={myProfile}
            onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
            onOpenCalendar={() => openCalendarPopup()}
          />
          <Card
            accentStrip="yellow"
            role="button"
            tabIndex={0}
            onClick={() => openCalendarPopup()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openCalendarPopup();
              }
            }}
            className={`flex flex-col md:max-h-[340px] ${CLICKABLE_CARD_CLASS}`}
          >
          <CardHeader className="py-3 sm:py-3.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base font-montserrat-medium lowercase">
                <CalendarDays className="h-4 w-4 text-[#CB333B] shrink-0" />
                upcoming wwme dop events
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                {nextUpcoming && daysToNext !== null && (
                  <EntityTagButton
                    variant="yellow"
                    icon={<CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />}
                    showChevron
                    target={{ kind: 'weekend', weekendId: nextUpcoming.id }}
                  >
                    {daysToNext}d to {formatWeekendName(nextUpcoming.startDate)}
                  </EntityTagButton>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto overscroll-contain p-3.5 sm:p-4 space-y-2">
            {upcomingDopEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-5 text-center text-xs text-[#53565A]/75">
                No upcoming WWME DOP events scheduled yet.
              </div>
            ) : (
              upcomingDopEvents.map((ev) => {
                const badgeMeta = ev.isPreSalubongEnrichment
                  ? { label: '1:30 PM 📖 Pre-Salubong Enrichment', variant: 'teal' as const }
                  : ev.isSundaySalubong
                  ? { label: '3:30 PM 💒 Grand Salubong', variant: 'red' as const }
                  : EVENT_TYPE_BADGE[ev.eventType] ?? EVENT_TYPE_BADGE.other;
                const cardClass = ev.isPreSalubongEnrichment
                  ? 'border-[#00A3AD]/35 bg-[#00A3AD]/[0.06] hover:border-[#00A3AD]/60'
                  : ev.isSundaySalubong
                  ? 'border-[#CB333B]/35 bg-amber-50/45 hover:border-[#CB333B]/60'
                  : ev.kind === 'weekend'
                  ? 'border-[#CB333B]/30 bg-red-50/35'
                  : 'border-gray-100 bg-[#FAFAF8] hover:border-gray-200';

                return (
                  <div
                    key={ev.id}
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      openCalendarPopup(ev.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        openCalendarPopup(ev.id);
                      }
                    }}
                    className={`cursor-pointer rounded-xl border p-3 transition-colors ${cardClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-left font-heading text-xs font-semibold text-[#53565A] hover:text-[#CB333B] sm:text-sm">
                        {ev.title}
                      </span>
                      <div
                        className="flex flex-wrap items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <EntityTagButton
                          variant={badgeMeta.variant}
                          target={
                            ev.linkedWeekendId
                              ? { kind: 'weekend', weekendId: ev.linkedWeekendId }
                              : {
                                  kind: 'info',
                                  category: 'community event',
                                  title: ev.title,
                                  subtitle: `${ev.venueName} • ${ev.dateStr}`,
                                  summary: ev.subtitle || 'WWME Diocese of Parañaque community event.',
                                  facts: [
                                    { label: 'Venue', value: ev.venueName },
                                    { label: 'Date', value: ev.dateStr },
                                    ...(ev.timeLabel ? [{ label: 'Time', value: ev.timeLabel }] : []),
                                  ],
                                }
                          }
                        >
                          {badgeMeta.label}
                        </EntityTagButton>
                        {new Date(ev.endDatetime || ev.startDatetime).getTime() >= nowMs ? (
                          <>
                            {(ev.isPreSalubongEnrichment || ev.isSundaySalubong) && (
                              <button
                                type="button"
                                onClick={() => openCalendarPopup(ev.id)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#CB333B] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#a82830] transition-colors"
                              >
                                RSVP
                              </button>
                            )}
                            <AddToCalendarButton
                              variant="compact"
                              event={{
                                id: ev.id,
                                title: ev.title,
                                startDatetime: ev.startDatetime,
                                endDatetime: ev.endDatetime,
                                venueName: ev.venueName,
                                description: ev.subtitle,
                              }}
                            />
                            {ev.weekend && (
                              <InviteCoupleReligiousButton weekend={ev.weekend} variant="compact" />
                            )}
                          </>
                        ) : (
                          <EntityTagButton
                            variant="slate"
                            target={
                              ev.linkedWeekendId
                                ? { kind: 'weekend', weekendId: ev.linkedWeekendId }
                                : {
                                    kind: 'info',
                                    category: 'past community event',
                                    title: ev.title,
                                    subtitle: `${ev.venueName} • ${ev.dateStr}`,
                                    summary: ev.subtitle || 'Archived WWME DOP gathering.',
                                  }
                            }
                          >
                            Past Event
                          </EntityTagButton>
                        )}
                      </div>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#53565A]/80">
                      <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                      <span className="truncate">
                        {ev.venueName} • {ev.dateStr}
                        {ev.endDateStr && ev.endDateStr !== ev.dateStr ? ` to ${ev.endDateStr}` : ''}
                        {ev.timeLabel ? ` • ${ev.timeLabel}` : ''}
                      </span>
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
        </div>

        {/* RIGHT HALF: 10/10 Daily Dialogue Question Generator — click anywhere in card to pop up */}
        <div className="flex flex-col gap-3">
          <Card
            accentStrip="red"
            role="button"
            tabIndex={0}
            onClick={() => setDqModalOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setDqModalOpen(true);
              }
            }}
            className={`flex flex-col ${CLICKABLE_CARD_CLASS}`}
          >
            <CardHeader className="py-3 sm:py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base font-montserrat-medium lowercase">
                  <MessageCircleHeart className="h-4 w-4 text-[#CB333B] shrink-0" />
                  {dialectCopy.dqHeading}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 p-3.5 sm:p-4">
              {/* Source Tabs: 90-Day Guarantee vs Random Question */}
              <div
                className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setDqSourceTab('ninety_day')}
                  className={`cursor-pointer rounded-lg py-1.5 px-2 text-xs font-montserrat-medium transition-colors ${
                    dqSourceTab === 'ninety_day'
                      ? 'bg-[#CB333B] text-white shadow-2xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  90-Day Guarantee
                </button>
                <button
                  type="button"
                  onClick={() => setDqSourceTab('random')}
                  className={`cursor-pointer rounded-lg py-1.5 px-2 text-xs font-montserrat-medium transition-colors ${
                    dqSourceTab === 'random'
                      ? 'bg-[#00A3AD] text-white shadow-2xs'
                      : 'text-[#53565A] hover:text-[#007a82]'
                  }`}
                >
                  Random Question
                </button>
              </div>

              {dqSourceTab === 'ninety_day' ? (
                <div
                  className="flex flex-wrap items-center gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    aria-label="Select 90-Day Guarantee Day"
                    value={ninetyDayIndex}
                    onChange={(e) => setNinetyDayIndex(Number(e.target.value))}
                    className="h-8 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A]"
                  >
                    {NINETY_DAY_GUARANTEE_QUESTIONS.map((q, idx) => (
                      <option key={q.id} value={idx}>
                        Day {q.day} of 90
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setNinetyDayIndex((ninetyDayIndex + 1) % 90)}
                  >
                    Next Day
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleCopyQuestion}>
                    {copiedQuestion ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5" onClick={(e) => e.stopPropagation()}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex flex-wrap shrink-0 rounded-full border border-gray-200 bg-[#FAFAF8] p-0.5">
                      <button
                        type="button"
                        onClick={() => handleVocationSwitch('couple')}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          vocation === 'couple'
                            ? 'bg-[#CB333B] text-white shadow-xs'
                            : 'text-[#53565A] hover:text-[#CB333B]'
                        }`}
                      >
                        <Heart className="h-3 w-3" />
                        Couple
                      </button>
                      <button
                        type="button"
                        onClick={() => handleVocationSwitch('religious')}
                        className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          vocation === 'religious'
                            ? 'bg-[#00A3AD] text-white shadow-xs'
                            : 'text-[#53565A] hover:text-[#00A3AD]'
                        }`}
                      >
                        <Church className="h-3 w-3" />
                        {myProfile?.maritalStatus === 'widowed' ? 'Personal Prayer' : 'Priest/Religious'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button variant="primary" size="sm" onClick={handleGenerateNextQuestion}>
                        <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                        New
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleCopyQuestion}>
                        {copiedQuestion ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedAspect('all');
                        setQuestionIndex(0);
                      }}
                      className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        selectedAspect === 'all'
                          ? 'bg-[#53565A] text-white'
                          : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                      }`}
                    >
                      All Aspects
                    </button>
                    {Object.entries(aspectLabels).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setSelectedAspect(key);
                          setQuestionIndex(0);
                        }}
                        className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                          selectedAspect === key
                            ? vocation === 'couple'
                              ? 'bg-[#CB333B] text-white'
                              : 'bg-[#00A3AD] text-white'
                            : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Dialogue Prompt Box */}
              <div className="rounded-2xl border border-[#F0B323]/40 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/60 p-3.5 sm:p-4 space-y-2.5 transition-all hover:border-[#CB333B]/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {dqSourceTab === 'ninety_day' ? (
                    <EntityTagButton
                      variant="red"
                      showChevron
                      target={{
                        kind: 'info',
                        category: '90-day dialogue guarantee',
                        title: `Day ${currentNinetyDay.day} of 90`,
                        subtitle: 'WWME Philippines 90-Day Daily Dialogue',
                        summary: currentNinetyDay.question,
                        notes: NINETY_DAY_PRAYER_INTRO,
                      }}
                    >
                      Day {currentNinetyDay.day} of 90
                    </EntityTagButton>
                  ) : (
                    <EntityTagButton
                      variant={vocation === 'couple' ? 'red' : 'teal'}
                      icon={<Sparkles className="h-3 w-3" />}
                      showChevron
                      target={{
                        kind: 'info',
                        category: vocation === 'couple' ? 'couple dialogue aspect' : 'religious dialogue aspect',
                        title: currentAspectLabel,
                        subtitle: dialectCopy.dqHeading,
                        summary: localizedRandomQuestion,
                        notes: NINETY_DAY_PRAYER_INTRO,
                      }}
                    >
                      {currentAspectLabel}
                    </EntityTagButton>
                  )}
                </div>

                <blockquote className="font-heading text-sm font-montserrat-medium leading-relaxed text-[#53565A] sm:text-base">
                  {dqSourceTab === 'ninety_day' ? (
                    <>
                      <span className="font-bold text-[#CB333B]">
                        Day {currentNinetyDay.day} of 90:
                      </span>{' '}
                      &ldquo;{currentNinetyDay.question}&rdquo;
                    </>
                  ) : (
                    <>&ldquo;{localizedRandomQuestion}&rdquo;</>
                  )}
                </blockquote>
                <p className="text-[11px] font-montserrat-light leading-relaxed text-[#53565A]/80 border-t border-[#F0B323]/25 pt-2">
                  {NINETY_DAY_PRAYER_INTRO}
                </p>
                <p className="text-[11px] font-montserrat-light text-[#53565A]/70">
                  {dialectCopy.dqPrivacyNote}
                </p>

                <div
                  className="border-t border-[#F0B323]/30 pt-2.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs">
                    <Timer className="h-3.5 w-3.5 text-[#CB333B]" />
                    <span className="font-semibold text-[#53565A]">
                      {timerPhase === 'writing' ? '10m Writing' : '10m Sharing'}:
                    </span>
                    <span className="font-mono font-bold text-[#CB333B] tabular-nums">
                      {formatTimer(secondsLeft)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setTimerRunning((r) => !r)}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#CB333B] text-white hover:bg-[#B02A31]"
                      title={timerRunning ? 'Pause Timer' : 'Start 10/10 Timer'}
                    >
                      {timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTimerRunning(false);
                        setTimerPhase('writing');
                        setSecondsLeft(TEN_MINUTES_SECONDS);
                      }}
                      className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-gray-200 text-[#53565A] hover:text-[#CB333B]"
                      title="Reset Timer"
                    >
                      <RotateCcw className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Full-Screen Mobile-Friendly Dialogue Generator Pop-Up */}
      <DialogueGeneratorModal
        open={dqModalOpen}
        onClose={() => setDqModalOpen(false)}
        sourceTab={dqSourceTab}
        onChangeSourceTab={setDqSourceTab}
        ninetyDayIndex={ninetyDayIndex}
        onChangeNinetyDayIndex={setNinetyDayIndex}
        vocation={vocation}
        onSwitchVocation={handleVocationSwitch}
        isWidowed={myProfile?.maritalStatus === 'widowed'}
        aspectLabels={aspectLabels}
        selectedAspect={selectedAspect}
        onSelectAspect={(a) => {
          setSelectedAspect(a);
          setQuestionIndex(0);
        }}
        currentAspectLabel={currentAspectLabel}
        randomQuestionText={localizedRandomQuestion}
        randomPoolCount={filteredQuestions.length}
        onNextRandomQuestion={handleGenerateNextQuestion}
        copiedQuestion={copiedQuestion}
        onCopyQuestion={handleCopyQuestion}
        timerPhase={timerPhase}
        timerRunning={timerRunning}
        secondsLeft={secondsLeft}
        onToggleTimer={() => setTimerRunning((r) => !r)}
        onResetTimer={() => {
          setTimerRunning(false);
          setTimerPhase('writing');
          setSecondsLeft(TEN_MINUTES_SECONDS);
        }}
        onSwitchTimerPhase={() => {
          setTimerRunning(false);
          setTimerPhase((p) => (p === 'writing' ? 'sharing' : 'writing'));
          setSecondsLeft(TEN_MINUTES_SECONDS);
        }}
        dqHeading={dialectCopy.dqHeading}
        dqPrivacyNote={dialectCopy.dqPrivacyNote}
      />

      {/* Floating Interactive Month Calendar Pop-Up */}
      <MemberEventsCalendarModal
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        events={upcomingDopEvents}
        initialEventId={calendarFocusEventId}
      />
    </div>
  );
}
