'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CalendarDays,
  Check,
  CheckCircle2,
  Church,
  Copy,
  Heart,
  MapPin,
  MessageCircleHeart,
  Pause,
  Play,
  RotateCcw,
  Send,
  Shuffle,
  Sparkles,
  Timer,
  UserCog,
  UserPlus,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { ParishSelect } from '@/components/ui/ParishSelect';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  COUPLE_ASPECT_LABELS,
  DIALOGUE_QUESTIONS,
  RELIGIOUS_ASPECT_LABELS,
  type CoupleDialogueAspect,
  type DialogueVocation,
  type ReligiousDialogueAspect,
} from '@/lib/dialogue-questions';
import { DOP_PARISHES } from '@/lib/parishes';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import {
  MemberEventsCalendarModal,
  type MemberPortalEventItem,
} from '@/components/calendar/MemberEventsCalendarModal';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  formatCoupleName,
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

export default function EncounteredMemberPortalPage() {
  const weekends = useCommunioStore((s) => s.weekends);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const setActiveWeekendId = useCommunioStore((s) => s.setActiveWeekendId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const addCandidate = useCommunioStore((s) => s.addCandidate);
  const ensureSundayTwinEventsForWeekend = useCommunioStore(
    (s) => s.ensureSundayTwinEventsForWeekend
  );

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarFocusEventId, setCalendarFocusEventId] = useState<string | null>(null);

  const openCalendarPopup = (eventId?: string) => {
    setCalendarFocusEventId(eventId ?? null);
    setCalendarOpen(true);
  };

  // Ensure every upcoming Weekend has its linked 1:30 PM Pre-Salubong Enrichment & 3:30 PM Grand Salubong provisioned
  useEffect(() => {
    const upcoming = weekends.filter((w) => w.status !== 'completed');
    upcoming.forEach((w) => ensureSundayTwinEventsForWeekend(w.id));
  }, [weekends, ensureSundayTwinEventsForWeekend]);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const nextUpcoming = getNextUpcomingWeekend(weekends);
  const daysToNext = nextUpcoming ? getDaysUntilWeekend(nextUpcoming.startDate) : null;

  // Resolve the user's own Original Weekend (current ZET is from WWME DOP MAR '19)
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

  // ---------------- 1. ALL UPCOMING DOP EVENTS (including Pre-Salubong Enrichment & Grand Salubong) ----------------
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

    const EXCLUDED_MEMBER_EVENT_TYPES = new Set([
      'board_meeting',
      'team_meeting',
      'team_convention',
    ]);

    const otherEvents: MemberPortalEventItem[] = communityEvents
      .filter((ev) => {
        if (ev.linkedWeekendId && completedWeekendIds.has(ev.linkedWeekendId)) return false;
        // Deduplicate only the parent original_weekend record; ALWAYS keep Sunday Pre-Salubong Enrichment & Grand Salubong!
        if (
          ev.eventType === 'original_weekend' &&
          !ev.isPreSalubongEnrichment &&
          !ev.isSundaySalubong &&
          ev.linkedWeekendId &&
          upcomingWeekendIds.has(ev.linkedWeekendId)
        ) {
          return false;
        }
        if (EXCLUDED_MEMBER_EVENT_TYPES.has(ev.eventType)) return false;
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

  // ---------------- 2. 10/10 DIALOGUE GENERATOR STATE ----------------
  const [vocation, setVocation] = useState<DialogueVocation>(
    myProfile?.entityType === 'clergy_religious' ? 'religious' : 'couple'
  );
  const [selectedAspect, setSelectedAspect] = useState<string>('all');
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [copiedQuestion, setCopiedQuestion] = useState<boolean>(false);

  // Built-in 10/10 Timer (10 min Writing -> 10 min Sharing)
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

  const filteredQuestions = useMemo(() => {
    return DIALOGUE_QUESTIONS.filter((q) => {
      if (q.vocation !== vocation) return false;
      if (selectedAspect !== 'all' && q.aspect !== selectedAspect) return false;
      return true;
    });
  }, [vocation, selectedAspect]);

  const activeQuestion =
    filteredQuestions[questionIndex % Math.max(filteredQuestions.length, 1)] ??
    DIALOGUE_QUESTIONS[0];

  const handleVocationSwitch = (nextVocation: DialogueVocation) => {
    setVocation(nextVocation);
    setSelectedAspect('all');
    setQuestionIndex(0);
  };

  const handleGenerateNextQuestion = () => {
    if (filteredQuestions.length <= 1) return;
    setQuestionIndex((prev) => {
      let next = Math.floor(Math.random() * filteredQuestions.length);
      if (next === prev % filteredQuestions.length) {
        next = (prev + 1) % filteredQuestions.length;
      }
      return next;
    });
  };

  const handleCopyQuestion = async () => {
    if (!activeQuestion) return;
    const text = `WWME 10/10 Dialogue Question:\n"${activeQuestion.question}"`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedQuestion(true);
      setTimeout(() => setCopiedQuestion(false), 2500);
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

  // ---------------- 3. EASY INVITE A COUPLE / PRIEST / RELIGIOUS STATE ----------------
  const [inviteeType, setInviteeType] = useState<'couple' | 'religious'>('couple');
  const [inviteFriendNames, setInviteFriendNames] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);

  const [refHusband, setRefHusband] = useState('');
  const [refWife, setRefWife] = useState('');
  const [refReligiousName, setRefReligiousName] = useState('');
  const [refContact, setRefContact] = useState('');
  const [refParish, setRefParish] = useState<string>(DOP_PARISHES[0]);
  const [referralSaved, setReferralSaved] = useState(false);

  const upcomingTitle = nextUpcoming
    ? formatWeekendTitleName(nextUpcoming.startDate)
    : 'WWME DOP';
  const greetingName =
    inviteFriendNames.trim() ||
    (inviteeType === 'couple' ? 'Dear Friends' : 'Dear Father / Sister / Brother');
  const inviteMessage =
    inviteeType === 'couple'
      ? `Hi ${greetingName}! ❤️ We would love to invite you to the upcoming ${upcomingTitle} Marriage Encounter Weekend (${nextUpcoming?.startDate ?? 'upcoming dates'} at ${nextUpcoming?.venueName ?? 'our diocesan retreat venue'}). It was such a gift to our marriage—just the two of you, no group sharing, only deeper love and honest communication. You can register or inquire easily here: /register — Love, ${myProfile?.displayName ?? 'Your WWME Friends'}`
      : `Peace be with you, ${greetingName}! ❤️ We warmly invite you to experience the upcoming ${upcomingTitle} Worldwide Marriage Encounter Weekend (${nextUpcoming?.startDate ?? 'upcoming dates'} at ${nextUpcoming?.venueName ?? 'our diocesan retreat venue'}). WWME deeply enriches the relationship of priests and consecrated religious with the People of God. You can register or inquire easily here: /register — Gratefully, ${myProfile?.displayName ?? 'Your WWME Community'}`;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteMessage);
      setCopiedInvite(true);
      setTimeout(() => setCopiedInvite(false), 2500);
    } catch {
      setCopiedInvite(false);
    }
  };

  const handleReferInvitee = (e: FormEvent) => {
    e.preventDefault();
    if (!nextUpcoming) return;
    if (inviteeType === 'couple') {
      if (!refHusband.trim() || !refWife.trim()) return;
      addCandidate({
        weekendId: nextUpcoming.id,
        husbandName: refHusband.trim(),
        husbandNickname: refHusband.trim(),
        wifeName: refWife.trim(),
        wifeNickname: refWife.trim(),
        contactNumber: refContact.trim(),
        homeParish: refParish,
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'None',
        roomNumber: 'TBD',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'invited_sponsor',
        sponsorCouple: myProfile?.displayName ?? authEmail ?? 'Encountered Member',
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
      setRefHusband('');
      setRefWife('');
    } else {
      if (!refReligiousName.trim()) return;
      addCandidate({
        weekendId: nextUpcoming.id,
        husbandName: refReligiousName.trim(),
        husbandNickname: refReligiousName.trim(),
        wifeName: '(Clergy / Religious)',
        wifeNickname: 'Clergy/Religious',
        contactNumber: refContact.trim(),
        homeParish: refParish,
        weddingAnniversary: '',
        dietaryRestrictions: 'None',
        medicalMobilityNotes: 'Priest / Consecrated Religious invitee',
        roomNumber: 'TBD',
        regFeeStatus: 'pending',
        amountPaid: 0,
        palancaReceived: false,
        pipelineStage: 'invited_sponsor',
        sponsorCouple: myProfile?.displayName ?? authEmail ?? 'Encountered Member',
        loveLetterCount: 0,
        checkedIn: false,
        nametagIssued: false,
        roomKeyIssued: false,
      });
      setRefReligiousName('');
    }
    setRefContact('');
    setReferralSaved(true);
    setTimeout(() => setReferralSaved(false), 4000);
  };

  return (
    <div className="space-y-4">
      {/* Clickable Weekend Class Picture Banner -> User's Own Completed Weekend Page */}
      {myOriginalWeekend && (
        <Link
          href={`/weekends/${myOriginalWeekend.id}`}
          onClick={() => setActiveWeekendId(myOriginalWeekend.id)}
          className="group relative block h-28 sm:h-32 w-full overflow-hidden rounded-2xl border border-gray-200/80 bg-slate-900 shadow-sm transition-all hover:border-[#CB333B]/50 hover:shadow-md"
        >
          <img
            src={myOriginalWeekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg'}
            alt={`${formatWeekendTitleName(myOriginalWeekend.startDate)} Weekend Class Photo`}
            className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-900/45 to-slate-950/60" />
          <div className="absolute inset-0 flex items-end justify-between gap-3 p-3.5 sm:items-center sm:p-5 text-white">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#F0B323] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-900 shadow-xs">
                  <Heart className="h-3 w-3 text-[#CB333B]" />
                  {myProfile?.entityType === 'clergy_religious'
                    ? 'My Original Weekend'
                    : 'Our Original Weekend'}
                </span>
                <span className="hidden sm:inline text-[11px] font-medium text-white/85">
                  {myOriginalWeekend.venueName} • {myOriginalWeekend.startDate}
                </span>
              </div>
              <h1 className="font-heading text-base font-semibold tracking-tight text-white truncate sm:text-xl">
                {formatWeekendTitleName(myOriginalWeekend.startDate)} Weekend — Live Your Best Life in Love
              </h1>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#CB333B] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors group-hover:bg-[#B02A31]">
              {myProfile?.entityType === 'clergy_religious'
                ? 'My Weekend Page'
                : 'Our Weekend Page'}
              <ArrowRight className="h-3.5 w-3.5 text-[#F0B323]" />
            </span>
          </div>
        </Link>
      )}

      {/* PRIMARY 50/50 SPLIT LAYOUT: ALL UPCOMING DOP EVENTS & 10/10 DIALOGUE GENERATOR (Fits within 1 viewport) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 items-start">
        {/* LEFT HALF: ALL UPCOMING WWME DOP EVENTS (Excluding Completed Weekends) */}
        <Card accentStrip="yellow" className="flex flex-col md:max-h-[430px]">
          <CardHeader className="py-3 sm:py-3.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <CalendarDays className="h-4 w-4 text-[#CB333B] shrink-0" />
                Upcoming WWME DOP Events
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                {nextUpcoming && daysToNext !== null && (
                  <Badge variant="yellow">
                    <CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />
                    {daysToNext}d to {formatWeekendName(nextUpcoming.startDate)}
                  </Badge>
                )}
                <button
                  type="button"
                  onClick={() => openCalendarPopup()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#007a82] hover:bg-[#00A3AD]/20 transition-colors"
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Month Calendar
                </button>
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
                    className={`rounded-xl border p-3 transition-colors ${cardClass}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => openCalendarPopup(ev.id)}
                        className="text-left font-heading text-xs font-semibold text-[#53565A] hover:text-[#CB333B] sm:text-sm cursor-pointer"
                      >
                        {ev.title}
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Badge variant={badgeMeta.variant} className="text-[10px]">
                          {badgeMeta.label}
                        </Badge>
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
                    {ev.subtitle && (
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#53565A]/70">
                        {ev.subtitle}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* RIGHT HALF: 10/10 DAILY DIALOGUE QUESTION GENERATOR (Compact height matching screen) */}
        <div className="flex flex-col gap-3">
          <Card accentStrip="red" className="flex flex-col">
            <CardHeader className="py-3 sm:py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <MessageCircleHeart className="h-4 w-4 text-[#CB333B] shrink-0" />
                  10/10 Daily Dialogue
                </CardTitle>
                {/* Vocation Toggle */}
                <div className="inline-flex shrink-0 rounded-full border border-gray-200 bg-[#FAFAF8] p-0.5">
                  <button
                    type="button"
                    onClick={() => handleVocationSwitch('couple')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      vocation === 'couple'
                        ? 'bg-[#CB333B] text-white shadow-xs'
                        : 'text-[#53565A] hover:text-[#CB333B]'
                    }`}
                  >
                    <Heart className="h-3 w-3" />
                    Married Couple
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVocationSwitch('religious')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
                      vocation === 'religious'
                        ? 'bg-[#00A3AD] text-white shadow-xs'
                        : 'text-[#53565A] hover:text-[#00A3AD]'
                    }`}
                  >
                    <Church className="h-3 w-3" />
                    Priest / Religious
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 p-3.5 sm:p-4">
              {/* Aspect Filter Pills (compact single scrollable row) */}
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

              {/* Primary Action Buttons: Immediately Below Filter Pills */}
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="primary" size="sm" onClick={handleGenerateNextQuestion}>
                  <Shuffle className="h-4 w-4 text-[#F0B323]" />
                  New 10/10 Question
                </Button>
                <Button variant="outline" size="sm" onClick={handleCopyQuestion}>
                  {copiedQuestion ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Prompt
                    </>
                  )}
                </Button>
              </div>

              {/* Compact Generated Question Spotlight Card (hugs content cleanly) */}
              <div className="rounded-2xl border border-[#F0B323]/40 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/60 p-3.5 sm:p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={vocation === 'couple' ? 'red' : 'teal'}>
                    <Sparkles className="h-3 w-3" />
                    {currentAspectLabel}
                  </Badge>
                  <span className="text-[11px] text-[#53565A]/65">
                    {filteredQuestions.length} prompts
                  </span>
                </div>

                <blockquote className="font-heading text-sm font-semibold leading-relaxed text-[#53565A] sm:text-base">
                  &ldquo;{activeQuestion.question}&rdquo;
                </blockquote>

                <div className="border-t border-[#F0B323]/30 pt-2.5">
                  {/* Built-in 10/10 Timer */}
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

      {/* SECONDARY SPLIT: EASY INVITE NEW COUPLES / PRIESTS / RELIGIOUS + CHANGE MY OWN PROFILE */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: Easy Way to Invite Couples, Priests, or Religious */}
        <Card accentStrip="teal" className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-[#00A3AD]" />
                  Invite a Couple, Priest, or Religious to a WWME Weekend
                </CardTitle>
                <CardDescription>
                  Share the gift of a WWME Weekend in seconds — send a personal invite or refer a couple, priest, or consecrated religious directly to Pillar 1 (The Weekend).
                </CardDescription>
              </div>
              <div className="inline-flex rounded-full border border-gray-200 bg-[#FAFAF8] p-1 self-start shrink-0">
                <button
                  type="button"
                  onClick={() => setInviteeType('couple')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    inviteeType === 'couple'
                      ? 'bg-[#CB333B] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" />
                  Couple
                </button>
                <button
                  type="button"
                  onClick={() => setInviteeType('religious')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    inviteeType === 'religious'
                      ? 'bg-[#00A3AD] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#00A3AD]'
                  }`}
                >
                  <Church className="h-3.5 w-3.5" />
                  Priest / Religious
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Option 1: 1-Click Shareable Personal Invite */}
            <div className="space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
              <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                Option 1: Quick Personal Invite Message
              </h3>
              <Input
                value={inviteFriendNames}
                onChange={(e) => setInviteFriendNames(e.target.value)}
                placeholder={
                  inviteeType === 'couple'
                    ? "Friends' names (e.g., Mark & Joy) — optional"
                    : 'Name (e.g., Fr. Marco or Sr. Maria) — optional'
                }
              />
              <p className="rounded-xl border border-gray-200 bg-white p-3 text-xs leading-relaxed text-[#53565A]">
                {inviteMessage}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" onClick={handleCopyInvite}>
                  {copiedInvite ? (
                    <>
                      <Check className="h-4 w-4 text-[#F0B323]" />
                      Invite Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#F0B323]" />
                      Copy Invite
                    </>
                  )}
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(inviteMessage)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button size="sm" variant="teal">
                    <Send className="h-3.5 w-3.5" />
                    WhatsApp
                  </Button>
                </a>
                <a
                  href={`mailto:?subject=${encodeURIComponent(`Invitation to ${upcomingTitle} WWME Weekend`)}&body=${encodeURIComponent(inviteMessage)}`}
                >
                  <Button size="sm" variant="outline">
                    Email
                  </Button>
                </a>
              </div>
            </div>

            {/* Option 2: 10-Second Direct Referral to Pillar 1 */}
            <div className="space-y-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-4">
              <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                Option 2: Refer {inviteeType === 'couple' ? 'a Couple' : 'a Priest / Religious'} ({upcomingTitle})
              </h3>
              {referralSaved && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Thank you! Your referral has been added to Pillar 1&apos;s invitation list with you as Sponsor.
                </div>
              )}
              <form onSubmit={handleReferInvitee} className="space-y-3">
                {inviteeType === 'couple' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      required
                      value={refHusband}
                      onChange={(e) => setRefHusband(e.target.value)}
                      placeholder="Husband's Name *"
                    />
                    <Input
                      required
                      value={refWife}
                      onChange={(e) => setRefWife(e.target.value)}
                      placeholder="Wife's Name *"
                    />
                  </div>
                ) : (
                  <Input
                    required
                    value={refReligiousName}
                    onChange={(e) => setRefReligiousName(e.target.value)}
                    placeholder="Priest / Religious Name (e.g., Fr. Marco Reyes) *"
                  />
                )}
                <Input
                  value={refContact}
                  onChange={(e) => setRefContact(e.target.value)}
                  placeholder="Mobile Number or Email (+63...)"
                />
                <ParishSelect value={refParish} onChange={setRefParish} />
                <Button type="submit" variant="primary" size="sm" className="w-full">
                  <UserPlus className="h-4 w-4 text-[#F0B323]" />
                  Submit Referral
                  {inviteeType === 'couple' && refHusband && refWife
                    ? ` (${formatCoupleName(refHusband, refWife)})`
                    : inviteeType === 'religious' && refReligiousName
                    ? ` (${refReligiousName})`
                    : ''}
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>

        {/* Right col: How to Change Our / My Profile */}
        <Card accentStrip="red" className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-[#CB333B]" />
              {myProfile?.entityType === 'clergy_religious' ? 'Change My Profile' : 'Change Our Profile'}
            </CardTitle>
            <CardDescription>
              Keep {myProfile?.entityType === 'clergy_religious' ? 'your' : 'our'} contact details, home parish, wedding anniversary, and privacy preferences up to date.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {myProfile ? (
              <div className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-4 space-y-1.5 text-xs text-[#53565A]">
                <p className="font-heading text-base font-semibold text-[#53565A]">
                  {myProfile.displayName}
                </p>
                <p>{myProfile.homeParish}</p>
                {myProfile.vicariate && <p className="text-[#53565A]/70">{myProfile.vicariate}</p>}
                {myProfile.husbandEmail && (
                  <p className="text-[#00A3AD] font-medium">{myProfile.husbandEmail}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#53565A]/75">
                Signed in as <strong>{authEmail || 'Encountered Member'}</strong>.
              </p>
            )}

            <ol className="space-y-2 rounded-xl border border-gray-100 bg-white p-3.5 text-xs text-[#53565A]/85 list-decimal list-inside">
              <li>
                Click{' '}
                <strong>
                  {myProfile?.entityType === 'clergy_religious' ? 'Open My Profile' : 'Open Our Profile'}
                </strong>{' '}
                below.
              </li>
              <li>Update mobile numbers, email, home parish, dietary notes, or RA 10173 privacy opt-ins.</li>
              <li>Click <strong>Save {myProfile?.entityType === 'clergy_religious' ? 'My' : 'Our'} Profile</strong> — updates take effect immediately.</li>
            </ol>

            <Link href="/my-profile" className="block">
              <Button variant="primary" className="w-full">
                {myProfile?.entityType === 'clergy_religious' ? 'Open My Profile' : 'Open Our Profile'}{' '}
                <ArrowRight className="h-4 w-4 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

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
