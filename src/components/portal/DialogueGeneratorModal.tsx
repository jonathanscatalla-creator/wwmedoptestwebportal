'use client';

import { useState, useSyncExternalStore } from 'react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  History,
  Info,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { UniversalCardModal } from '@/components/ui/UniversalCardModal';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatCoupleName } from '@/lib/formatters';
import { SUPPORTED_DIALECTS } from '@/lib/i18n/dialects';
import type { SupportedDialect } from '@/types/communio';
import {
  NINETY_DAY_ABBREVIATIONS,
  NINETY_DAY_GUARANTEE_QUESTIONS,
  NINETY_DAY_PRAYER_INTRO,
} from '@/lib/ninety-day-guarantee';
import {
  PASTORAL_DQ_DISCLAIMER,
  type DialogueVocation,
} from '@/lib/dialogue-questions';
import { FEAST_CATEGORY_META } from '@/data/feastCompanionQuestions';
import type { ResolvedLiturgicalDay } from '@/lib/liturgicalCalendar';
import type { DqMode } from '@/lib/entry-mode';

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

export type DialogueSourceTab = DqMode;

const DAILY_REFLECTION_SCRIPTURES = [
  {
    ref: '1 Corinthians 13:4–7',
    verse:
      'Love is patient, love is kind… It bears all things, believes all things, hopes all things, endures all things.',
  },
  {
    ref: 'Colossians 3:14',
    verse: 'And over all these put on love, that is, the bond of perfection.',
  },
  {
    ref: 'Ephesians 4:2–3',
    verse:
      'With all humility and gentleness, with patience, bearing with one another through love, striving to preserve the unity of the spirit.',
  },
  {
    ref: 'John 13:34',
    verse:
      'I give you a new commandment: love one another. As I have loved you, so you also should love one another.',
  },
  {
    ref: 'John 15:9, 15',
    verse:
      'As the Father loves me, so I also love you. Remain in my love… I have called you friends, because I have told you everything I have heard from my Father.',
  },
  {
    ref: '1 Peter 4:8',
    verse:
      'Above all, let your love for one another be intense, because love covers a multitude of sins.',
  },
  {
    ref: 'Philippians 1:3–5',
    verse:
      'I give thanks to my God at every remembrance of you, praying always with joy in my every prayer for all of you.',
  },
];

interface DialogueGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  mode: DqMode;
  onChangeMode: (mode: DqMode) => void;
  journeyDay: number; // 1..90
  onChangeJourneyDay: (day: number) => void;
  journeyQuestionText: string;
  journeyMeetingLabel: string;
  feastDateKey: string;
  onChangeFeastDateKey: (dateKey: string) => void;
  onStepFeastDate: (deltaDays: number) => void;
  onResetFeastToToday: () => void;
  resolvedFeast: ResolvedLiturgicalDay;
  feastQuestionText: string;
  vocation: DialogueVocation;
  aspectLabels: Record<string, string>;
  selectedAspect: string;
  onSelectAspect: (aspect: string) => void;
  currentAspectLabel: string;
  randomQuestionText: string;
  randomPoolCount: number;
  onNextRandomQuestion: () => void;
  copiedQuestion: boolean;
  onCopyQuestion: () => void;
  timerPhase: 'writing' | 'sharing';
  timerRunning: boolean;
  secondsLeft: number;
  onToggleTimer: () => void;
  onResetTimer: () => void;
  onSwitchTimerPhase: () => void;
  dqHeading: string;
  dqPrivacyNote: string;
}

