'use client';

import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Globe2,
  Info,
  Lock,
  Maximize2,
  MessageCircleHeart,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { CLICKABLE_CARD_CLASS } from '@/components/ui/UniversalCardModal';
import { DialogueGeneratorModal } from '@/components/portal/DialogueGeneratorModal';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  COUPLE_ASPECT_LABELS,
  DIALOGUE_QUESTIONS,
  PASTORAL_DQ_DISCLAIMER,
  RELIGIOUS_ASPECT_LABELS,
  detectDefaultDialogueVocation,
  type CoupleDialogueAspect,
  type DialogueVocation,
  type ReligiousDialogueAspect,
} from '@/lib/dialogue-questions';
import {
  NINETY_DAY_GUARANTEE_QUESTIONS,
  NINETY_DAY_PRAYER_INTRO,
} from '@/lib/ninety-day-guarantee';
import {
  SUPPORTED_DIALECTS,
  getDialectCopy,
  getLocalizedDialogueQuestion,
} from '@/lib/i18n/dialects';
import { FEAST_CATEGORY_META } from '@/data/feastCompanionQuestions';
import {
  addDaysToDateKey,
  getLocalizedFeastPrompt,
  getManilaTodayDateKey,
  resolveLiturgicalDialogueDay,
} from '@/lib/liturgicalCalendar';
import type { DqMode } from '@/lib/entry-mode';
import type { CommunityProfile, SupportedDialect } from '@/types/communio';

const TEN_MINUTES_SECONDS = 10 * 60;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getJourneyMeetingLabel(day: number): string {
  const meetingNum = Math.min(6, Math.max(1, Math.ceil(day / 15)));
  return `Meeting ${meetingNum} of 6`;
}

function subscribeViewport(cb: () => void) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VIEWPORT_MODE_EVENT, cb);
  window.addEventListener('resize', cb);
  return () => {
    window.removeEventListener(VIEWPORT_MODE_EVENT, cb);
    window.removeEventListener('resize', cb);
  };
}

function getIsPortraitSnapshot(): boolean {
  if (typeof window === 'undefined') return false;
  const st = resolveActiveViewportState();
  return st.resolved === 'phone' || (st.resolved === 'tablet' && st.orientation === 'portrait');
}

interface DailyDialogueGeneratorCardProps {
  myProfile?: CommunityProfile | null;
  /** On phone & tablet views (< lg or phone/tablet view mode), render a compact bordered widget showing the question immediately and opening the full DQ modal on tap (default true; set false on standalone /dialogue). */
  compactOnPhone?: boolean;
  /** When true, fills its parent Phone Portrait Bento grid cell (`h-full min-h-0 overflow-hidden`) so Row 5 occupies an exact 2x2 Bento track. */
  fillPhoneBentoCell?: boolean;
  /** On Desktop (1024px+), render inline without outer border/shadow (used in Unified Member Portal hero row). */
  borderlessDesktop?: boolean;
  /** V2 Desktop/Tablet Landscape Center Bento Panel: constrains height cleanly inside the 6x2 Bento Grid. */
  bentoDesktopMode?: boolean;
  /** Tablet Portrait (768px-1023px) lower-left 2x2 Bento Panel: full inline card with 20px corners and explicit action labels. */
  bentoTabletPortraitMode?: boolean;
}

/**
 * Universal 3-Mode 10/10 Daily Dialogue Question Generator card:
 * 1. 365-Day Feast Companion (Philippine CBCP Liturgical Calendar + WWME Feasts)
 * 2. 90-Day Journey (Structured 90-day / 6-meeting Dialogue Journey progression)
 * 3. Random Prompt (Topic- & vocation-filtered pool)
 *
 * Always positioned in <RoleDashboardHero /> across every role and pillar dashboard,
 * as well as the standalone `/dialogue` Sacred Space view.
 */
