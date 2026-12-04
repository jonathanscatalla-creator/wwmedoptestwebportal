'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  CheckCircle2,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { ScheduleItem, ScheduleStatus, WeekendBatch } from '@/types/communio';

interface LiveWeekendScheduleConsoleProps {
  weekend: WeekendBatch;
  canEdit: boolean;
}

const FALLBACK_SCHEDULE_TEMPLATE: Array<
  Omit<ScheduleItem, 'id' | 'weekendId' | 'status'>
> = [
  {
    sortOrder: 1,
    dayNumber: 1,
    scheduledTime: '18:30',
    activityTitle: 'Candidate Registration, Hospitality & Room Check-In',
    presenterRole: 'coordinators',
    dialogueMinutes: 0,
  },
  {
    sortOrder: 2,
    dayNumber: 1,
    scheduledTime: '19:45',
    activityTitle: 'Opening Orientation & Talk 1: Encounter with Self',
    talkCode: 'Talk 1',
    presenterRole: 'set_1',
    dialogueMinutes: 20,
  },
  {
    sortOrder: 3,
    dayNumber: 1,
    scheduledTime: '21:00',
    activityTitle: 'Talk 2: Marriage in Today’s World + Reflection',
    talkCode: 'Talk 2',
    presenterRole: 'set_2',
    dialogueMinutes: 20,
  },
  {
    sortOrder: 4,
    dayNumber: 2,
    scheduledTime: '08:15',
    activityTitle: 'Talk 3: God’s Desire for Us & Morning Prayer',
    talkCode: 'Talk 3',
    presenterRole: 'priest',
    dialogueMinutes: 20,
  },
  {
    sortOrder: 5,
    dayNumber: 2,
    scheduledTime: '10:30',
    activityTitle: 'Talk 5 & 6: The Joy of Feelings & Dialogue (10/10 Practice)',
    talkCode: 'Talk 5–6',
    presenterRole: 'set_2',
    dialogueMinutes: 20,
  },
  {
    sortOrder: 6,
    dayNumber: 2,
    scheduledTime: '15:30',
    activityTitle: 'Extended Dialogue Writing & Sharing Period',
    talkCode: 'Extended',
    presenterRole: 'all',
    dialogueMinutes: 90,
  },
  {
    sortOrder: 7,
    dayNumber: 2,
    scheduledTime: '19:30',
    activityTitle: 'Sacrament of Reconciliation & Renewal of Marriage / Priesthood Vows',
    talkCode: 'Liturgy',
    presenterRole: 'priest',
    dialogueMinutes: 0,
  },
  {
    sortOrder: 8,
    dayNumber: 3,
    scheduledTime: '08:30',
    activityTitle: 'Talk 11: God’s Plan for Our Marriage & Priesthood',
    talkCode: 'Talk 11',
    presenterRole: 'set_2',
    dialogueMinutes: 20,
  },
  {
    sortOrder: 9,
    dayNumber: 3,
    scheduledTime: '11:00',
    activityTitle: 'Talk 12: Continuing the Journey & Love Offering',
    talkCode: 'Talk 12',
    presenterRole: 'set_3',
    dialogueMinutes: 20,
  },
  {
    sortOrder: 10,
    dayNumber: 3,
    scheduledTime: '14:00',
    activityTitle: 'Closing Mass & Talk 13: Belonging to the WWME Community',
    talkCode: 'Talk 13',
    presenterRole: 'priest',
    dialogueMinutes: 0,
  },
  {
    sortOrder: 11,
    dayNumber: 3,
    scheduledTime: '15:30',
    activityTitle: 'Grand Community Salubong & Family Welcome',
    talkCode: 'Salubong',
    presenterRole: 'all',
    dialogueMinutes: 0,
  },
];

const STATUS_CYCLE: ScheduleStatus[] = [
  'upcoming',
  'in_progress',
  'dialogue_active',
  'done',
];

