'use client';

import {
  Check,
  ChevronLeft,
  ChevronRight,
  Church,
  Copy,
  Heart,
  MessageCircleHeart,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  NINETY_DAY_ABBREVIATIONS,
  NINETY_DAY_GUARANTEE_QUESTIONS,
  NINETY_DAY_PRAYER_INTRO,
} from '@/lib/ninety-day-guarantee';
import type { DialogueVocation } from '@/lib/dialogue-questions';

export type DialogueSourceTab = 'ninety_day' | 'random';

interface DialogueGeneratorModalProps {
  open: boolean;
  onClose: () => void;
  sourceTab: DialogueSourceTab;
  onChangeSourceTab: (tab: DialogueSourceTab) => void;
  ninetyDayIndex: number; // 0..89
  onChangeNinetyDayIndex: (idx: number) => void;
  vocation: DialogueVocation;
  onSwitchVocation: (v: DialogueVocation) => void;
  isWidowed: boolean;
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
  sourceTab,
  onChangeSourceTab,
  ninetyDayIndex,
  onChangeNinetyDayIndex,
  vocation,
  onSwitchVocation,
  isWidowed,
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
  if (!open) return null;

  const currentNinetyDay =
    NINETY_DAY_GUARANTEE_QUESTIONS[ninetyDayIndex] ?? NINETY_DAY_GUARANTEE_QUESTIONS[0];