function formatTimer(secs: number) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function DialogueGeneratorModal({
  open,
  onClose,
  mode,
  onChangeMode,
  journeyDay,
  onChangeJourneyDay,
  journeyQuestionText,
  journeyMeetingLabel,
  feastDateKey,
  onChangeFeastDateKey,
  onStepFeastDate,
  onResetFeastToToday,
  resolvedFeast,
  feastQuestionText,
  vocation,
  aspectLabels,
  selectedAspect,
  onSelectAspect,
  currentAspectLabel,
  randomQuestionText,
  randomPoolCount,
  onNextRandomQuestion,
  copiedQuestion,
  onCopyQuestion,
  timerPhase,
  timerRunning,
  secondsLeft,
  onToggleTimer,
  onResetTimer,
  onSwitchTimerPhase,
  dqHeading,
  dqPrivacyNote,
}: DialogueGeneratorModalProps) {
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const setActiveDialect = useCommunioStore((s) => s.setActiveDialect);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const myProfile = communityProfiles.find((p) => p.id === claimedProfileId) ?? null;

  const isPortrait = useSyncExternalStore(
    subscribeViewport,
    getIsPortraitSnapshot,
    () => false
  );

  const [showGuidelines, setShowGuidelines] = useState(false);
  const [showTimerPanel, setShowTimerPanel] = useState(false);

  const ninetyDayIndex = Math.max(0, Math.min(89, journeyDay - 1));
  const scripture =
    DAILY_REFLECTION_SCRIPTURES[ninetyDayIndex % DAILY_REFLECTION_SCRIPTURES.length];

  const previousDays = [1, 2, 3].map((offset) => {
    const dayNum = ((journeyDay - 1 - offset + 90) % 90) + 1;
    return {
      day: dayNum,
      item: NINETY_DAY_GUARANTEE_QUESTIONS[dayNum - 1],
    };
  });

  const handleRandomJourneyDay = () => {
    const next = Math.floor(Math.random() * 90) + 1;
    onChangeJourneyDay(next === journeyDay ? (next % 90) + 1 : next);
  };

  const pastoralDisclaimer = PASTORAL_DQ_DISCLAIMER[vocation];
  const feastCategoryMeta = FEAST_CATEGORY_META[resolvedFeast.entry.category];

  const sacredSpaceCategory =
    vocation === 'couple'
      ? myProfile?.displayName
        ? `Sacred Space · ${formatCoupleName(myProfile.displayName)}`
        : 'Sacred Space · For Couples'
      : 'Sacred Space · For Priests & Religious';

  const dialectSelectorPill = (
    <select
      aria-label="Select Dialogue Dialect"
      value={activeDialect}
      onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
      className={
        isPortrait
          ? 'h-8 max-w-[96px] cursor-pointer truncate rounded-full border border-slate-200 bg-white px-2 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none'
          : 'h-8 cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none'
      }
    >
      {SUPPORTED_DIALECTS.map((d) => (
        <option key={d.code} value={d.code}>
          {d.label}
        </option>
      ))}
    </select>
  );

  const renderCardActionChips = () => (
    <div
      data-dq-compact-chrome={isPortrait ? 'true' : undefined}
      className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pt-0.5"
    >
      <button
        type="button"
        onClick={onCopyQuestion}
        aria-label={copiedQuestion ? 'Copied prompt' : 'Copy prompt'}
        className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-medium whitespace-nowrap text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
      >
        {copiedQuestion ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>Copy</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => setShowTimerPanel((prev) => !prev)}
        className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
          timerRunning || showTimerPanel
            ? 'border-[#CB333B]/45 bg-[#FFF5F5] text-[#CB333B]'
            : 'border-slate-200 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:text-[#CB333B]'
        }`}
      >
        <Timer className="h-3.5 w-3.5" />
        <span className="tabular-nums">
          {timerRunning ? formatTimer(secondsLeft) : '10m Timer'}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setShowGuidelines((prev) => !prev)}
        className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
          showGuidelines
            ? 'border-[#00A3AD]/50 bg-[#F0FAFB] text-[#007a82]'
            : 'border-slate-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50 hover:text-[#007a82]'
        }`}
      >
        <Info className="h-3.5 w-3.5" />
        <span>Guidelines</span>
      </button>
    </div>
  );

  return (
    <UniversalCardModal
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      modalType="dialogue"
      entityId={
        mode === 'feast_365'
          ? `feast-${resolvedFeast.dateKey}`
          : mode === 'journey_90'
            ? `day-${journeyDay}`
            : `random-${vocation}`
      }
      entityCategory={sacredSpaceCategory}
      title={dqHeading}
      subtitle={
        vocation === 'couple'
          ? '10 minutes of love-letter writing, 10 minutes of tender dialogue sharing · WEDS'
          : '10 minutes of love-letter writing, 10 minutes of honest dialogue or Scripture prayer · WEDS'
      }
      hideSubtitleOnPhone
      compactPortrait
      headerRight={dialectSelectorPill}
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setShowTimerPanel(true);
              onToggleTimer();
            }}
            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#CB333B] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#B02A31]"
          >
            {timerRunning ? (
              <>
                <Pause className="h-4 w-4 shrink-0" />
                <span className="tabular-nums">
                  Pause Dialogue Session · {formatTimer(secondsLeft)}
                </span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0" />
                <span>Start Dialogue Session</span>
              </>
            )}
          </button>
        </div>
      }
    >
      <div className={isPortrait ? 'space-y-2' : 'space-y-3.5'}>
        {/* Compact Single-Row 3-Mode Switcher (Flex layout immune to tablet portrait grid collapse) */}
        <div
          role="tablist"
          aria-label="Dialogue Question Generator Mode"
          data-dq-compact-chrome={isPortrait ? 'true' : undefined}
          className={`flex w-full items-center gap-1 rounded-xl bg-slate-100 ${
            isPortrait ? 'p-0.5' : 'p-1'
          }`}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'feast_365'}
            onClick={() => onChangeMode('feast_365')}
            className={`inline-flex flex-1 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-all ${
              isPortrait ? 'h-8' : 'h-9'
            } ${
              mode === 'feast_365'
                ? 'bg-[#CB333B] text-white shadow-xs'
                : 'text-[#53565A] hover:text-[#CB333B]'
            }`}
          >
            {!isPortrait && <CalendarDays className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{isPortrait ? '365 Feast' : '365-Day Feast'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'journey_90'}
            onClick={() => onChangeMode('journey_90')}
            className={`inline-flex flex-1 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-all ${
              isPortrait ? 'h-8' : 'h-9'
            } ${
              mode === 'journey_90'
                ? 'bg-[#53565A] text-white shadow-xs'
                : 'text-[#53565A] hover:text-[#CB333B]'
            }`}
          >
            {!isPortrait && <Sparkles className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{isPortrait ? '90-Day' : '90-Day Journey'}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'random'}
            onClick={() => onChangeMode('random')}
            className={`inline-flex flex-1 min-w-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium whitespace-nowrap transition-all ${
              isPortrait ? 'h-8' : 'h-9'
            } ${
              mode === 'random'
                ? 'bg-[#00A3AD] text-white shadow-xs'
                : 'text-[#53565A] hover:text-[#007a82]'
            }`}
          >
            {!isPortrait && <Shuffle className="h-3.5 w-3.5 shrink-0" />}
            <span className="truncate">{isPortrait ? 'Random' : 'Random Prompt'}</span>
          </button>
        </div>

        {/* ===================== MODE 1: 365-DAY FEAST COMPANION ===================== */}
        {mode === 'feast_365' && (
          <>
            {/* Unified Slim Single-Row Date Navigation Bar */}
            <div
              data-dq-compact-chrome={isPortrait ? 'true' : undefined}
              className="flex h-9 flex-nowrap items-center justify-between gap-1 rounded-xl border border-slate-200 bg-[#FAFAF8] px-1 text-xs"
            >
              <button
                type="button"
                onClick={() => onStepFeastDate(-1)}
                aria-label="Previous liturgical day"
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-[#53565A] transition-colors hover:bg-white hover:text-[#CB333B] ${
                  isPortrait ? 'w-8' : 'min-w-[44px] px-2'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
                {!isPortrait && <span>Prev</span>}
              </button>

              <div className="flex min-w-0 flex-1 items-center justify-center gap-1.5">
                <input
                  type="date"
                  aria-label="Browse another liturgical date"
                  value={feastDateKey}
                  onChange={(e) => {
                    if (e.target.value) onChangeFeastDateKey(e.target.value);
                  }}
                  className="h-7 min-w-0 max-w-[144px] cursor-pointer rounded-md border-0 bg-transparent px-1 text-center text-xs font-semibold text-[#53565A] tabular-nums focus:outline-none"
                />
                {!resolvedFeast.isToday && (
                  <button
                    type="button"
                    onClick={onResetFeastToToday}
                    className="inline-flex h-6 shrink-0 cursor-pointer items-center rounded-md border border-[#F0B323]/70 bg-[#FFF7E0] px-2 text-[11px] font-semibold text-[#7A5800] hover:bg-[#F0B323]/30"
                  >
                    Today
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => onStepFeastDate(1)}
                aria-label="Next liturgical day"
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-[#53565A] transition-colors hover:bg-white hover:text-[#CB333B] ${
                  isPortrait ? 'w-8' : 'min-w-[44px] px-2'
                }`}
              >
                {!isPortrait && <span>Next</span>}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Immediate Above-the-Fold Daily Liturgical Companion Card */}
            <div
              className={`rounded-2xl border-2 border-[#F0B323]/65 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/85 ${
                isPortrait ? 'p-3 space-y-2' : 'p-6 space-y-3.5'
              }`}
            >
              <div
                data-dq-compact-chrome={isPortrait ? 'true' : undefined}
                className="flex items-center justify-between gap-2 min-w-0"
              >
                <span
                  className={`inline-flex min-w-0 items-center gap-1 truncate rounded-full border px-2 py-0.5 text-[11px] font-semibold ${feastCategoryMeta.badgeClass}`}
                >
                  <span aria-hidden="true" className="shrink-0">
                    {feastCategoryMeta.emoji}
                  </span>
                  <span className="truncate">{feastCategoryMeta.badgeLabel}</span>
                </span>
                <span className="shrink-0 text-[11px] font-medium text-[#53565A]/80 tabular-nums whitespace-nowrap">
                  {resolvedFeast.isToday ? 'Today · ' : ''}
                  {isPortrait ? resolvedFeast.shortDate : resolvedFeast.formattedDate}
                </span>
              </div>

              <div className="space-y-1">
                <h3
                  className={`font-heading font-semibold text-[#53565A] leading-snug ${
                    isPortrait ? 'text-[13px] line-clamp-2' : 'text-lg'
                  }`}
                >
                  {resolvedFeast.entry.title}
                </h3>
                {!isPortrait && resolvedFeast.precedenceNotice && (
                  <p className="inline-flex items-start gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50/90 px-2 py-1 text-[11px] font-medium text-amber-950">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span>{resolvedFeast.precedenceNotice}</span>
                  </p>
                )}
              </div>

              <blockquote
                className={`font-heading font-montserrat-medium leading-relaxed break-words ${
                  isPortrait ? 'text-[16px] text-[#1A1C1E]' : 'text-2xl text-[#53565A]'
                }`}
              >
                &ldquo;{feastQuestionText}&rdquo;
              </blockquote>

              {renderCardActionChips()}

              {isPortrait && resolvedFeast.precedenceNotice && (
                <p className="inline-flex items-start gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50/90 px-2 py-1 text-[11px] font-medium text-amber-950">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                  <span>{resolvedFeast.precedenceNotice}</span>
                </p>
              )}

              {/* Warm Pastoral Prompt Disclaimer (Desktop/Landscape inline; Portrait inside Guidelines) */}
              {!isPortrait && (
                <p className="border-t border-[#F0B323]/30 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                  {pastoralDisclaimer}
                </p>
              )}
            </div>
          </>
        )}

        {/* ===================== MODE 2: 90-DAY JOURNEY ===================== */}
        {mode === 'journey_90' && (
          <>
            <div
              data-dq-compact-chrome={isPortrait ? 'true' : undefined}
              className="flex h-9 flex-nowrap items-center justify-between gap-1 rounded-xl border border-slate-200 bg-[#FAFAF8] px-1 text-xs"
            >
              <button
                type="button"
                onClick={() => onChangeJourneyDay(((journeyDay - 2 + 90) % 90) + 1)}
                aria-label="Previous day"
                className={`inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-[#53565A] transition-colors hover:bg-white hover:text-[#CB333B] ${
                  isPortrait ? 'w-8' : 'min-w-[44px] px-2'
                }`}
              >
                <ChevronLeft className="h-4 w-4" />
                {!isPortrait && <span>Prev</span>}
              </button>

              <select
                aria-label="Select 90-Day Journey Day"
                value={journeyDay}
                onChange={(e) => onChangeJourneyDay(Number(e.target.value))}
                className="h-7 min-w-0 flex-1 max-w-[160px] cursor-pointer rounded-md border-0 bg-transparent px-1 text-center text-xs font-semibold text-[#53565A] tabular-nums focus:outline-none"
              >
                {NINETY_DAY_GUARANTEE_QUESTIONS.map((q) => (
                  <option key={q.id} value={q.day}>
                    Day {q.day} of 90
                  </option>
                ))}
              </select>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleRandomJourneyDay}
                  aria-label="Random 90-day question"
                  title="Random day"
                  className={`inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-md bg-[#CB333B] text-[11px] font-semibold text-white hover:bg-[#B02A31] ${
                    isPortrait ? 'w-7 px-0' : 'px-2'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  {!isPortrait && <span>Random</span>}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeJourneyDay((journeyDay % 90) + 1)}
                  aria-label="Next day"
                  className={`inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-0.5 rounded-lg text-xs font-medium text-[#53565A] transition-colors hover:bg-white hover:text-[#CB333B] ${
                    isPortrait ? 'w-8' : 'min-w-[44px] px-2'
                  }`}
                >
                  {!isPortrait && <span>Next</span>}
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              className={`rounded-2xl border-2 border-[#F0B323]/60 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/80 ${
                isPortrait ? 'p-3 space-y-2' : 'p-6 space-y-3.5'
              }`}
            >
              <div
                data-dq-compact-chrome={isPortrait ? 'true' : undefined}
                className="flex items-center justify-between gap-2 min-w-0"
              >
                <EntityTagButton
                  variant={vocation === 'couple' ? 'red' : 'teal'}
                  size="sm"
                  showChevron
                  target={{
                    kind: 'info',
                    category: '90-day dialogue journey',
                    title: `Day ${journeyDay} of 90 · ${journeyMeetingLabel}`,
                    subtitle:
                      vocation === 'couple'
                        ? 'WWME Philippines 90-Day Daily Dialogue'
                        : 'WWME AO2019 90-Day Priestly & Religious Journey',
                    summary: journeyQuestionText,
                    notes: NINETY_DAY_PRAYER_INTRO,
                  }}
                >
                  Day {journeyDay} of 90 · {journeyMeetingLabel}
                </EntityTagButton>
                {!isPortrait && (
                  <span className="shrink-0 text-xs font-medium text-[#53565A]/75">
                    {vocation === 'couple'
                      ? 'WWME 90-Day Dialogue Journey'
                      : 'AO2019 90-Day Vocation Journey'}
                  </span>
                )}
              </div>

              <blockquote
                className={`font-heading font-montserrat-medium leading-relaxed break-words ${
                  isPortrait ? 'text-[16px] text-[#1A1C1E]' : 'text-2xl text-[#53565A]'
                }`}
              >
                <span className="font-bold text-[#CB333B] tabular-nums">
                  Day {journeyDay} of 90:
                </span>{' '}
                &ldquo;{journeyQuestionText}&rdquo;
              </blockquote>

              {renderCardActionChips()}

              {!isPortrait && (
                <p className="border-t border-[#F0B323]/30 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                  {pastoralDisclaimer}
                </p>
              )}
            </div>

            {/* Previous Days' Questions (Couple view shows recent 90-Day steps) */}
            {vocation === 'couple' && (
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                  <History className="h-3.5 w-3.5 text-[#00A3AD]" />
                  Previous Days&apos; Dialogue Questions
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {previousDays.map(({ day, item }) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeJourneyDay(day)}
                      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 text-left transition-all hover:border-[#CB333B]/45 hover:shadow-xs"
                    >
                      <p className="text-[11px] font-bold text-[#CB333B] tabular-nums">
                        Day {item.day} of 90
                      </p>
                      <p className="mt-1 text-[11px] text-[#53565A]/85 line-clamp-2">
                        &ldquo;{item.question}&rdquo;
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ===================== MODE 3: RANDOM PROMPT ===================== */}
        {mode === 'random' && (
          <>
            {/* Portrait: Unified Single-Row Aspect Select + New Button (identical height to Modes 1 & 2) */}
            {isPortrait ? (
              <div
                data-dq-compact-chrome="true"
                className="flex h-9 flex-nowrap items-center justify-between gap-1.5 rounded-xl border border-slate-200 bg-[#FAFAF8] px-1.5 text-xs"
              >
                <select
                  aria-label={
                    vocation === 'couple'
                      ? 'Filter Couple Dialogue Aspect'
                      : 'Filter Religious Dialogue Area'
                  }
                  value={selectedAspect}
                  onChange={(e) => onSelectAspect(e.target.value)}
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
                  onClick={onNextRandomQuestion}
                  className="inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#CB333B] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B02A31]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  <span>New</span>
                </button>
              </div>
            ) : (
              /* Desktop / Tablet Landscape: Horizontal Scroll Strip for Aspects + New Prompt Chip */
              <div className="flex items-center gap-2">
                <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectAspect('all')}
                    className={`h-8 shrink-0 cursor-pointer rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      selectedAspect === 'all'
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
                      onClick={() => onSelectAspect(key)}
                      className={`h-8 shrink-0 cursor-pointer rounded-lg px-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                        selectedAspect === key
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
                <button
                  type="button"
                  onClick={onNextRandomQuestion}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#CB333B] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B02A31]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  <span>New</span>
                </button>
              </div>
            )}

            <div
              className={`rounded-2xl border-2 border-[#00A3AD]/40 bg-gradient-to-br from-[#F4FCFD] to-[#FFFDF7] ${
                isPortrait ? 'p-3 space-y-2' : 'p-6 space-y-3.5'
              }`}
            >
              <div
                data-dq-compact-chrome={isPortrait ? 'true' : undefined}
                className="flex items-center justify-between gap-2 min-w-0"
              >
                <EntityTagButton
                  variant={vocation === 'couple' ? 'red' : 'teal'}
                  size="sm"
                  icon={<Sparkles className="h-3 w-3" />}
                  showChevron
                  target={{
                    kind: 'info',
                    category:
                      vocation === 'couple'
                        ? 'couple dialogue aspect'
                        : 'priest & religious dialogue area',
                    title: currentAspectLabel,
                    subtitle: dqHeading,
                    summary: randomQuestionText,
                    notes: pastoralDisclaimer,
                  }}
                >
                  {currentAspectLabel}
                </EntityTagButton>
                <span className="shrink-0 text-[11px] text-[#53565A]/75 tabular-nums whitespace-nowrap">
                  {randomPoolCount} {randomPoolCount === 1 ? 'prompt' : 'prompts'}
                </span>
              </div>

              <blockquote
                className={`font-heading font-montserrat-medium leading-relaxed break-words ${
                  isPortrait ? 'text-[16px] text-[#1A1C1E]' : 'text-2xl text-[#53565A]'
                }`}
              >
                &ldquo;{randomQuestionText}&rdquo;
              </blockquote>

              {renderCardActionChips()}

              {!isPortrait && (
                <p className="border-t border-[#00A3AD]/20 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                  {pastoralDisclaimer}
                </p>
              )}
            </div>
          </>
        )}

        {/* Expandable 10/10 Timer Panel (toggled via chip or visible when started) */}
        {(showTimerPanel || timerRunning) && (
          <div className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <Timer className="h-5 w-5 text-[#CB333B] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#53565A]">
                  {timerPhase === 'writing'
                    ? '10-Minute Love Letter Writing'
                    : vocation === 'couple'
                      ? '10-Minute Couple Dialogue Sharing'
                      : '10-Minute Dialogue or Prayer Sharing'}
                </p>
                <p className="font-mono text-2xl font-bold text-[#CB333B] tabular-nums leading-tight">
                  {formatTimer(secondsLeft)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" variant="primary" size="sm" onClick={onToggleTimer}>
                {timerRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {timerRunning ? 'Pause' : 'Start'}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onResetTimer}>
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={onSwitchTimerPhase}>
                Switch to {timerPhase === 'writing' ? '10m Sharing' : '10m Writing'}
              </Button>
            </div>
          </div>
        )}

        {/* Expandable Guidelines & Abbreviations Panel */}
        {showGuidelines && (
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A]">
            <p className="font-semibold text-[#53565A]">
              WEDS Guidelines ·{' '}
              {vocation === 'couple'
                ? '10m Writing + 10m Tender Sharing'
                : '10m Writing + 10m Honest Dialogue or Scripture Prayer'}
            </p>
            <p className="italic leading-relaxed text-[#53565A]/85">{pastoralDisclaimer}</p>
            <div className="border-t border-slate-200/80 pt-2">
              <p className="font-semibold text-[#53565A] mb-1">WWME Companion Abbreviations</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {NINETY_DAY_ABBREVIATIONS.map((ab) => (
                  <span key={ab.code}>
                    <strong className="text-[#CB333B]">{ab.code}</strong> = {ab.meaning}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Daily Reflection Scripture */}
        <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-3 flex items-start gap-2.5">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#00A3AD]" />
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-[#007a82]">
              Reflection Scripture · {scripture.ref}
            </p>
            <p className="italic text-[#53565A]/90 leading-relaxed">
              &ldquo;{scripture.verse}&rdquo;
            </p>
          </div>
        </div>

        <p className="text-center text-[11px] font-montserrat-light text-[#53565A]/70">
          {dqPrivacyNote}
        </p>
      </div>
    </UniversalCardModal>
  );
}
