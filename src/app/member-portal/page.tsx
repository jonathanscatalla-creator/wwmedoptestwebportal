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
import {
  formatCoupleName,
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

export default function EncounteredMemberPortalPage() {
  const weekends = useCommunioStore((s) => s.weekends);
  const scheduleItems = useCommunioStore((s) => s.scheduleItems);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const addCandidate = useCommunioStore((s) => s.addCandidate);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];
  const nextUpcoming = getNextUpcomingWeekend(weekends);
  const daysToNext = nextUpcoming ? getDaysUntilWeekend(nextUpcoming.startDate) : null;

  // ---------------- 1. WEEKEND SCHEDULES STATE ----------------
  const [selectedWeekendId, setSelectedWeekendId] = useState<string>(
    nextUpcoming?.id ?? weekends[0]?.id ?? ''
  );
  const selectedWeekend = weekends.find((w) => w.id === selectedWeekendId) ?? weekends[0];
  const selectedSchedule = scheduleItems.filter((s) => s.weekendId === selectedWeekend?.id);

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
    <div className="space-y-6">
      {/* Warm Encountered Member Header */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Badge variant="yellow">
              <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
              WWME DOP Encountered Community
            </Badge>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Live Your Best Life in Love
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Practice your daily 10/10 Dialogue, view upcoming Diocese of Parañaque Weekend schedules, invite new couples, priests, and religious, and keep {myProfile?.entityType === 'clergy_religious' ? 'your' : 'our'} profile updated.
            </p>
          </div>
          <Link href="/my-profile">
            <Button variant="primary">
              <UserCog className="h-4 w-4 text-[#F0B323]" />
              {myProfile?.entityType === 'clergy_religious' ? 'Change My Profile' : 'Change Our Profile'}
            </Button>
          </Link>
        </div>
      </div>

      {/* PRIMARY 50/50 SPLIT LAYOUT: WEEKEND SCHEDULES & 10/10 DIALOGUE GENERATOR */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 items-stretch">
        {/* LEFT HALF: WWME DOP WEEKEND SCHEDULES */}
        <Card accentStrip="yellow" className="flex flex-col">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <CalendarDays className="h-5 w-5 text-[#CB333B]" />
                  WWME DOP Weekend Schedules
                </CardTitle>
                <CardDescription>
                  Upcoming &amp; past Diocese of Parañaque Marriage Encounter Weekends and AO2019 prayer schedule.
                </CardDescription>
              </div>
              {nextUpcoming && daysToNext !== null && (
                <Badge variant="yellow">
                  <CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />
                  {daysToNext} days to {formatWeekendTitleName(nextUpcoming.startDate)}
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4">
            {/* Weekend Cards Selector */}
            <div className="space-y-2.5">
              {weekends.map((w) => {
                const isSelected = w.id === selectedWeekend?.id;
                return (
                  <div
                    key={w.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedWeekendId(w.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedWeekendId(w.id);
                      }
                    }}
                    className={`w-full cursor-pointer rounded-xl border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#CB333B] bg-red-50/40 ring-1 ring-[#CB333B]/15'
                        : 'border-gray-100 bg-[#FAFAF8] hover:border-gray-300'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-heading text-sm font-semibold text-[#53565A] sm:text-base">
                        {formatWeekendTitleName(w.startDate)} Weekend
                      </h3>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={w.status === 'completed' ? 'emerald' : 'yellow'}>
                          {w.status === 'completed' ? 'Completed' : 'Upcoming'}
                        </Badge>
                        <InviteCoupleReligiousButton weekend={w} variant="compact" />
                      </div>
                    </div>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#53565A]/80">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                      <span>
                        {w.venueName} • {w.startDate} to {w.endDate}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#53565A]/70">{w.theme}</p>
                  </div>
                );
              })}
            </div>

            {/* Selected Weekend Prayer & Talk Schedule */}
            {selectedWeekend && (
              <div className="flex flex-1 flex-col rounded-2xl border border-[#00A3AD]/25 bg-[#FAFAF8] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#00777F]">
                    Prayer &amp; Talk Schedule — {formatWeekendTitleName(selectedWeekend.startDate)}
                  </p>
                  <Badge variant="teal">AO2019 Schedule</Badge>
                </div>
                {selectedSchedule.length === 0 ? (
                  <p className="py-4 text-xs text-[#53565A]/70">
                    Detailed talk schedule for this Weekend will be posted closer to the Weekend dates.
                  </p>
                ) : (
                  <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                    {selectedSchedule.slice(0, 14).map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Badge variant="slate">D{item.dayNumber}</Badge>
                          <span className="font-semibold text-[#CB333B] shrink-0">
                            {item.scheduledTime}
                          </span>
                          <span className="truncate font-medium text-[#53565A]">
                            {item.activityTitle}
                          </span>
                        </div>
                        {item.dialogueMinutes > 0 && (
                          <span className="shrink-0 text-[11px] text-[#00A3AD]">
                            {item.dialogueMinutes}m
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* RIGHT HALF: 10/10 DAILY DIALOGUE QUESTION GENERATOR */}
        <Card accentStrip="red" className="flex flex-col">
          <CardHeader>
            <div className="flex flex-col gap-3">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <MessageCircleHeart className="h-5 w-5 text-[#CB333B]" />
                  10/10 Daily Dialogue Question Generator
                </CardTitle>
                <CardDescription>
                  Choose Married Couple or Priest / Religious, pick a relationship aspect, and begin your 10/10 dialogue.
                </CardDescription>
              </div>
              {/* Vocation Toggle */}
              <div className="inline-flex rounded-full border border-gray-200 bg-[#FAFAF8] p-1 self-start">
                <button
                  type="button"
                  onClick={() => handleVocationSwitch('couple')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    vocation === 'couple'
                      ? 'bg-[#CB333B] text-white shadow-xs'
                      : 'text-[#53565A] hover:text-[#CB333B]'
                  }`}
                >
                  <Heart className="h-3.5 w-3.5" />
                  Married Couple
                </button>
                <button
                  type="button"
                  onClick={() => handleVocationSwitch('religious')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    vocation === 'religious'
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
          <CardContent className="flex flex-1 flex-col justify-between gap-4">
            {/* Aspect Filter Pills */}
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                {vocation === 'couple'
                  ? 'Filter by Aspect of Couple Relationship'
                  : 'Filter by Relationship with the People of God'}
              </p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAspect('all');
                    setQuestionIndex(0);
                  }}
                  className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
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
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${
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

            {/* Generated Question Spotlight Card */}
            <div className="flex flex-1 flex-col justify-between rounded-2xl border border-[#F0B323]/40 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/60 p-5 space-y-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant={vocation === 'couple' ? 'red' : 'teal'}>
                    <Sparkles className="h-3 w-3" />
                    {currentAspectLabel}
                  </Badge>
                  <span className="text-[11px] text-[#53565A]/65">
                    {filteredQuestions.length} prompts
                  </span>
                </div>

                <blockquote className="font-heading text-base font-semibold leading-relaxed text-[#53565A] sm:text-lg">
                  &ldquo;{activeQuestion.question}&rdquo;
                </blockquote>
              </div>

              <div className="border-t border-[#F0B323]/30 pt-4">
                {/* Built-in 10/10 Timer */}
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs">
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
    </div>
  );
}