export function DailyDialogueGeneratorCard({
  myProfile,
  compactOnPhone = true,
  fillPhoneBentoCell = false,
  borderlessDesktop = false,
  bentoDesktopMode = false,
  bentoTabletPortraitMode = false,
}: DailyDialogueGeneratorCardProps) {
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const setActiveDialect = useCommunioStore((s) => s.setActiveDialect);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const { dqMode, dqJourneyDay, updateDqPreferences } = useFirebaseAuth();
  const dialectCopy = getDialectCopy(activeDialect);
  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    () => false
  );
  const compactInlineControls = isPortrait && !compactOnPhone && !bentoTabletPortraitMode;

  // Automatic vocation detection from signed-in profile & active Testing Role Switcher
  const vocation: DialogueVocation = useMemo(
    () => detectDefaultDialogueVocation(myProfile, activeRole, testRolePresetId),
    [myProfile, activeRole, testRolePresetId]
  );

  // 365-Day Feast Companion date (defaults to today in Asia/Manila)
  const [feastDateKey, setFeastDateKey] = useState<string>(() => getManilaTodayDateKey());
  const [dqModalOpen, setDqModalOpen] = useState<boolean>(false);
  const [selectedAspect, setSelectedAspect] = useState<string>('all');
  const [questionIndex, setQuestionIndex] = useState<number>(0);
  const [copiedQuestion, setCopiedQuestion] = useState<boolean>(false);

  const [timerPhase, setTimerPhase] = useState<'writing' | 'sharing'>('writing');
  const [secondsLeft, setSecondsLeft] = useState<number>(TEN_MINUTES_SECONDS);
  const [timerRunning, setTimerRunning] = useState<boolean>(false);

  const aspectLabels =
    vocation === 'couple' ? COUPLE_ASPECT_LABELS : RELIGIOUS_ASPECT_LABELS;
  const effectiveSelectedAspect =
    selectedAspect === 'all' || selectedAspect in aspectLabels ? selectedAspect : 'all';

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

  const religiousPool = useMemo(
    () => DIALOGUE_QUESTIONS.filter((q) => q.vocation === 'religious'),
    []
  );

  const filteredQuestions = useMemo(() => {
    const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    return DIALOGUE_QUESTIONS.filter((q) => {
      if (q.vocation !== vocation) return false;
      if (effectiveSelectedAspect !== 'all' && q.aspect !== effectiveSelectedAspect) return false;
      if (vocation === 'couple' && ninetyDayNormalizedSet.has(norm(q.question))) return false;
      return true;
    });
  }, [vocation, effectiveSelectedAspect, ninetyDayNormalizedSet]);

  const activeQuestion =
    filteredQuestions[questionIndex % Math.max(1, filteredQuestions.length)] ??
    DIALOGUE_QUESTIONS.find((q) => q.vocation === vocation) ??
    DIALOGUE_QUESTIONS[0];

  const localizedRandomQuestion = getLocalizedDialogueQuestion(activeQuestion, activeDialect);

  // Mode 2: 90-Day Journey (Vocation-aware: Couples get 90-Day Guarantee, Priests/Religious get AO2019 90-day progression)
  const safeJourneyDay = Math.min(90, Math.max(1, dqJourneyDay));
  const currentNinetyDay =
    NINETY_DAY_GUARANTEE_QUESTIONS[safeJourneyDay - 1] ?? NINETY_DAY_GUARANTEE_QUESTIONS[0];
  const journeyMeetingLabel = getJourneyMeetingLabel(safeJourneyDay);

  const journeyQuestionText = useMemo(() => {
    if (vocation === 'religious') {
      const religiousEntry =
        religiousPool[(safeJourneyDay - 1) % Math.max(1, religiousPool.length)] ??
        DIALOGUE_QUESTIONS.find((q) => q.vocation === 'religious') ??
        activeQuestion;
      return getLocalizedDialogueQuestion(religiousEntry, activeDialect);
    }
    if (activeDialect === 'english') {
      return currentNinetyDay.question;
    }
    const dialectPrefix: Record<Exclude<SupportedDialect, 'english'>, string> = {
      taglish: `Day ${safeJourneyDay} (10/10 Dialogue): `,
      cebuano: `Adlaw ${safeJourneyDay} (10/10 Dialogue): `,
      hiligaynon: `Adlaw ${safeJourneyDay} (10/10 Dialogue): `,
      bikol: `Aldaw ${safeJourneyDay} (10/10 Dialogue): `,
    };
    return `${dialectPrefix[activeDialect]}${currentNinetyDay.question}`;
  }, [vocation, religiousPool, safeJourneyDay, activeQuestion, activeDialect, currentNinetyDay]);

  // Mode 3: 365-Day Feast Companion (Philippine CBCP Liturgical Calendar + WWME Feasts)
  const resolvedFeast = useMemo(
    () => resolveLiturgicalDialogueDay(feastDateKey),
    [feastDateKey]
  );
  const feastQuestionText = useMemo(
    () => getLocalizedFeastPrompt(resolvedFeast.entry, vocation, activeDialect),
    [resolvedFeast.entry, vocation, activeDialect]
  );
  const feastCategoryMeta = FEAST_CATEGORY_META[resolvedFeast.entry.category];

  const handleModeChange = (nextMode: DqMode) => {
    void updateDqPreferences({ dqMode: nextMode });
  };

  const handleJourneyDayChange = (nextDay: number) => {
    const clamped = Math.min(90, Math.max(1, nextDay));
    void updateDqPreferences({ dqJourneyDay: clamped });
  };

  const handleGenerateNextQuestion = () => {
    if (filteredQuestions.length <= 1) return;
    let nextIdx = Math.floor(Math.random() * filteredQuestions.length);
    if (nextIdx === questionIndex % filteredQuestions.length) {
      nextIdx = (nextIdx + 1) % filteredQuestions.length;
    }
    setQuestionIndex(nextIdx);
  };

  const handleStepFeastDate = (deltaDays: number) => {
    setFeastDateKey((prev) => addDaysToDateKey(prev, deltaDays));
  };

  const handleResetFeastToToday = () => {
    setFeastDateKey(getManilaTodayDateKey());
  };

  const handleCopyQuestion = async () => {
    try {
      let textToCopy = '';
      if (dqMode === 'feast_365') {
        textToCopy = `${resolvedFeast.shortDate} — ${resolvedFeast.entry.title}\n"${feastQuestionText}"`;
      } else if (dqMode === 'journey_90') {
        textToCopy = `Day ${safeJourneyDay} of 90 (${journeyMeetingLabel}) — "${journeyQuestionText}"`;
      } else {
        textToCopy = `10/10 Daily Dialogue Question (${vocation === 'couple' ? 'For Couples' : 'For Priests & Religious'}):\n"${localizedRandomQuestion}"`;
      }
      await navigator.clipboard.writeText(textToCopy);
      setCopiedQuestion(true);
      window.setTimeout(() => setCopiedQuestion(false), 2000);
    } catch {
      setCopiedQuestion(false);
    }
  };

  const currentAspectLabel =
    vocation === 'couple'
      ? COUPLE_ASPECT_LABELS[activeQuestion.aspect as CoupleDialogueAspect] ?? 'Couple Dialogue'
      : RELIGIOUS_ASPECT_LABELS[activeQuestion.aspect as ReligiousDialogueAspect] ??
        'Priestly & Religious Dialogue';

  const pastoralDisclaimer = PASTORAL_DQ_DISCLAIMER[vocation];
  const privacyBoundaryText =
    vocation === 'couple'
      ? 'Sacred Conjugal Boundary: Private reflections and love letters are never stored by the portal.'
      : 'Sacred Pastoral Boundary: Private reflections and love letters are never stored by the portal.';

  const activePromptText =
    dqMode === 'feast_365'
      ? feastQuestionText
      : dqMode === 'journey_90'
        ? journeyQuestionText
        : localizedRandomQuestion;

  return (
    <>
      {/* ================================================================= */}
      {/* PHONE & TABLET VIEWS (< lg): Minimalist Bordered Widget — Shows   */}
      {/* Question Right Away (Auto-Detected Vocation); Tap Opens Full Modal */}
      {/* ================================================================= */}
      {compactOnPhone && (
        <div
          role="button"
          tabIndex={0}
          onClick={() => setDqModalOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setDqModalOpen(true);
            }
          }}
          aria-label="Open full 10/10 Dialogue Question Generator"
          className={`app-adaptive-widget-trigger group relative flex lg:hidden w-full min-w-0 cursor-pointer flex-col gap-2 rounded-2xl border-2 border-[#F0B323]/75 bg-white p-3 sm:p-4 text-left shadow-xs transition-all duration-150 hover:border-[#F0B323] hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B] ${
            fillPhoneBentoCell ? 'h-full min-h-0 justify-between overflow-hidden' : ''
          }`}
        >
          {/* Top-right expand cue icon (⤢) */}
          <span
            aria-hidden="true"
            className="absolute right-2.5 top-2.5 sm:right-3 sm:top-3 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F0B323]/20 text-[#8C6400] transition-colors group-hover:bg-[#F0B323] group-hover:text-slate-900"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </span>

          {/* Title + Active Mode Pill + Subtle Vocation Metadata */}
          <div className="shrink-0 space-y-0.5 pr-8">
            <div className="flex flex-wrap items-center gap-1.5">
              <MessageCircleHeart className="h-4 w-4 shrink-0 text-[#CB333B]" />
              <span className="font-heading text-sm sm:text-base font-medium lowercase leading-tight text-[#1A1C1E] truncate">
                {dialectCopy.dqHeading}
              </span>
              <span className="inline-flex shrink-0 items-center rounded-full border border-[#F0B323]/55 bg-[#FFFDF4] px-2 py-0.5 text-[0.6875rem] sm:text-xs font-semibold leading-none text-[#8C6400]">
                {dqMode === 'feast_365'
                  ? '365-Day Feast'
                  : dqMode === 'journey_90'
                    ? `90-Day · Day ${safeJourneyDay}`
                    : 'Random'}
              </span>
            </div>
            <p className="truncate text-xs font-montserrat-light text-[#53565A]/80">
              Sacred Space • {vocation === 'couple' ? 'For Couples' : 'For Priests & Religious'}
            </p>
          </div>

          {/* Immediate Dialogue Question Display (clamped to 4 lines on Phone Portrait, vertically balanced on Tablet Portrait) */}
          <div
            className={`rounded-xl border border-[#F0B323]/45 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/65 px-3 py-2.5 sm:p-5 ${
              fillPhoneBentoCell
                ? 'flex min-h-0 flex-1 flex-col justify-between gap-2 sm:gap-4 overflow-hidden'
                : 'space-y-1.5'
            }`}
          >
            <div className={fillPhoneBentoCell ? 'flex min-h-0 flex-1 items-center' : ''}>
              <blockquote className="font-heading text-sm sm:text-lg md:text-xl font-medium leading-snug sm:leading-relaxed text-[#1A1C1E] break-words line-clamp-4 sm:line-clamp-none">
                &ldquo;{activePromptText}&rdquo;
              </blockquote>
            </div>
            <p className="shrink-0 truncate text-xs sm:text-sm font-semibold text-[#CB333B]">
              Tap for 3 modes, dialect &amp; 10/10 timer →
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* DESKTOP VIEW (>= lg) / STANDALONE /dialogue: Full Inline Card     */}
      {/* ================================================================= */}
      <Card
        accentStrip={borderlessDesktop ? undefined : vocation === 'couple' ? 'red' : 'teal'}
        role="button"
        tabIndex={0}
        onClick={() => setDqModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setDqModalOpen(true);
          }
        }}
        className={`${
          compactOnPhone ? 'app-adaptive-inline-card app-adaptive-inline-flex hidden lg:flex' : 'flex'
        } h-full min-w-0 flex-col overflow-hidden ${
          bentoTabletPortraitMode ? 'rounded-[20px] shadow-xs' : ''
        } ${
          borderlessDesktop
            ? 'border-0 bg-transparent shadow-none hover:shadow-none'
            : CLICKABLE_CARD_CLASS
        }`}
      >
        <CardHeader className={compactInlineControls || bentoTabletPortraitMode ? 'py-2.5 px-3.5' : 'py-3 sm:py-3.5'}>
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="min-w-0 space-y-0.5">
              <CardTitle
                className={`flex items-center gap-2 text-base font-heading font-medium lowercase text-[#53565A] ${
                  bentoTabletPortraitMode ? 'break-words' : 'truncate'
                }`}
              >
                <MessageCircleHeart className="h-4 w-4 shrink-0 text-[#CB333B]" />
                <span className={bentoTabletPortraitMode ? 'break-words' : 'truncate'}>
                  {dialectCopy.dqHeading}
                </span>
              </CardTitle>
              {!compactInlineControls && (
                <p className="text-xs font-montserrat-light text-[#53565A]/80">
                  {bentoTabletPortraitMode
                    ? `${resolvedFeast.shortDate} · ${vocation === 'couple' ? 'For Couples' : 'For Priests & Religious'}`
                    : `Sacred Space · ${vocation === 'couple' ? 'For Couples' : 'For Priests & Religious'}`}
                </p>
              )}
            </div>

            {/* Dialect Switcher (English · Taglish · Cebuano · Hiligaynon · Bikol) */}
            <div
              data-dq-compact-chrome={compactInlineControls ? 'true' : undefined}
              className="flex shrink-0 items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              {!compactInlineControls && (
                <Globe2 className="h-3.5 w-3.5 shrink-0 text-[#53565A]/65" aria-hidden="true" />
              )}
              <select
                aria-label="Select Dialogue Question Dialect"
                value={activeDialect}
                onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                className={
                  compactInlineControls
                    ? 'h-8 max-w-[100px] cursor-pointer truncate rounded-lg border border-gray-200 bg-[#FAFAF8] px-2 text-xs font-semibold text-[#53565A] focus:border-[#CB333B] focus:outline-none'
                    : 'min-h-[44px] sm:min-h-[36px] cursor-pointer rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 text-xs font-semibold text-[#53565A] focus:border-[#CB333B] focus:outline-none'
                }
              >
                {SUPPORTED_DIALECTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent
          className={`flex flex-1 min-w-0 min-h-0 flex-col ${
            compactInlineControls || bentoTabletPortraitMode ? 'gap-2 p-3' : 'gap-2.5 p-3.5 sm:p-4'
          } ${bentoDesktopMode || bentoTabletPortraitMode ? 'overflow-y-auto overscroll-contain' : ''}`}
        >
          {/* 3-Mode Selector (Always 1 Row via flex) */}
          <div
            role="tablist"
            aria-label="Dialogue Companion Mode"
            data-dq-compact-chrome={compactInlineControls ? 'true' : undefined}
            className={`flex w-full items-center gap-1 rounded-xl bg-slate-100 ${
              compactInlineControls ? 'p-0.5' : 'p-1'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              role="tab"
              aria-selected={dqMode === 'feast_365'}
              onClick={() => handleModeChange('feast_365')}
              className={`inline-flex flex-1 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                compactInlineControls ? 'h-8 py-1' : 'min-h-[44px] sm:min-h-[40px] py-1.5'
              } ${
                dqMode === 'feast_365'
                  ? 'bg-[#CB333B] text-white shadow-2xs'
                  : 'text-[#53565A] hover:text-[#CB333B]'
              }`}
            >
              {!compactInlineControls && <CalendarDays className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">
                {compactInlineControls ? '365 Feast' : '365-Day Feast'}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dqMode === 'journey_90'}
              onClick={() => handleModeChange('journey_90')}
              className={`inline-flex flex-1 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                compactInlineControls ? 'h-8 py-1' : 'min-h-[44px] sm:min-h-[40px] py-1.5'
              } ${
                dqMode === 'journey_90'
                  ? 'bg-[#53565A] text-white shadow-2xs'
                  : 'text-[#53565A] hover:text-[#CB333B]'
              }`}
            >
              {!compactInlineControls && <Sparkles className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">
                {compactInlineControls ? '90-Day' : '90-Day Journey'}
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={dqMode === 'random'}
              onClick={() => handleModeChange('random')}
              className={`inline-flex flex-1 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                compactInlineControls ? 'h-8 py-1' : 'min-h-[44px] sm:min-h-[40px] py-1.5'
              } ${
                dqMode === 'random'
                  ? 'bg-[#00A3AD] text-white shadow-2xs'
                  : 'text-[#53565A] hover:text-[#007a82]'
              }`}
            >
              {!compactInlineControls && <Shuffle className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">Random</span>
            </button>
          </div>

          {/* Mode-Specific Controls */}
          {dqMode === 'feast_365' &&
            (compactInlineControls ? (
              <div
                data-dq-compact-chrome="true"
                className="flex h-9 flex-nowrap items-center justify-between gap-1 rounded-xl border border-slate-200 bg-[#FAFAF8] px-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => handleStepFeastDate(-1)}
                  aria-label="Previous day"
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#53565A] hover:bg-white hover:text-[#CB333B]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
                  <input
                    type="date"
                    aria-label="Browse another liturgical date"
                    value={feastDateKey}
                    onChange={(e) => {
                      if (e.target.value) setFeastDateKey(e.target.value);
                    }}
                    className="h-7 min-w-0 max-w-[144px] cursor-pointer rounded-md border-0 bg-transparent px-1 text-center text-xs font-semibold text-[#53565A] tabular-nums focus:outline-none"
                  />
                  {!resolvedFeast.isToday && (
                    <button
                      type="button"
                      onClick={handleResetFeastToToday}
                      className="inline-flex h-6 shrink-0 cursor-pointer items-center rounded-md border border-[#F0B323]/70 bg-[#FFF7E0] px-2 text-xs font-semibold text-[#7A5800]"
                    >
                      Today
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleStepFeastDate(1)}
                  aria-label="Next day"
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#53565A] hover:bg-white hover:text-[#CB333B]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyQuestion}
                  aria-label={copiedQuestion ? 'Copied question' : 'Copy question'}
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] hover:text-[#CB333B]"
                >
                  {copiedQuestion ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <div
                className="flex flex-wrap items-center justify-between gap-1.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleStepFeastDate(-1)}
                    aria-label="Previous day"
                    title="Previous day"
                    className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <input
                    type="date"
                    aria-label="Browse another liturgical date"
                    value={feastDateKey}
                    onChange={(e) => {
                      if (e.target.value) setFeastDateKey(e.target.value);
                    }}
                    className="min-h-[44px] sm:min-h-[36px] cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] tabular-nums focus:border-[#CB333B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleStepFeastDate(1)}
                    aria-label="Next day"
                    title="Next day"
                    className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                  {!resolvedFeast.isToday && (
                    <button
                      type="button"
                      onClick={handleResetFeastToToday}
                      className="min-h-[44px] sm:min-h-[36px] cursor-pointer rounded-lg border border-[#F0B323]/70 bg-[#FFF7E0] px-2.5 text-xs font-semibold text-[#7A5800] hover:bg-[#F0B323]/30"
                    >
                      Today
                    </button>
                  )}
                </div>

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
            ))}

          {dqMode === 'journey_90' &&
            (compactInlineControls ? (
              <div
                data-dq-compact-chrome="true"
                className="flex h-9 flex-nowrap items-center justify-between gap-1 rounded-xl border border-slate-200 bg-[#FAFAF8] px-1 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => handleJourneyDayChange(((safeJourneyDay - 2 + 90) % 90) + 1)}
                  aria-label="Previous 90-day journey day"
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#53565A] hover:bg-white hover:text-[#CB333B]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <select
                  aria-label="Select 90-Day Journey Day"
                  value={safeJourneyDay}
                  onChange={(e) => handleJourneyDayChange(Number(e.target.value))}
                  className="h-7 min-w-0 flex-1 max-w-[160px] cursor-pointer rounded-md border-0 bg-transparent px-1 text-center text-xs font-semibold text-[#53565A] tabular-nums focus:outline-none"
                >
                  {NINETY_DAY_GUARANTEE_QUESTIONS.map((q) => (
                    <option key={q.id} value={q.day}>
                      Day {q.day} of 90
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleJourneyDayChange((safeJourneyDay % 90) + 1)}
                  aria-label="Next 90-day journey day"
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#53565A] hover:bg-white hover:text-[#CB333B]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyQuestion}
                  aria-label={copiedQuestion ? 'Copied question' : 'Copy question'}
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] hover:text-[#CB333B]"
                >
                  {copiedQuestion ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <div
                className="flex flex-wrap items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleJourneyDayChange(((safeJourneyDay - 2 + 90) % 90) + 1)}
                    aria-label="Previous 90-day journey day"
                    className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <select
                    aria-label="Select 90-Day Journey Day"
                    value={safeJourneyDay}
                    onChange={(e) => handleJourneyDayChange(Number(e.target.value))}
                    className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] tabular-nums"
                  >
                    {NINETY_DAY_GUARANTEE_QUESTIONS.map((q) => (
                      <option key={q.id} value={q.day}>
                        Day {q.day} of 90
                      </option>
                    ))}
                  </select>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleJourneyDayChange((safeJourneyDay % 90) + 1)}
                  >
                    Next Day
                  </Button>
                </div>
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
            ))}

          {dqMode === 'random' &&
            (compactInlineControls ? (
              <div
                data-dq-compact-chrome="true"
                className="flex h-9 flex-nowrap items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-[#FAFAF8] px-1.5 text-xs"
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  aria-label={
                    vocation === 'couple'
                      ? 'Filter Couple Dialogue Aspect'
                      : 'Filter Religious Dialogue Area'
                  }
                  value={effectiveSelectedAspect}
                  onChange={(e) => {
                    setSelectedAspect(e.target.value);
                    setQuestionIndex(0);
                  }}
                  className="h-7 min-w-0 flex-1 cursor-pointer truncate rounded-md border-0 bg-transparent px-1 text-xs font-semibold text-[#53565A] focus:outline-none"
                >
                  <option value="all">
                    {vocation === 'couple' ? 'All Aspects' : 'All Areas'}
                  </option>
                  {Object.entries(aspectLabels).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleGenerateNextQuestion}
                  className="inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#CB333B] px-2.5 text-xs font-semibold text-white hover:bg-[#B02A31]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyQuestion}
                  aria-label={copiedQuestion ? 'Copied question' : 'Copy question'}
                  className="inline-flex h-7 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] hover:text-[#CB333B]"
                >
                  {copiedQuestion ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      vocation === 'religious' ? 'text-[#007a82]' : 'text-[#53565A]/75'
                    }`}
                  >
                    {vocation === 'couple'
                      ? 'Couple Dialogue Aspects'
                      : 'Areas to Reflect On (AO2019)'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {vocation === 'religious' && (
                      <Button
                        type="button"
                        variant={
                          effectiveSelectedAspect === 'scripture_dialogue' ? 'teal' : 'outline'
                        }
                        size="sm"
                        onClick={() => {
                          setSelectedAspect(
                            effectiveSelectedAspect === 'scripture_dialogue'
                              ? 'all'
                              : 'scripture_dialogue'
                          );
                          setQuestionIndex(0);
                        }}
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Scripture
                      </Button>
                    )}
                    {!bentoTabletPortraitMode && (
                      <>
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
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAspect('all');
                      setQuestionIndex(0);
                    }}
                    className={`inline-flex min-h-[44px] sm:min-h-[32px] shrink-0 cursor-pointer items-center rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                      effectiveSelectedAspect === 'all'
                        ? 'bg-[#53565A] text-white'
                        : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                    }`}
                  >
                    {vocation === 'couple' ? 'All Aspects' : 'All Areas'}
                  </button>
                  {Object.entries(aspectLabels).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setSelectedAspect(key);
                        setQuestionIndex(0);
                      }}
                      className={`inline-flex min-h-[44px] sm:min-h-[32px] shrink-0 cursor-pointer items-center rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        effectiveSelectedAspect === key
                          ? vocation === 'couple'
                            ? 'bg-[#CB333B] text-white'
                            : 'bg-[#00A3AD] text-white'
                          : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

          {/* Dialogue Prompt Box */}
          <div className="flex-1 min-w-0 rounded-xl border border-[#F0B323]/45 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/60 p-3.5 space-y-2.5 transition-colors hover:border-[#CB333B]/50">
            {dqMode === 'feast_365' ? (
              <>
                {/* Feast Category Pill + Date */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${feastCategoryMeta.badgeClass}`}
                  >
                    <span aria-hidden="true">{feastCategoryMeta.emoji}</span>
                    <span>{feastCategoryMeta.badgeLabel}</span>
                  </span>
                  <span className="text-xs font-medium text-[#53565A]/80 tabular-nums">
                    {resolvedFeast.isToday ? 'Today · ' : ''}
                    {resolvedFeast.shortDate}
                  </span>
                </div>

                {/* Feast Title & Precedence / Liturgical Note */}
                <div className="space-y-1">
                  <p className="font-heading text-sm font-semibold text-[#1A1C1E] leading-snug break-words">
                    {resolvedFeast.entry.title}
                  </p>
                  {resolvedFeast.precedenceNotice && (
                    <p className="inline-flex items-start gap-1 rounded-md border border-amber-300/70 bg-amber-50/90 px-2.5 py-1 text-xs font-medium text-amber-950 leading-snug">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>{resolvedFeast.precedenceNotice}</span>
                    </p>
                  )}
                  {!resolvedFeast.precedenceNotice && resolvedFeast.liturgicalNote && (
                    <p className="text-xs font-montserrat-light text-[#53565A]/80 leading-snug">
                      {resolvedFeast.liturgicalNote}
                    </p>
                  )}
                </div>

                <blockquote className="font-heading text-base font-medium leading-relaxed text-[#1A1C1E] break-words">
                  &ldquo;{feastQuestionText}&rdquo;
                </blockquote>
              </>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {dqMode === 'journey_90' ? (
                    <EntityTagButton
                      variant={vocation === 'couple' ? 'red' : 'teal'}
                      showChevron
                      target={{
                        kind: 'info',
                        category: '90-day dialogue journey',
                        title: `Day ${safeJourneyDay} of 90 · ${journeyMeetingLabel}`,
                        subtitle:
                          vocation === 'couple'
                            ? 'WWME Philippines 90-Day Daily Dialogue'
                            : 'WWME AO2019 90-Day Vocation Journey',
                        summary: journeyQuestionText,
                        notes: NINETY_DAY_PRAYER_INTRO,
                      }}
                    >
                      Day {safeJourneyDay} of 90 · {journeyMeetingLabel}
                    </EntityTagButton>
                  ) : (
                    <EntityTagButton
                      variant={vocation === 'couple' ? 'red' : 'teal'}
                      icon={<Sparkles className="h-3.5 w-3.5" />}
                      showChevron
                      target={{
                        kind: 'info',
                        category:
                          vocation === 'couple'
                            ? 'couple dialogue aspect'
                            : 'priest & religious dialogue area',
                        title: currentAspectLabel,
                        subtitle: dialectCopy.dqHeading,
                        summary: localizedRandomQuestion,
                        notes: pastoralDisclaimer,
                      }}
                    >
                      {currentAspectLabel}
                    </EntityTagButton>
                  )}

                  <span className="text-xs font-medium text-[#53565A]/80">
                    WEDS · Write · Exchange · Dialogue · Share
                  </span>
                </div>

                <blockquote className="font-heading text-base font-medium leading-relaxed text-[#1A1C1E] break-words">
                  {dqMode === 'journey_90' ? (
                    <>
                      <span className="font-bold text-[#CB333B] tabular-nums">
                        Day {safeJourneyDay} of 90:
                      </span>{' '}
                      &ldquo;{journeyQuestionText}&rdquo;
                    </>
                  ) : (
                    <>&ldquo;{localizedRandomQuestion}&rdquo;</>
                  )}
                </blockquote>
              </>
            )}

            {/* Warm Pastoral Prompt Disclaimer (Montserrat Light, Soft Slate #53565A) */}
            <p className="border-t border-[#F0B323]/30 pt-2 text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
              {pastoralDisclaimer}
            </p>

            {/* 10/10 Timer Row */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0B323]/30 pt-2.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inline-flex w-full sm:w-auto flex-wrap items-center justify-between sm:justify-start gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs">
                <div className="inline-flex items-center gap-1.5">
                  <Timer className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                  <span className="font-semibold text-[#53565A]">
                    {timerPhase === 'writing'
                      ? '10m Writing'
                      : vocation === 'couple'
                        ? '10m Sharing'
                        : '10m Dialogue / Prayer'}
                    :
                  </span>
                  <span className="font-mono font-bold text-[#CB333B] tabular-nums">
                    {formatTimer(secondsLeft)}
                  </span>
                </div>
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTimerRunning((r) => !r)}
                    aria-label={timerRunning ? 'Pause Timer' : 'Start 10/10 Timer'}
                    className={`inline-flex cursor-pointer items-center justify-center rounded-full bg-[#CB333B] text-white hover:bg-[#B02A31] ${
                      bentoTabletPortraitMode
                        ? 'min-h-[36px] gap-1.5 px-3 text-xs font-semibold'
                        : 'min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px]'
                    }`}
                    title={timerRunning ? 'Pause Timer' : 'Start 10/10 Timer'}
                  >
                    {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {bentoTabletPortraitMode && (
                      <span>{timerRunning ? 'Pause' : 'Start Timer'}</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerPhase('writing');
                      setSecondsLeft(TEN_MINUTES_SECONDS);
                    }}
                    aria-label="Reset Timer"
                    className="inline-flex min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] cursor-pointer items-center justify-center rounded-full border border-gray-200 text-[#53565A] hover:text-[#CB333B]"
                    title="Reset Timer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {bentoTabletPortraitMode ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (dqMode === 'feast_365') handleStepFeastDate(1);
                      else if (dqMode === 'journey_90')
                        handleJourneyDayChange((safeJourneyDay % 90) + 1);
                      else handleGenerateNextQuestion();
                    }}
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[#CB333B]" />
                    Skip / Next
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const shareText = `${dialectCopy.dqHeading}\n"${
                        dqMode === 'feast_365'
                          ? feastQuestionText
                          : dqMode === 'journey_90'
                            ? journeyQuestionText
                            : localizedRandomQuestion
                      }"`;
                      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                        void navigator
                          .share({ title: 'Daily 10/10 Dialogue', text: shareText })
                          .catch(() => handleCopyQuestion());
                      } else {
                        handleCopyQuestion();
                      }
                    }}
                  >
                    {copiedQuestion ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedQuestion ? 'Copied!' : 'Copy / Share'}
                  </Button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setDqModalOpen(true)}
                  className="inline-flex min-h-[44px] sm:min-h-[32px] cursor-pointer items-center px-2 text-xs font-semibold text-[#CB333B] hover:underline whitespace-nowrap"
                >
                  Focus view →
                </button>
              )}
            </div>

            {/* Sacred Conjugal / Pastoral Boundary Note */}
            <p className="flex items-start gap-1.5 border-t border-[#F0B323]/25 pt-2 text-xs leading-snug text-[#53565A]/80">
              <Lock className="mt-0.5 h-3 w-3 shrink-0 text-[#53565A]/60" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-[#53565A]">
                  {vocation === 'couple'
                    ? 'Sacred Conjugal Boundary:'
                    : 'Sacred Pastoral Boundary:'}
                </strong>{' '}
                Private reflections and love letters are never stored by the portal.
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      <DialogueGeneratorModal
        open={dqModalOpen}
        onClose={() => setDqModalOpen(false)}
        mode={dqMode}
        onChangeMode={handleModeChange}
        journeyDay={safeJourneyDay}
        onChangeJourneyDay={handleJourneyDayChange}
        journeyQuestionText={journeyQuestionText}
        journeyMeetingLabel={journeyMeetingLabel}
        feastDateKey={feastDateKey}
        onChangeFeastDateKey={setFeastDateKey}
        onStepFeastDate={handleStepFeastDate}
        onResetFeastToToday={handleResetFeastToToday}
        resolvedFeast={resolvedFeast}
        feastQuestionText={feastQuestionText}
        vocation={vocation}
        aspectLabels={aspectLabels}
        selectedAspect={effectiveSelectedAspect}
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
        dqPrivacyNote={privacyBoundaryText}
      />
    </>
  );
}
