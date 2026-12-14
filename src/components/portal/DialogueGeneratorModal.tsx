'use client';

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
      entityCategory={
        vocation === 'couple'
          ? 'Sacred Space · For Couples'
          : 'Sacred Space · For Priests & Religious'
      }
      title={dqHeading}
      subtitle={
        vocation === 'couple'
          ? '10 minutes of love-letter writing, 10 minutes of tender dialogue sharing · WEDS'
          : '10 minutes of love-letter writing, 10 minutes of honest dialogue or Scripture prayer · WEDS'
      }
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* 3-Mode Switcher (365-Day Feast | 90-Day Journey | Random Prompt) */}
        <div
          role="tablist"
          aria-label="Dialogue Question Generator Mode"
          className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-100 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'feast_365'}
            onClick={() => onChangeMode('feast_365')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 px-2.5 text-xs sm:text-sm font-montserrat-medium transition-all ${
              mode === 'feast_365'
                ? 'bg-[#CB333B] text-white shadow-xs'
                : 'text-[#53565A] hover:text-[#CB333B]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">365-Day Feast</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'journey_90'}
            onClick={() => onChangeMode('journey_90')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 px-2.5 text-xs sm:text-sm font-montserrat-medium transition-all ${
              mode === 'journey_90'
                ? 'bg-[#53565A] text-white shadow-xs'
                : 'text-[#53565A] hover:text-[#CB333B]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">90-Day Journey</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'random'}
            onClick={() => onChangeMode('random')}
            className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 px-2.5 text-xs sm:text-sm font-montserrat-medium transition-all ${
              mode === 'random'
                ? 'bg-[#00A3AD] text-white shadow-xs'
                : 'text-[#53565A] hover:text-[#007a82]'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Random Prompt</span>
          </button>
        </div>

        {/* ===================== MODE 1: 365-DAY FEAST COMPANION ===================== */}
        {mode === 'feast_365' && (
          <>
            {/* Browse Another Date Controls — Compact Single-Row Aligned Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAFAF8] p-1.5 sm:p-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onStepFeastDate(-1)}
                  aria-label="Previous liturgical day"
                  title="Previous day"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <input
                  type="date"
                  aria-label="Browse another liturgical date"
                  value={feastDateKey}
                  onChange={(e) => {
                    if (e.target.value) onChangeFeastDateKey(e.target.value);
                  }}
                  className="h-9 min-w-0 flex-1 sm:flex-none sm:w-auto cursor-pointer rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-[#53565A] tabular-nums focus:border-[#CB333B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => onStepFeastDate(1)}
                  aria-label="Next liturgical day"
                  title="Next day"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {!resolvedFeast.isToday && (
                  <button
                    type="button"
                    onClick={onResetFeastToToday}
                    className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#F0B323]/70 bg-[#FFF7E0] px-2.5 text-xs font-semibold text-[#7A5800] transition-colors hover:bg-[#F0B323]/30"
                  >
                    Today
                  </button>
                )}
                <button
                  type="button"
                  onClick={onCopyQuestion}
                  aria-label={copiedQuestion ? 'Copied prompt' : 'Copy prompt'}
                  title="Copy prompt"
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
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
              </div>
            </div>

            {/* Large Senior-Friendly Feast Question Box */}
            <div className="rounded-2xl border-2 border-[#F0B323]/65 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/85 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${feastCategoryMeta.badgeClass}`}
                >
                  <span aria-hidden="true">{feastCategoryMeta.emoji}</span>
                  <span>{feastCategoryMeta.badgeLabel}</span>
                </span>
                <span className="text-xs font-medium text-[#53565A]/80 tabular-nums">
                  {resolvedFeast.isToday ? 'Today · ' : ''}
                  {resolvedFeast.formattedDate}
                </span>
              </div>

              <div className="space-y-1">
                <h3 className="font-heading text-base sm:text-lg font-semibold text-[#53565A]">
                  {resolvedFeast.entry.title}
                </h3>
                {resolvedFeast.precedenceNotice && (
                  <p className="inline-flex items-start gap-1.5 rounded-lg border border-amber-300/70 bg-amber-50/90 px-2.5 py-1 text-xs font-medium text-amber-950">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                    <span>{resolvedFeast.precedenceNotice}</span>
                  </p>
                )}
                {resolvedFeast.liturgicalNote &&
                  resolvedFeast.liturgicalNote !== resolvedFeast.precedenceNotice && (
                    <p className="text-xs font-montserrat-light text-[#53565A]/80">
                      {resolvedFeast.liturgicalNote}
                    </p>
                  )}
              </div>

              <blockquote className="font-heading text-lg sm:text-2xl font-montserrat-medium leading-relaxed text-[#53565A]">
                &ldquo;{feastQuestionText}&rdquo;
              </blockquote>

              {/* Warm Pastoral Prompt Disclaimer */}
              <p className="border-t border-[#F0B323]/30 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                {pastoralDisclaimer}
              </p>
            </div>

            {/* WWME Abbreviations Legend */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A]">
              <p className="font-semibold text-[#53565A] mb-1">WWME Companion Abbreviations</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {NINETY_DAY_ABBREVIATIONS.map((ab) => (
                  <span key={ab.code}>
                    <strong className="text-[#CB333B]">{ab.code}</strong> = {ab.meaning}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ===================== MODE 2: 90-DAY JOURNEY ===================== */}
        {mode === 'journey_90' && (
          <>
            {/* 90-Day Controls — Compact Aligned Toolbar */}
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAFAF8] p-1.5 sm:p-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeJourneyDay(((journeyDay - 2 + 90) % 90) + 1)}
                  aria-label="Previous day"
                  title="Previous day"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <select
                  aria-label="Select 90-Day Journey Day"
                  value={journeyDay}
                  onChange={(e) => onChangeJourneyDay(Number(e.target.value))}
                  className="h-9 min-w-0 flex-1 sm:flex-none rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] tabular-nums focus:border-[#CB333B] focus:outline-none"
                >
                  {NINETY_DAY_GUARANTEE_QUESTIONS.map((q) => (
                    <option key={q.id} value={q.day}>
                      Day {q.day} of 90
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onChangeJourneyDay((journeyDay % 90) + 1)}
                  aria-label="Next day"
                  title="Next day"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRandomJourneyDay}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#CB333B] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B02A31]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  <span>Random</span>
                </button>
                <button
                  type="button"
                  onClick={onCopyQuestion}
                  aria-label={copiedQuestion ? 'Copied prompt' : 'Copy prompt'}
                  title="Copy prompt"
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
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
              </div>
            </div>

            {/* Large Senior-Friendly 90-Day Question Box */}
            <div className="rounded-2xl border-2 border-[#F0B323]/60 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/80 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                <span className="text-xs font-medium text-[#53565A]/75">
                  {vocation === 'couple'
                    ? 'WWME 90-Day Dialogue Journey'
                    : 'AO2019 90-Day Vocation Journey'}
                </span>
              </div>

              <blockquote className="font-heading text-lg sm:text-2xl font-montserrat-medium leading-relaxed text-[#53565A]">
                <span className="font-bold text-[#CB333B] tabular-nums">
                  Day {journeyDay} of 90:
                </span>{' '}
                &ldquo;{journeyQuestionText}&rdquo;
              </blockquote>

              {/* Warm Pastoral Prompt Disclaimer */}
              <p className="border-t border-[#F0B323]/30 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                {pastoralDisclaimer}
              </p>

              <p className="text-xs font-montserrat-light text-[#53565A]/75 leading-relaxed">
                {NINETY_DAY_PRAYER_INTRO}
              </p>
            </div>

            {/* Previous Days' Questions (Couple view shows recent 90-Day steps) */}
            {vocation === 'couple' && (
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-2">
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

            {/* Abbreviations Legend */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 text-xs text-[#53565A]">
              <p className="font-semibold text-[#53565A] mb-1">WWME Abbreviations</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {NINETY_DAY_ABBREVIATIONS.map((ab) => (
                  <span key={ab.code}>
                    <strong className="text-[#CB333B]">{ab.code}</strong> = {ab.meaning}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ===================== MODE 3: RANDOM PROMPT ===================== */}
        {mode === 'random' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#53565A]">
                {vocation === 'couple'
                  ? 'Couple Dialogue Aspects'
                  : 'Areas to Reflect On (WWME AO2019)'}
              </span>

              <div className="flex flex-wrap items-center gap-1.5">
                {vocation === 'religious' && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectAspect(
                        selectedAspect === 'scripture_dialogue' ? 'all' : 'scripture_dialogue'
                      )
                    }
                    className={`inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition-colors ${
                      selectedAspect === 'scripture_dialogue'
                        ? 'bg-[#00A3AD] text-white'
                        : 'border border-slate-200 bg-white text-[#53565A] hover:border-[#00A3AD]/60 hover:text-[#007a82]'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>Scripture</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onNextRandomQuestion}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg bg-[#CB333B] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#B02A31]"
                >
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  <span>New</span>
                </button>
                <button
                  type="button"
                  onClick={onCopyQuestion}
                  aria-label={copiedQuestion ? 'Copied prompt' : 'Copy prompt'}
                  title="Copy prompt"
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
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
              </div>
            </div>

            {/* Aspect / Areas to Reflect On Filter Chips */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSelectAspect('all')}
                className={`shrink-0 cursor-pointer rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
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
                  className={`shrink-0 cursor-pointer rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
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

            {/* Large Focused Question Box */}
            <div className="rounded-2xl border-2 border-[#00A3AD]/40 bg-gradient-to-br from-[#F4FCFD] to-[#FFFDF7] p-5 sm:p-6 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                <span className="text-xs text-[#53565A]/75 tabular-nums">
                  {randomPoolCount} {randomPoolCount === 1 ? 'prompt' : 'prompts'} in this area
                </span>
              </div>

              <blockquote className="font-heading text-lg sm:text-2xl font-montserrat-medium leading-relaxed text-[#53565A]">
                &ldquo;{randomQuestionText}&rdquo;
              </blockquote>

              {/* Warm Pastoral Prompt Disclaimer */}
              <p className="border-t border-[#00A3AD]/20 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                {pastoralDisclaimer}
              </p>
            </div>
          </>
        )}

        {/* Daily Reflection Scripture */}
        <div className="rounded-2xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.04] p-4 flex items-start gap-3">
          <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#00A3AD]" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-[#007a82]">
              Reflection Scripture · {scripture.ref}
            </p>
            <p className="italic text-[#53565A]/90 leading-relaxed">
              &ldquo;{scripture.verse}&rdquo;
            </p>
          </div>
        </div>

        {/* 10/10 Timer Bar */}
        <div className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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

        <p className="text-center text-[11px] font-montserrat-light text-[#53565A]/70">
          {dqPrivacyNote}
        </p>
      </div>
    </UniversalCardModal>
  );
}
