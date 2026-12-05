'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import {
  PRAYER_VIGIL_CLOSING_PRAYER,
  PRAYER_VIGIL_DIALOGUE_QUESTION,
  PRAYER_VIGIL_SCRIPTURE,
  ROSARY_MYSTERY_SETS,
  type RosaryMysterySet,
} from '@/data/prayerVigilGuide';
import type { HydratedVigilHour } from '@/lib/sustain-weekend-sync';
import { formatWeekendName } from '@/lib/utils';
import type { WeekendBatch } from '@/types/communio';

interface PrayerVigilModalProps {
  open: boolean;
  weekend: WeekendBatch;
  vigilHours: HydratedVigilHour[];
  isClergyOrReligious: boolean;
  displayName: string;
  onClose: () => void;
  onToggleHour: (hour: HydratedVigilHour) => Promise<boolean> | boolean;
}

const DAY_GROUPS: Array<'Friday Night' | 'Saturday' | 'Sunday'> = [
  'Friday Night',
  'Saturday',
  'Sunday',
];

export function PrayerVigilModal({
  open,
  weekend,
  vigilHours,
  isClergyOrReligious,
  displayName,
  onClose,
  onToggleHour,
}: PrayerVigilModalProps) {
  const [viewMode, setViewMode] = useState<'grid' | 'guide'>('grid');
  const [selectedDay, setSelectedDay] = useState<'All' | 'Friday Night' | 'Saturday' | 'Sunday'>('All');
  const [mysteryKey, setMysteryKey] = useState<RosaryMysterySet['key']>('joyful');
  const [justReservedLabel, setJustReservedLabel] = useState<string | null>(null);
  const [busySlotHour, setBusySlotHour] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const openHoursCount = useMemo(
    () => vigilHours.filter((h) => !h.isCovered).length,
    [vigilHours]
  );

  const myHours = useMemo(
    () => vigilHours.filter((h) => h.isMine),
    [vigilHours]
  );

  const activeMysterySet = useMemo(
    () => ROSARY_MYSTERY_SETS.find((m) => m.key === mysteryKey) ?? ROSARY_MYSTERY_SETS[0],
    [mysteryKey]
  );

  if (!open) return null;

  const weekendName = formatWeekendName(weekend.startDate);

  const handleHourClick = async (hour: HydratedVigilHour) => {
    setBusySlotHour(hour.spec.slotHour);
    try {
      const reserved = await onToggleHour(hour);
      if (reserved) {
        setJustReservedLabel(`${hour.spec.dayLabel} · ${hour.spec.timeSlot}`);
      } else {
        setJustReservedLabel(null);
      }
    } finally {
      setBusySlotHour(null);
    }
  };

  const visibleDays = selectedDay === 'All' ? DAY_GROUPS : [selectedDay];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 sm:p-5 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="prayer-vigil-modal-title"
      onClick={onClose}
    >
      <div
        className="relative flex w-full max-w-4xl max-h-[92vh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header with Top-Right Close Button */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 bg-white px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#CB333B]">
              {weekendName} Weekend · Batch #{weekend.batchNumber} · {weekend.venueName}
            </p>
            <h2
              id="prayer-vigil-modal-title"
              className="mt-0.5 font-heading text-lg font-medium lowercase text-[#53565A] sm:text-xl"
            >
              24-hour prayer vigil &amp; vigil guide
            </h2>
            <p className="mt-0.5 text-xs text-[#53565A]/75">
              Keeping the candle of prayer burning from Friday evening through Sunday Salubong.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Prayer Vigil modal"
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B] hover:text-[#CB333B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher Bar: Hourly Grid vs. Built-In Prayer Vigil Guide */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 bg-[#FAFAF8] px-5 py-3 sm:px-6">
          <div className="flex items-center gap-1 rounded-lg bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-[#CB333B] shadow-xs'
                  : 'text-[#53565A]/75 hover:text-[#53565A]'
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              24-Hour Vigil Grid ({openHoursCount} open)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('guide')}
              className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                viewMode === 'guide'
                  ? 'bg-white text-[#CB333B] shadow-xs'
                  : 'text-[#53565A]/75 hover:text-[#53565A]'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              View Prayer Vigil Guide
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#53565A]/80 tabular-nums">
            <span>
              <strong className="text-[#53565A]">{vigilHours.length - openHoursCount}</strong> /{' '}
              {vigilHours.length} hours covered
            </span>
            {myHours.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#CB333B]">
                  Your watch: {myHours.length} {myHours.length === 1 ? 'hour' : 'hours'}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-5">
          {/* Post-Sign-Up Warm Confirmation + 1-Click Guide Trigger */}
          {justReservedLabel && viewMode === 'grid' && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-xs text-emerald-950">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">
                    Thank you, {displayName}! Your prayer hour is reserved ({justReservedLabel}).
                  </p>
                  <p className="mt-0.5 text-emerald-900/80">
                    Open the official WWME Prayer Vigil Guide anytime for Scripture reflections,
                    the Rosary mysteries, and the Vigil Dialogue Question.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="gold"
                onClick={() => setViewMode('guide')}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Open Prayer Vigil Guide
              </Button>
            </div>
          )}

          {viewMode === 'grid' ? (
            <div className="space-y-5">
              {/* Day Filter & Legend */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', ...DAY_GROUPS] as const).map((day) => (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setSelectedDay(day)}
                      className={`min-h-[34px] cursor-pointer rounded-lg border px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                        selectedDay === day
                          ? 'border-[#CB333B] bg-[#FFF8F8] text-[#CB333B]'
                          : 'border-gray-200 bg-white text-[#53565A]/80 hover:border-gray-300'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#53565A]/80">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs border border-[#D49A14] bg-[#F0B323]" />
                    Open hour (tap to reserve)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs border border-emerald-400 bg-emerald-100" />
                    Covered (tap to join in prayer)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs border border-[#CB333B] bg-[#CB333B]/15" />
                    Your hour (tap to release)
                  </span>
                </div>
              </div>

              {/* Day-Grouped Visual Hourly Picker */}
              {visibleDays.map((dayLabel) => {
                const hoursForDay = vigilHours.filter((h) => h.spec.dayLabel === dayLabel);
                const openInDay = hoursForDay.filter((h) => !h.isCovered).length;
                return (
                  <div key={dayLabel} className="space-y-2.5">
                    <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                      <h3 className="font-heading text-sm font-semibold text-[#53565A]">
                        {dayLabel}
                      </h3>
                      <p className="text-[11px] text-[#53565A]/70 tabular-nums">
                        {hoursForDay.length - openInDay} / {hoursForDay.length} covered
                        {openInDay > 0 ? ` · ${openInDay} open` : ' · fully covered'}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {hoursForDay.map((hour) => {
                        const isBusy = busySlotHour === hour.spec.slotHour;
                        const cardStyle = hour.isMine
                          ? 'border-[#CB333B] bg-[#FFF7F7] ring-1 ring-[#CB333B]/20'
                          : !hour.isCovered
                            ? 'border-[#F0B323] bg-[#FFFBEB] hover:bg-[#FEF3C7]/75'
                            : 'border-gray-200 bg-white hover:border-emerald-300 hover:bg-emerald-50/30';

                        return (
                          <button
                            key={hour.spec.slotHour}
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleHourClick(hour)}
                            className={`group flex min-h-[96px] cursor-pointer flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${cardStyle}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-heading text-xs font-semibold text-[#53565A] tabular-nums">
                                {hour.spec.timeSlot}
                              </span>
                              <span
                                className={`text-[11px] font-semibold whitespace-nowrap ${
                                  hour.isMine
                                    ? 'text-[#CB333B]'
                                    : !hour.isCovered
                                      ? 'text-[#8A6100]'
                                      : 'text-emerald-700'
                                }`}
                              >
                                {hour.isMine
                                  ? 'Your Hour ✓'
                                  : !hour.isCovered
                                    ? 'Open Hour'
                                    : `${hour.intercessors.length} praying`}
                              </span>
                            </div>

                            <p className="mt-1 text-[11px] leading-snug text-[#53565A]/75">
                              {hour.spec.weekendFlowHint}
                            </p>

                            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-black/5 pt-2 text-[11px]">
                              {hour.isCovered ? (
                                <span className="flex items-center gap-1 truncate font-medium text-[#53565A]">
                                  <Users className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                                  <span className="truncate">
                                    {hour.intercessors.map((i) => i.displayName).join(', ')}
                                  </span>
                                </span>
                              ) : (
                                <span className="font-semibold text-[#8A6100]">
                                  Tap to cover this hour
                                </span>
                              )}

                              <span className="shrink-0 font-semibold text-[#CB333B] opacity-85 group-hover:opacity-100">
                                {hour.isMine ? 'Release' : hour.isCovered ? '+ Join' : 'Reserve'}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* =============================================================== */
            /* BUILT-IN OFFICIAL WWME PRAYER VIGIL GUIDE                       */
            /* =============================================================== */
            <div className="space-y-6 text-sm text-[#53565A]">
              {/* 1. Genesis 2:18 & 2:24 Reflections */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#F0B323]" />
                  <h3 className="font-heading text-base font-medium lowercase text-[#53565A]">
                    scripture reflections · genesis 2:18 &amp; 2:24
                  </h3>
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {PRAYER_VIGIL_SCRIPTURE.map((item) => (
                    <div
                      key={item.reference}
                      className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-2"
                    >
                      <p className="text-xs font-semibold text-[#CB333B]">{item.reference}</p>
                      <p className="text-xs italic leading-relaxed text-[#53565A]">
                        {item.verse}
                      </p>
                      <p className="text-xs leading-relaxed text-[#53565A]/80">
                        {item.reflection}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 2. Prayer Vigil Dialogue Question */}
              <section className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] p-4 sm:p-5 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#8A6100]">
                  <Heart className="h-3.5 w-3.5 text-[#CB333B]" />
                  Prayer Vigil 10/10 Dialogue Question
                </p>
                <p className="font-heading text-base font-medium text-[#53565A]">
                  “
                  {isClergyOrReligious
                    ? PRAYER_VIGIL_DIALOGUE_QUESTION.religious
                    : PRAYER_VIGIL_DIALOGUE_QUESTION.couple}
                  ”
                </p>
                <p className="text-xs text-[#53565A]/75">
                  Take 10 minutes to write your feelings in a love letter or journal, followed by 10
                  minutes of gentle sharing (or quiet prayer with the Lord)—never stored by the
                  portal.
                </p>
              </section>

              {/* 3. The 4 Sets of Rosary Mysteries */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-base font-medium lowercase text-[#53565A]">
                      holy rosary for the weekend · 4 mystery sets
                    </h3>
                    <p className="text-xs text-[#53565A]/75">
                      Choose a set of mysteries and offer each decade for our Weekend couples,
                      priests, and Presenting Team.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {ROSARY_MYSTERY_SETS.map((set) => (
                    <button
                      key={set.key}
                      type="button"
                      onClick={() => setMysteryKey(set.key)}
                      className={`min-h-[36px] cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                        mysteryKey === set.key
                          ? 'border-[#CB333B] bg-[#CB333B] text-white'
                          : 'border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                      }`}
                    >
                      {set.title}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-gray-200 bg-white divide-y divide-gray-100">
                  <div className="flex items-center justify-between bg-[#FAFAF8] px-4 py-2.5 text-xs">
                    <span className="font-semibold text-[#53565A]">{activeMysterySet.title}</span>
                    <span className="text-[#53565A]/70">
                      Traditional days: {activeMysterySet.recommendedDays}
                    </span>
                  </div>
                  {activeMysterySet.decades.map((decade) => (
                    <div key={decade.number} className="px-4 py-3 space-y-1">
                      <p className="text-xs font-semibold text-[#53565A]">
                        {decade.number}. {decade.title}
                      </p>
                      <p className="text-xs leading-relaxed text-[#53565A]/80">
                        {decade.marriageCommunityPrompt}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* 4. Closing Prayer After the Rosary */}
              <section className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 sm:p-5 space-y-3">
                <h3 className="flex items-center gap-1.5 font-heading text-base font-medium lowercase text-[#53565A]">
                  <Sparkles className="h-4 w-4 text-[#F0B323]" />
                  closing prayer after the rosary
                </h3>
                <p className="text-xs leading-relaxed text-[#53565A]/85">
                  {PRAYER_VIGIL_CLOSING_PRAYER.hailHolyQueen}
                </p>
                <div className="space-y-1 border-t border-gray-200/80 pt-3 text-xs">
                  <p>
                    <strong className="text-[#CB333B]">V.</strong>{' '}
                    {PRAYER_VIGIL_CLOSING_PRAYER.versicle}
                  </p>
                  <p>
                    <strong className="text-[#CB333B]">R.</strong>{' '}
                    {PRAYER_VIGIL_CLOSING_PRAYER.response}
                  </p>
                </div>
                <p className="border-t border-gray-200/80 pt-3 text-xs leading-relaxed text-[#53565A]">
                  <strong>Let us pray:</strong> {PRAYER_VIGIL_CLOSING_PRAYER.closingCollect}
                </p>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-[#FAFAF8] px-5 py-3 sm:px-6">
          <p className="text-[11px] text-[#53565A]/75">
            Praying as <strong className="text-[#53565A]">{displayName}</strong> · Synced live with
            Pillar 1 &amp; Pillar 3
          </p>
          <div className="flex items-center gap-2">
            {viewMode === 'guide' && (
              <Button type="button" size="sm" variant="outline" onClick={() => setViewMode('grid')}>
                Back to 24-Hour Grid
              </Button>
            )}
            <Button type="button" size="sm" variant="primary" onClick={onClose}>
              <Check className="h-3.5 w-3.5" />
              Done
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
