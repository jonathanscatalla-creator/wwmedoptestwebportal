'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Church,
  Copy,
  Globe2,
  Heart,
  Lock,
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
import {
  DialogueGeneratorModal,
  type DialogueSourceTab,
} from '@/components/portal/DialogueGeneratorModal';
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
import type { CommunityProfile, SupportedDialect } from '@/types/communio';

const TEN_MINUTES_SECONDS = 10 * 60;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface DailyDialogueGeneratorCardProps {
  myProfile?: CommunityProfile | null;
}

/**
 * Universal 10/10 Daily Dialogue Question Generator card.
 * Always positioned in the fixed right column of <RoleDashboardHero /> across every
 * role and pillar dashboard so daily 10/10 dialogue remains at the center of WWME life.
 */
export function DailyDialogueGeneratorCard({ myProfile }: DailyDialogueGeneratorCardProps) {
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const setActiveDialect = useCommunioStore((s) => s.setActiveDialect);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const dialectCopy = getDialectCopy(activeDialect);

  // Automatic vocation detection from signed-in profile & active role, with optional manual toggle
  const defaultVocation = useMemo(
    () => detectDefaultDialogueVocation(myProfile, activeRole),
    [myProfile, activeRole]
  );
  const [vocationOverride, setVocationOverride] = useState<DialogueVocation | null>(null);
  const vocation: DialogueVocation = vocationOverride ?? defaultVocation;

  const [dqSourceTab, setDqSourceTab] = useState<DialogueSourceTab>('ninety_day');
  const [ninetyDayIndex, setNinetyDayIndex] = useState<number>(0);
  const [dqModalOpen, setDqModalOpen] = useState<boolean>(false);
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
      if (vocation === 'couple' && ninetyDayNormalizedSet.has(norm(q.question))) return false;
      return true;
    });
  }, [vocation, selectedAspect, ninetyDayNormalizedSet]);

  const activeQuestion =
    filteredQuestions[questionIndex % Math.max(1, filteredQuestions.length)] ??
    DIALOGUE_QUESTIONS.find((q) => q.vocation === vocation) ??
    DIALOGUE_QUESTIONS[0];

  const currentNinetyDay =
    NINETY_DAY_GUARANTEE_QUESTIONS[ninetyDayIndex] ?? NINETY_DAY_GUARANTEE_QUESTIONS[0];

  const localizedRandomQuestion = getLocalizedDialogueQuestion(activeQuestion, activeDialect);

  // Priests & Religious NEVER see couple-only 90-Day Guarantee marital prompts
  const isShowingNinetyDay = vocation === 'couple' && dqSourceTab === 'ninety_day';

  const handleVocationSwitch = (next: DialogueVocation) => {
    setVocationOverride(next);
    setSelectedAspect('all');
    setQuestionIndex(0);
    if (next === 'religious') {
      setDqSourceTab('random');
    }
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
      const textToCopy = isShowingNinetyDay
        ? `Day ${currentNinetyDay.day} of 90 — "${currentNinetyDay.question}"`
        : `10/10 Daily Dialogue Question (${vocation === 'couple' ? 'For Couples' : 'For Priests & Religious'}):\n"${localizedRandomQuestion}"`;
      await navigator.clipboard.writeText(textToCopy);
      setCopiedQuestion(true);
      window.setTimeout(() => setCopiedQuestion(false), 2000);
    } catch {
      setCopiedQuestion(false);
    }
  };

  const aspectLabels =
    vocation === 'couple' ? COUPLE_ASPECT_LABELS : RELIGIOUS_ASPECT_LABELS;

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

  return (
    <>
      <Card
        accentStrip={vocation === 'couple' ? 'red' : 'teal'}
        role="button"
        tabIndex={0}
        onClick={() => setDqModalOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setDqModalOpen(true);
          }
        }}
        className={`flex h-full flex-col ${CLICKABLE_CARD_CLASS}`}
      >
        <CardHeader className="py-3 sm:py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-heading font-medium lowercase text-[#53565A]">
              <MessageCircleHeart className="h-4 w-4 shrink-0 text-[#CB333B]" />
              {dialectCopy.dqHeading}
            </CardTitle>

            {/* Dialect Switcher (English · Taglish · Cebuano · Hiligaynon · Bikol) */}
            <div
              className="flex items-center gap-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <Globe2 className="h-3.5 w-3.5 shrink-0 text-[#53565A]/65" aria-hidden="true" />
              <select
                aria-label="Select Dialogue Question Dialect"
                value={activeDialect}
                onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                className="h-7 cursor-pointer rounded-lg border border-gray-200 bg-[#FAFAF8] px-2 text-[11px] font-semibold text-[#53565A] focus:border-[#CB333B] focus:outline-none"
              >
                {SUPPORTED_DIALECTS.map((d) => (
                  <option key={d.code} value={d.code}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Subtle Vocation Mode Indicator & Switcher (Auto-detected from profile, toggleable) */}
          <div
            className="mt-2 flex flex-wrap items-center justify-between gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              role="group"
              aria-label="Select Dialogue Vocation Mode"
              className="inline-flex shrink-0 rounded-lg border border-gray-200 bg-[#FAFAF8] p-0.5"
            >
              <button
                type="button"
                onClick={() => handleVocationSwitch('couple')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  vocation === 'couple'
                    ? 'bg-[#CB333B] text-white shadow-2xs'
                    : 'text-[#53565A] hover:text-[#CB333B]'
                }`}
              >
                <Heart className="h-3 w-3 shrink-0" />
                For Couples
              </button>
              <button
                type="button"
                onClick={() => handleVocationSwitch('religious')}
                className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  vocation === 'religious'
                    ? 'bg-[#00A3AD] text-white shadow-2xs'
                    : 'text-[#53565A] hover:text-[#007a82]'
                }`}
              >
                <Church className="h-3 w-3 shrink-0" />
                {myProfile?.maritalStatus === 'widowed'
                  ? 'Personal & Scripture'
                  : 'For Priests & Religious'}
              </button>
            </div>

            <span className="text-[11px] font-montserrat-light text-[#53565A]/75">
              {vocation === 'couple' ? '🕊️ For Couples' : '✝️ For Priests & Religious'}
            </span>
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col gap-2.5 p-3.5 sm:p-4">
          {vocation === 'couple' ? (
            <>
              {/* Couples Source Tabs: 90-Day Guarantee vs By Topic / Random */}
              <div
                className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setDqSourceTab('ninety_day')}
                  className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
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
                  className={`cursor-pointer rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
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
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] tabular-nums"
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
                <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#53565A]/75">
                      Couple Dialogue Aspects
                    </span>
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
                      className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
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
                        className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                          selectedAspect === key
                            ? 'bg-[#CB333B] text-white'
                            : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            /* Priest & Religious Mode: Areas to Reflect On + Scripture Dialogue shortcut */
            <div className="space-y-2" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#007a82]">
                  Areas to Reflect On (AO2019)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant={selectedAspect === 'scripture_dialogue' ? 'teal' : 'outline'}
                    size="sm"
                    onClick={() => {
                      setSelectedAspect(
                        selectedAspect === 'scripture_dialogue' ? 'all' : 'scripture_dialogue'
                      );
                      setQuestionIndex(0);
                    }}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Scripture
                  </Button>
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
                  className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    selectedAspect === 'all'
                      ? 'bg-[#53565A] text-white'
                      : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                  }`}
                >
                  All Areas
                </button>
                {Object.entries(RELIGIOUS_ASPECT_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setSelectedAspect(key);
                      setQuestionIndex(0);
                    }}
                    className={`shrink-0 cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                      selectedAspect === key
                        ? 'bg-[#00A3AD] text-white'
                        : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#00A3AD]/50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Dialogue Prompt Box */}
          <div className="flex-1 rounded-xl border border-[#F0B323]/45 bg-gradient-to-br from-[#FFFDF7] to-[#FFF7E0]/60 p-3.5 space-y-2.5 transition-colors hover:border-[#CB333B]/50">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {isShowingNinetyDay ? (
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

              <span className="text-[11px] font-medium text-[#53565A]/75">
                WEDS · Write · Exchange · Dialogue · Share
              </span>
            </div>

            <blockquote className="font-heading text-sm font-medium leading-relaxed text-[#53565A] sm:text-[15px]">
              {isShowingNinetyDay ? (
                <>
                  <span className="font-bold text-[#CB333B] tabular-nums">
                    Day {currentNinetyDay.day} of 90:
                  </span>{' '}
                  &ldquo;{currentNinetyDay.question}&rdquo;
                </>
              ) : (
                <>&ldquo;{localizedRandomQuestion}&rdquo;</>
              )}
            </blockquote>

            {/* Warm Pastoral Prompt Disclaimer (Montserrat Light, Soft Slate #53565A) */}
            <p className="border-t border-[#F0B323]/30 pt-2 text-[11.5px] italic font-montserrat-light leading-relaxed text-[#53565A]/85">
              {pastoralDisclaimer}
            </p>

            {/* 10/10 Timer Row */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F0B323]/30 pt-2.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inline-flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-xs">
                <Timer className="h-3.5 w-3.5 text-[#CB333B]" />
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
              <button
                type="button"
                onClick={() => setDqModalOpen(true)}
                className="cursor-pointer text-[11px] font-semibold text-[#CB333B] hover:underline whitespace-nowrap"
              >
                Focus view →
              </button>
            </div>

            {/* Sacred Conjugal / Pastoral Boundary Note */}
            <p className="flex items-start gap-1.5 border-t border-[#F0B323]/25 pt-2 text-[11px] leading-snug text-[#53565A]/75">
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
        dqPrivacyNote={privacyBoundaryText}
      />
    </>
  );
}
