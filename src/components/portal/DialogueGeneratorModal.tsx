'use client';

import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Church,
  Copy,
  Heart,
  History,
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

export type DialogueSourceTab = 'ninety_day' | 'random';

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
  const currentNinetyDay =
    NINETY_DAY_GUARANTEE_QUESTIONS[ninetyDayIndex] ?? NINETY_DAY_GUARANTEE_QUESTIONS[0];

  const scripture =
    DAILY_REFLECTION_SCRIPTURES[ninetyDayIndex % DAILY_REFLECTION_SCRIPTURES.length];

  const previousDays = [1, 2, 3].map((offset) => {
    const idx = (ninetyDayIndex - offset + 90) % 90;
    return { idx, item: NINETY_DAY_GUARANTEE_QUESTIONS[idx] };
  });

  const handleRandomNinetyDay = () => {
    const next = Math.floor(Math.random() * NINETY_DAY_GUARANTEE_QUESTIONS.length);
    onChangeNinetyDayIndex(next === ninetyDayIndex ? (next + 1) % 90 : next);
  };

  // Priests & Religious NEVER see couple-only 90-Day Guarantee marital prompts
  const isShowingNinetyDay = vocation === 'couple' && sourceTab === 'ninety_day';
  const pastoralDisclaimer = PASTORAL_DQ_DISCLAIMER[vocation];

  return (
    <UniversalCardModal
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      modalType="dialogue"
      entityId={isShowingNinetyDay ? `day-${currentNinetyDay.day}` : `random-${vocation}`}
      entityCategory={
        vocation === 'couple'
          ? '10/10 Daily Dialogue Focus · For Couples'
          : '10/10 Daily Dialogue Focus · For Priests & Religious'
      }
      title={dqHeading}
      subtitle={
        vocation === 'couple'
          ? '10 minutes of love-letter writing, 10 minutes of tender dialogue sharing'
          : '10 minutes of love-letter writing, 10 minutes of honest dialogue or Scripture prayer'
      }
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Universal Vocation Mode Switcher (Always accessible at top of Focus view) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-gray-200 bg-[#FAFAF8] p-1">
            <button
              type="button"
              onClick={() => onSwitchVocation('couple')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                vocation === 'couple'
                  ? 'bg-[#CB333B] text-white shadow-2xs'
                  : 'text-[#53565A] hover:text-[#CB333B]'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              🕊️ For Couples
            </button>
            <button
              type="button"
              onClick={() => onSwitchVocation('religious')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                vocation === 'religious'
                  ? 'bg-[#00A3AD] text-white shadow-2xs'
                  : 'text-[#53565A] hover:text-[#007a82]'
              }`}
            >
              <Church className="h-3.5 w-3.5" />
              {isWidowed ? '✝️ Personal & Scripture Prayer' : '✝️ For Priests & Religious'}
            </button>
          </div>

          <span className="text-xs font-montserrat-light text-[#53565A]/75">
            WEDS · Write · Exchange · Dialogue · Share
          </span>
        </div>

        {/* Couples-Only Source Tab Switcher: 90-Day Guarantee vs Random Question */}
        {vocation === 'couple' && (
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
            <button
              type="button"
              onClick={() => onChangeSourceTab('ninety_day')}
              className={`cursor-pointer rounded-xl py-2.5 px-3 text-sm font-montserrat-medium transition-all ${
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
              className={`cursor-pointer rounded-xl py-2.5 px-3 text-sm font-montserrat-medium transition-all ${
                sourceTab === 'random'
                  ? 'bg-[#00A3AD] text-white shadow-xs'
                  : 'text-[#53565A] hover:text-[#007a82]'
              }`}
            >
              Random Question
            </button>
          </div>
        )}

        {isShowingNinetyDay ? (
          <>
            {/* 90-Day Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onChangeNinetyDayIndex((ninetyDayIndex - 1 + 90) % 90)}
                  aria-label="Previous day"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Prev
                </Button>
                <select
                  aria-label="Select 90-Day Guarantee Day"
                  value={ninetyDayIndex}
                  onChange={(e) => onChangeNinetyDayIndex(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs sm:text-sm font-semibold text-[#53565A] tabular-nums"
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
                  size="sm"
                  onClick={() => onChangeNinetyDayIndex((ninetyDayIndex + 1) % 90)}
                  aria-label="Next day"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex items-center gap-2">
                <Button type="button" variant="primary" size="sm" onClick={handleRandomNinetyDay}>
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  Random Day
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

            {/* Large Senior-Friendly 90-Day Question Box */}
            <div className="rounded-2xl border-2 border-[#F0B323]/60 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/80 p-5 sm:p-6 space-y-4">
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
                <span className="text-xs font-medium text-[#53565A]/75">
                  WWME Philippines 90-Day Guarantee
                </span>
              </div>

              <blockquote className="font-heading text-lg sm:text-2xl font-montserrat-medium leading-relaxed text-[#53565A]">
                <span className="font-bold text-[#CB333B] tabular-nums">
                  Day {currentNinetyDay.day} of 90:
                </span>{' '}
                &ldquo;{currentNinetyDay.question}&rdquo;
              </blockquote>

              {/* Warm Pastoral Prompt Disclaimer */}
              <p className="border-t border-[#F0B323]/30 pt-3 text-xs sm:text-sm italic font-montserrat-light leading-relaxed text-[#53565A]/85">
                {pastoralDisclaimer}
              </p>

              <p className="text-xs font-montserrat-light text-[#53565A]/75 leading-relaxed">
                {NINETY_DAY_PRAYER_INTRO}
              </p>
            </div>

            {/* Previous Days' Questions */}
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-4 space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                <History className="h-3.5 w-3.5 text-[#00A3AD]" />
                Previous Days&apos; Dialogue Questions
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {previousDays.map(({ idx, item }) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeNinetyDayIndex(idx)}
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
        ) : (
          <>
            {/* Topic / Areas to Reflect On Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#53565A]">
                {vocation === 'couple'
                  ? 'Couple Dialogue Aspects'
                  : 'Areas to Reflect On (WWME AO2019)'}
              </span>

              <div className="flex items-center gap-1.5">
                {vocation === 'religious' && (
                  <Button
                    type="button"
                    variant={selectedAspect === 'scripture_dialogue' ? 'teal' : 'outline'}
                    size="sm"
                    onClick={() =>
                      onSelectAspect(
                        selectedAspect === 'scripture_dialogue' ? 'all' : 'scripture_dialogue'
                      )
                    }
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Scripture Option
                  </Button>
                )}
                <Button type="button" variant="primary" size="sm" onClick={onNextRandomQuestion}>
                  <Shuffle className="h-3.5 w-3.5 text-[#F0B323]" />
                  New Question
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

              {/* Warm Pastoral Prompt Disclaimer (Montserrat Light, Soft Slate #53565A) */}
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