const STATUS_LABELS: Record<ScheduleStatus, { label: string; cls: string }> = {
  upcoming: { label: 'Upcoming', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  in_progress: {
    label: 'Talk In Progress',
    cls: 'bg-[#00A3AD]/15 text-[#007a82] border-[#00A3AD]/35',
  },
  dialogue_active: {
    label: 'Dialogue Active',
    cls: 'bg-[#F0B323]/25 text-[#7A5800] border-[#F0B323]/60',
  },
  done: { label: 'Completed', cls: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
};

function playGentleBellChime() {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const tones = [784, 1568];
    tones.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(idx === 0 ? 0.22 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.85);
    });
  } catch {
    // Ignore browser autoplay blocks silently
  }
}

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function LiveWeekendScheduleConsole({
  weekend,
  canEdit,
}: LiveWeekendScheduleConsoleProps) {
  const scheduleItems = useCommunioStore((s) => s.scheduleItems);
  const updateScheduleStatus = useCommunioStore((s) => s.updateScheduleStatus);
  const updateWeekendModeConfig = useCommunioStore((s) => s.updateWeekendModeConfig);

  const [activeDay, setActiveDay] = useState<1 | 2 | 3>(2);
  const [fallbackStatuses, setFallbackStatuses] = useState<Record<string, ScheduleStatus>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(600);
  const [timerLabel, setTimerLabel] = useState<string>('10-Min Writing Period');
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [bellNotice, setBellNotice] = useState<string | null>(null);
  const chimeFiredRef = useRef<boolean>(false);

  const extendedMinutes: 75 | 90 = weekend.extendedDialogueMinutes === 75 ? 75 : 90;

  const storeItemsForWeekend = useMemo(
    () =>
      scheduleItems
        .filter((i) => i.weekendId === weekend.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [scheduleItems, weekend.id]
  );

  const usingFallback = storeItemsForWeekend.length === 0;

  const displayItems = useMemo<ScheduleItem[]>(() => {
    if (!usingFallback) return storeItemsForWeekend;
    return FALLBACK_SCHEDULE_TEMPLATE.map((t) => {
      const id = `fallback-${weekend.id}-${t.sortOrder}`;
      return {
        ...t,
        id,
        weekendId: weekend.id,
        dialogueMinutes: t.talkCode === 'Extended' ? extendedMinutes : t.dialogueMinutes,
        status: fallbackStatuses[id] ?? 'upcoming',
      };
    });
  }, [usingFallback, storeItemsForWeekend, weekend.id, extendedMinutes, fallbackStatuses]);

  const dayItems = useMemo(
    () => displayItems.filter((item) => item.dayNumber === activeDay),
    [displayItems, activeDay]
  );

  useEffect(() => {
    if (!isRunning) return;
    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (!chimeFiredRef.current) {
            chimeFiredRef.current = true;
            playGentleBellChime();
          }
          setIsRunning(false);
          setBellNotice('Bell chime sounded — Dialogue recall period complete.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [isRunning]);

  const startPreset = (minutes: number, label: string) => {
    chimeFiredRef.current = false;
    setTimerLabel(label);
    setRemainingSeconds(minutes * 60);
    setIsRunning(true);
    setBellNotice(null);
  };

  const handleManualChime = () => {
    playGentleBellChime();
    setBellNotice('Recall bell chime sounded.');
    setTimeout(() => setBellNotice(null), 2500);
  };

  const handleCycleStatus = (item: ScheduleItem) => {
    if (!canEdit) return;
    const idx = STATUS_CYCLE.indexOf(item.status);
    const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    if (usingFallback) {
      setFallbackStatuses((prev) => ({ ...prev, [item.id]: nextStatus }));
    } else {
      updateScheduleStatus(item.id, nextStatus);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Bell Recall Console + 90/90 vs 75/75 Extended Dialogue Toggle */}
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 via-[#3b3e42] to-[#53565A] p-5 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#F0B323]">
              <BellRing className="h-3 w-3" />
              Live Dialogue &amp; Recall Bell
            </span>
            <h3 className="text-lg font-extrabold">{timerLabel}</h3>
            <p className="text-xs text-white/75">
              Sound a gentle bell chime for 10/10 writing/sharing recall or Extended Dialogue
              sessions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-xl bg-black/30 border border-white/15 px-5 py-2.5 text-center min-w-[130px]">
              <span className="font-mono text-3xl font-extrabold tracking-tight text-[#F0B323]">
                {formatTimer(remainingSeconds)}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (remainingSeconds === 0) setRemainingSeconds(600);
                  chimeFiredRef.current = false;
                  setIsRunning((r) => !r);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 py-2.5 text-xs font-extrabold text-white hover:bg-[#b02b32] transition"
              >
                {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {isRunning ? 'Pause' : 'Start'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRunning(false);
                  setRemainingSeconds(600);
                  setTimerLabel('10-Min Writing Period');
                }}
                aria-label="Reset timer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25 transition"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleManualChime}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F0B323] px-3.5 py-2.5 text-xs font-extrabold text-slate-900 hover:bg-amber-400 transition"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Ring Bell
              </button>
            </div>
          </div>
        </div>

        {/* Presets & Extended Dialogue 90/90 vs 75/75 Curfew Mode */}
        <div className="mt-4 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => startPreset(10, '10-Min Writing Period (10/10)')}
              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20 transition"
            >
              10 min Write
            </button>
            <button
              type="button"
              onClick={() => startPreset(10, '10-Min Sharing Period (10/10)')}
              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20 transition"
            >
              10 min Share
            </button>
            <button
              type="button"
              onClick={() =>
                startPreset(
                  extendedMinutes,
                  `${extendedMinutes}/${extendedMinutes} Min Extended Dialogue`
                )
              }
              className="rounded-lg bg-[#00A3AD] px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#008b94] transition"
            >
              {extendedMinutes} min Extended Dialogue
            </button>
            <button
              type="button"
              onClick={() => startPreset(5, '5-Min Room Recall Warning')}
              className="rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold hover:bg-white/20 transition"
            >
              5 min Recall
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <span className="text-white/75 font-semibold">Extended Dialogue Mode:</span>
            <button
              type="button"
              disabled={!canEdit}
              onClick={() =>
                updateWeekendModeConfig(weekend.id, { extendedDialogueMinutes: 90 })
              }
              className={`rounded-lg px-2.5 py-1 font-extrabold transition ${
                extendedMinutes === 90
                  ? 'bg-[#F0B323] text-slate-900'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              90/90 Standard
            </button>
            <button
              type="button"
              disabled={!canEdit}
              onClick={() =>
                updateWeekendModeConfig(weekend.id, { extendedDialogueMinutes: 75 })
              }
              className={`rounded-lg px-2.5 py-1 font-extrabold transition ${
                extendedMinutes === 75
                  ? 'bg-[#F0B323] text-slate-900'
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              75/75 Curfew
            </button>
          </div>
        </div>

        {bellNotice && (
          <p className="mt-2 text-xs font-bold text-[#F0B323] flex items-center gap-1.5">
            <BellRing className="h-3.5 w-3.5" />
            {bellNotice}
          </p>
        )}
      </div>

      {/* Live Weekend Schedule Flow */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#CB333B]" />
              Live Weekend Flow &amp; Talk Schedule
            </h3>
            <p className="text-[11px] text-slate-500">
              Tap any session status badge to cycle Upcoming → In Progress → Dialogue Active →
              Completed.
            </p>
          </div>
          <div className="flex items-center gap-1">
            {([1, 2, 3] as const).map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => setActiveDay(day)}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                  activeDay === day
                    ? 'bg-[#CB333B] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Day {day} ({day === 1 ? 'Fri' : day === 2 ? 'Sat' : 'Sun'})
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {dayItems.map((item) => {
            const meta = STATUS_LABELS[item.status];
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-slate-50/70"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[11px] font-extrabold text-slate-700 shrink-0">
                    {item.scheduledTime}
                  </span>
                  <div className="min-w-0">
                    <p className="font-extrabold text-slate-900">{item.activityTitle}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.talkCode ? `${item.talkCode} · ` : ''}
                      Lead: {item.presenterRole.replace('_', ' ').toUpperCase()}
                      {item.dialogueMinutes > 0
                        ? ` · ${item.dialogueMinutes} min dialogue`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {item.dialogueMinutes > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        startPreset(
                          item.talkCode === 'Extended' ? extendedMinutes : item.dialogueMinutes,
                          `${item.talkCode || 'Session'} Dialogue`
                        )
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
                    >
                      Start Timer
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canEdit}
                    onClick={() => handleCycleStatus(item)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-extrabold transition ${meta.cls} ${
                      canEdit ? 'cursor-pointer hover:opacity-85' : 'cursor-default'
                    }`}
                  >
                    {item.status === 'done' && <CheckCircle2 className="h-3 w-3" />}
                    {meta.label}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