  const handleRandomNinetyDay = () => {
    const next = Math.floor(Math.random() * NINETY_DAY_GUARANTEE_QUESTIONS.length);
    onChangeNinetyDayIndex(next === ninetyDayIndex ? (next + 1) % 90 : next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="10/10 Daily Dialogue Question Generator"
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/75 backdrop-blur-xs lg:items-center lg:p-6"
      onClick={onClose}
    >
      <div
        className="flex h-[100dvh] w-full flex-col overflow-y-auto overscroll-contain bg-white shadow-2xl lg:h-auto lg:max-h-[92vh] lg:max-w-3xl lg:rounded-3xl lg:border lg:border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-[#CB333B]/8 via-white to-[#F0B323]/15 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageCircleHeart className="h-6 w-6 text-[#CB333B] shrink-0" />
            <h2 className="font-heading text-lg sm:text-xl font-montserrat-medium lowercase text-[#53565A] truncate">
              {dqHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue generator"
            className="cursor-pointer rounded-full p-2.5 text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 p-5 sm:p-6">
          {/* Source Tab Switcher: 90-Day Guarantee vs Random Question */}
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => onChangeSourceTab('ninety_day')}
              className={`cursor-pointer rounded-xl py-3 px-3 text-sm sm:text-base font-montserrat-medium transition-all ${
                sourceTab === 'ninety_day'
                  ? 'bg-[#CB333B] text-white shadow-xs'
                  : 'text-[#53565A] hover:text-[#CB333B]'
              }`}
            >
              90-Day Guarantee
            </button>
            <button
              type="button"
              onClick={() => onChangeSourceTab('random')}
              className={`cursor-pointer rounded-xl py-3 px-3 text-sm sm:text-base font-montserrat-medium transition-all ${
                sourceTab === 'random'
                  ? 'bg-[#00A3AD] text-white shadow-xs'
                  : 'text-[#53565A] hover:text-[#007a82]'
              }`}
            >
              Random Question
            </button>
          </div>

          {sourceTab === 'ninety_day' ? (
            <>
              {/* 90-Day Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() =>
                      onChangeNinetyDayIndex((ninetyDayIndex - 1 + 90) % 90)
                    }
                    aria-label="Previous day"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </Button>
                  <select
                    aria-label="Select 90-Day Guarantee Day"
                    value={ninetyDayIndex}
                    onChange={(e) => onChangeNinetyDayIndex(Number(e.target.value))}
                    className="h-11 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-semibold text-[#53565A]"
                  >
                    {NINETY_DAY_GUARANTEE_QUESTIONS.map((q, idx) => (
                      <option key={q.id} value={idx}>
                        Day {q.day} of 90
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => onChangeNinetyDayIndex((ninetyDayIndex + 1) % 90)}
                    aria-label="Next day"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <Button type="button" variant="primary" size="md" onClick={handleRandomNinetyDay}>
                    <Shuffle className="h-4 w-4 text-[#F0B323]" />
                    Random Day
                  </Button>
                  <Button type="button" variant="outline" size="md" onClick={onCopyQuestion}>
                    {copiedQuestion ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Large Senior-Friendly 90-Day Question Box */}
              <div className="rounded-2xl border-2 border-[#F0B323]/60 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/80 p-5 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EntityTagButton
                    variant="red"
                    size="sm"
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
                  <span className="text-xs sm:text-sm font-medium text-[#53565A]/75">
                    WWME Philippines 90-Day Guarantee
                  </span>
                </div>

                <blockquote className="font-heading text-xl sm:text-2xl font-montserrat-medium leading-relaxed text-[#53565A]">
                  <span className="font-bold text-[#CB333B]">
                    Day {currentNinetyDay.day} of 90:
                  </span>{' '}
                  &ldquo;{currentNinetyDay.question}&rdquo;
                </blockquote>

                <p className="text-sm sm:text-base font-montserrat-light text-[#53565A]/85 leading-relaxed border-t border-[#F0B323]/30 pt-3.5">
                  {NINETY_DAY_PRAYER_INTRO}
                </p>
              </div>

              {/* Abbreviations Legend */}
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 text-xs sm:text-sm text-[#53565A]">
                <p className="font-semibold text-[#53565A] mb-1.5">WWME Abbreviations</p>
                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                  {NINETY_DAY_ABBREVIATIONS.map((ab) => (
                    <span key={ab.code}>
                      <strong className="text-[#CB333B]">{ab.code}</strong> = {ab.meaning}
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Vocation Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-gray-200 bg-[#FAFAF8] p-0.5">
                  <button
                    type="button"
                    onClick={() => onSwitchVocation('couple')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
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
                    onClick={() => onSwitchVocation('religious')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      vocation === 'religious'
                        ? 'bg-[#00A3AD] text-white shadow-xs'
                        : 'text-[#53565A] hover:text-[#00A3AD]'
                    }`}
                  >
                    <Church className="h-3.5 w-3.5" />
                    {isWidowed ? '🕊️ Scripture / Personal Prayer' : 'Priest / Religious'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button type="button" variant="primary" size="sm" onClick={onNextRandomQuestion}>
                    <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                    New Random Question
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={onCopyQuestion}>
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
              </div>

              {/* Aspect Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                <button
                  type="button"
                  onClick={() => onSelectAspect('all')}
                  className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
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
                    onClick={() => onSelectAspect(key)}
                    className={`shrink-0 cursor-pointer rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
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

              {/* Large Focused Random Question Box */}
              <div className="rounded-2xl border-2 border-[#00A3AD]/40 bg-gradient-to-br from-[#F4FCFD] to-[#FFFDF7] p-5 sm:p-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EntityTagButton
                    variant={vocation === 'couple' ? 'red' : 'teal'}
                    size="sm"
                    icon={<Sparkles className="h-3 w-3" />}
                    showChevron
                    target={{
                      kind: 'info',
                      category: vocation === 'couple' ? 'couple dialogue aspect' : 'religious dialogue aspect',
                      title: currentAspectLabel,
                      subtitle: dqHeading,
                      summary: randomQuestionText,
                      notes: NINETY_DAY_PRAYER_INTRO,
                    }}
                  >
                    {currentAspectLabel}
                  </EntityTagButton>
                  <span className="text-xs sm:text-sm text-[#53565A]/75">
                    {randomPoolCount} non-90-day prompts
                  </span>
                </div>

                <blockquote className="font-heading text-xl sm:text-2xl font-montserrat-medium leading-relaxed text-[#53565A]">
                  &ldquo;{randomQuestionText}&rdquo;
                </blockquote>
              </div>
            </>
          )}

          {/* 10/10 Timer Bar */}
          <div className="rounded-2xl border border-slate-200 bg-[#FAFAF8] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <Timer className="h-5 w-5 text-[#CB333B] shrink-0" />
              <div>
                <p className="text-xs font-semibold text-[#53565A]">
                  {timerPhase === 'writing'
                    ? '10-Minute Love Letter Writing'
                    : '10-Minute Couple Dialogue Sharing'}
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
      </div>
    </div>
  );
}
