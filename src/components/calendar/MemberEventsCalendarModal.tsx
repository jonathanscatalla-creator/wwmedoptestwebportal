'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import type { WeekendBatch } from '@/types/communio';

export interface MemberPortalEventItem {
  id: string;
  kind: 'weekend' | 'event';
  title: string;
  dateStr: string;
  endDateStr?: string;
  startDatetime: string;
  endDatetime: string;
  timeLabel?: string;
  venueName: string;
  subtitle: string;
  speakerOrFacilitator?: string;
  eventType: string;
  linkedWeekendId?: string;
  isPreSalubongEnrichment?: boolean;
  isSundaySalubong?: boolean;
  weekend?: WeekendBatch;
}

interface MemberEventsCalendarModalProps {
  open: boolean;
  onClose: () => void;
  events: MemberPortalEventItem[];
  initialEventId?: string | null;
}

function getChipStyle(ev: MemberPortalEventItem): { bg: string; label: string } {
  if (ev.isPreSalubongEnrichment) {
    return { bg: '#00A3AD', label: `1:30 PM 📖 ${ev.title}` };
  }
  if (ev.isSundaySalubong) {
    return { bg: '#CB333B', label: `3:30 PM 💒 ${ev.title}` };
  }
  if (ev.kind === 'weekend' || ev.eventType === 'original_weekend') {
    return { bg: '#991B1B', label: ev.title };
  }
  if (ev.eventType === 'enrichment_session') {
    return { bg: '#0D9488', label: ev.title };
  }
  if (ev.eventType === 'world_marriage_day') {
    return { bg: '#D97706', label: ev.title };
  }
  if (ev.eventType === 'family_day') {
    return { bg: '#059669', label: ev.title };
  }
  return { bg: '#53565A', label: ev.title };
}

export function MemberEventsCalendarModal({
  open,
  onClose,
  events,
  initialEventId = null,
}: MemberEventsCalendarModalProps) {
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const addSundayCommunityRsvp = useCommunioStore((s) => s.addSundayCommunityRsvp);

  const myProfile =
    communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0];

  const defaultDate = useMemo(() => {
    if (initialEventId) {
      const target = events.find((e) => e.id === initialEventId);
      if (target) return parseISO(target.dateStr);
    }
    if (events.length > 0) {
      return parseISO(events[0].dateStr);
    }
    return new Date();
  }, [events, initialEventId]);

  const [nowMs] = useState(() => Date.now());
  const [currentMonth, setCurrentMonth] = useState<Date>(startOfMonth(defaultDate));
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    initialEventId ?? events[0]?.id ?? null
  );
  const [rsvpEnrichment, setRsvpEnrichment] = useState(true);
  const [rsvpSalubong, setRsvpSalubong] = useState(true);
  const [rsvpCarPlate, setRsvpCarPlate] = useState('');
  const [rsvpJustSaved, setRsvpJustSaved] = useState(false);

  // Sync month & selected event when modal opens or target props change
  const [prevOpen, setPrevOpen] = useState(open);
  const [prevDefaultDate, setPrevDefaultDate] = useState(defaultDate);
  const [prevInitialEventId, setPrevInitialEventId] = useState(initialEventId);
  const [prevEvents, setPrevEvents] = useState(events);
  if (
    open !== prevOpen ||
    defaultDate !== prevDefaultDate ||
    initialEventId !== prevInitialEventId ||
    events !== prevEvents
  ) {
    setPrevOpen(open);
    setPrevDefaultDate(defaultDate);
    setPrevInitialEventId(initialEventId);
    setPrevEvents(events);
    if (open) {
      setCurrentMonth(startOfMonth(defaultDate));
      setSelectedEventId(initialEventId ?? events[0]?.id ?? null);
      setRsvpJustSaved(false);
    }
  }

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Unique months that have events (for quick jump pills)
  const eventMonths = useMemo(() => {
    const seen = new Map<string, Date>();
    for (const ev of events) {
      const d = parseISO(ev.dateStr);
      const key = format(d, 'yyyy-MM');
      if (!seen.has(key)) seen.set(key, startOfMonth(d));
    }
    return Array.from(seen.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, date]) => date);
  }, [events]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const alreadyRsvpedForSelected = useMemo(() => {
    if (!selectedEvent?.linkedWeekendId || !myProfile?.displayName) return false;
    return sundayCommunityRsvps.some(
      (r) =>
        r.weekendId === selectedEvent.linkedWeekendId &&
        r.coupleOrMemberName.toLowerCase() === myProfile.displayName.toLowerCase()
    );
  }, [selectedEvent, myProfile, sundayCommunityRsvps]);

  const handleQuickSundayRsvp = () => {
    if (!selectedEvent?.linkedWeekendId) return;
    addSundayCommunityRsvp({
      weekendId: selectedEvent.linkedWeekendId,
      coupleOrMemberName: myProfile?.displayName || 'Encountered Couple',
      contactPhone: myProfile?.husbandPhone || myProfile?.clergyPhone || undefined,
      loveCircleName: myProfile?.homeParish || 'WWME DOP Community',
      isPrayerCouple: false,
      isSponsorCouple: false,
      attendingEnrichment: rsvpEnrichment,
      attendingSalubong: rsvpSalubong,
      headcount: myProfile?.entityType === 'clergy_religious' ? 1 : 2,
      carPlateNumber: rsvpCarPlate.trim().toUpperCase() || undefined,
    });
    setRsvpJustSaved(true);
    setRsvpCarPlate('');
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-4 lg:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="WWME DOP Events Month Calendar"
    >
      <div
        className="relative flex w-[calc(100vw-1.5rem)] max-w-lg sm:w-full sm:max-w-6xl max-h-[90svh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="relative flex flex-wrap items-start justify-between gap-2.5 sm:gap-3 border-b border-slate-200 bg-gradient-to-r from-[#00A3AD]/10 via-white to-[#CB333B]/10 pl-3.5 pr-16 py-3 sm:pl-6 sm:pr-16 safe-pt">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 sm:right-4 sm:top-3 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-[#CB333B]"
            aria-label="Close calendar"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#CB333B] text-white shadow-xs">
              <CalendarIcon className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-heading text-sm font-semibold text-[#53565A] sm:text-base truncate">
                WWME DOP Community Calendar
              </h2>
              <p className="hidden sm:block text-[11px] text-slate-500">
                Includes 1:30 PM Pre-Salubong Enrichments, 3:30 PM Grand Salubong &amp; Community Gatherings
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5 shadow-2xs">
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Previous Month"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[104px] sm:min-w-[126px] text-center text-xs font-semibold text-[#53565A]">
                {format(currentMonth, 'MMM yyyy')}
              </span>
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100"
                aria-label="Next Month"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Quick Month-Jump Strip & Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2 sm:px-6">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 shrink-0 mr-1">
              Jump to:
            </span>
            {eventMonths.map((mDate) => {
              const active = isSameMonth(mDate, currentMonth);
              return (
                <button
                  key={mDate.toISOString()}
                  type="button"
                  onClick={() => setCurrentMonth(mDate)}
                  className={`shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                    active
                      ? 'bg-[#CB333B] text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-[#CB333B]/40'
                  }`}
                >
                  {format(mDate, 'MMM yyyy')}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-3 text-[10px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#00A3AD]" />
              1:30 PM Pre-Salubong Enrichment
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#CB333B]" />
              3:30 PM Grand Salubong
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#991B1B]" />
              Original Weekend
            </span>
          </div>
        </div>

        {/* Body: Left Interactive Month Grid + Right Event Detail Drawer */}
        <div className="grid flex-1 min-h-0 grid-cols-1 overflow-y-auto lg:grid-cols-12 fold-hinge-safe">
          {/* Month Grid */}
          <div className="p-2.5 sm:p-4 lg:col-span-8 lg:overflow-y-auto lg:border-r lg:border-slate-200">
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-500 pb-1.5 sm:pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>
                  <span className="min-[360px]:hidden">{d[0]}</span>
                  <span className="hidden min-[360px]:inline">{d}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day) => {
                const inMonth = isSameMonth(day, currentMonth);
                const dayEvents = events.filter((ev) => {
                  const start = parseISO(ev.dateStr);
                  const end = ev.endDateStr ? parseISO(ev.endDateStr) : start;
                  const dayKey = format(day, 'yyyy-MM-dd');
                  const startKey = format(start, 'yyyy-MM-dd');
                  const endKey = format(end, 'yyyy-MM-dd');
                  return dayKey >= startKey && dayKey <= endKey;
                });

                const isSelectedDay =
                  selectedEvent && isSameDay(day, parseISO(selectedEvent.dateStr));

                return (
                  <div
                    key={day.toISOString()}
                    onClick={() => {
                      if (dayEvents.length > 0) {
                        setSelectedEventId(dayEvents[0].id);
                        setRsvpJustSaved(false);
                      }
                    }}
                    className={`min-h-[48px] sm:min-h-[92px] rounded-lg sm:rounded-xl border p-1 sm:p-1.5 transition-colors ${
                      dayEvents.length > 0 ? 'cursor-pointer' : ''
                    } ${
                      inMonth ? 'bg-white' : 'bg-slate-50/70 opacity-50'
                    } ${
                      isSelectedDay
                        ? 'border-[#CB333B] ring-1 ring-[#CB333B]/30 bg-red-50/30'
                        : 'border-slate-100'
                    }`}
                  >
                    <p
                      className={`text-[11px] font-semibold text-center sm:text-left ${
                        dayEvents.length > 0 ? 'text-[#CB333B]' : 'text-slate-500'
                      }`}
                    >
                      {format(day, 'd')}
                    </p>

                    {/* Compact colored dots on bar phones & foldable cover screens (<sm) */}
                    {dayEvents.length > 0 && (
                      <div className="mt-1 flex flex-wrap items-center justify-center gap-1 sm:hidden">
                        {dayEvents.slice(0, 4).map((ev) => {
                          const chip = getChipStyle(ev);
                          return (
                            <span
                              key={ev.id}
                              style={{ backgroundColor: chip.bg }}
                              className="h-2 w-2 rounded-full"
                              title={ev.title}
                            />
                          );
                        })}
                      </div>
                    )}

                    {/* Full labeled event chips on unfolded foldables, tablets & desktops (sm+) */}
                    <div className="mt-1 hidden sm:block space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const chip = getChipStyle(ev);
                        const isPicked = ev.id === selectedEventId;
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEventId(ev.id);
                              setRsvpJustSaved(false);
                            }}
                            style={{ backgroundColor: chip.bg }}
                            title={ev.title}
                            className={`block w-full cursor-pointer truncate rounded-md px-1.5 py-0.5 text-left text-[10px] font-medium text-white transition-opacity hover:opacity-90 ${
                              isPicked ? 'ring-2 ring-amber-300 ring-offset-1' : ''
                            }`}
                          >
                            {chip.label}
                          </button>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <p className="text-[10px] font-semibold text-slate-500">
                          +{dayEvents.length - 3} more
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right Selected Event Detail Panel */}
          <div className="bg-[#FAFAF8] p-4 sm:p-5 lg:col-span-4 lg:overflow-y-auto">
            {selectedEvent ? (
              <div className="space-y-4">
                <div>
                  <EntityTagButton
                    variant={
                      selectedEvent.isPreSalubongEnrichment
                        ? 'teal'
                        : selectedEvent.isSundaySalubong || selectedEvent.kind === 'weekend'
                        ? 'red'
                        : 'slate'
                    }
                    showChevron
                    target={
                      selectedEvent.linkedWeekendId
                        ? { kind: 'weekend', weekendId: selectedEvent.linkedWeekendId }
                        : {
                            kind: 'info',
                            category: 'community event',
                            title: selectedEvent.title,
                            subtitle: `${selectedEvent.venueName} • ${selectedEvent.dateStr}`,
                            summary: selectedEvent.subtitle || 'WWME Diocese of Parañaque event.',
                            facts: [
                              { label: 'Venue', value: selectedEvent.venueName },
                              { label: 'Date', value: selectedEvent.dateStr },
                              ...(selectedEvent.timeLabel
                                ? [{ label: 'Time', value: selectedEvent.timeLabel }]
                                : []),
                            ],
                          }
                    }
                  >
                    {selectedEvent.isPreSalubongEnrichment
                      ? '1:30 PM 📖 Pre-Salubong Enrichment'
                      : selectedEvent.isSundaySalubong
                      ? '3:30 PM 💒 Grand Salubong & Mass'
                      : selectedEvent.kind === 'weekend'
                      ? 'Original Marriage Encounter Weekend'
                      : 'WWME DOP Community Event'}
                  </EntityTagButton>
                  <h3 className="mt-2 font-heading text-base font-semibold text-[#53565A]">
                    {selectedEvent.title}
                  </h3>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-700">
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                    <span className="font-medium">
                      {selectedEvent.dateStr}
                      {selectedEvent.endDateStr && selectedEvent.endDateStr !== selectedEvent.dateStr
                        ? ` to ${selectedEvent.endDateStr}`
                        : ''}
                      {selectedEvent.timeLabel ? ` • ${selectedEvent.timeLabel}` : ''}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                    <span>{selectedEvent.venueName}</span>
                  </p>
                  {selectedEvent.speakerOrFacilitator && (
                    <p className="flex items-start gap-2">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{selectedEvent.speakerOrFacilitator}</span>
                    </p>
                  )}
                  {selectedEvent.subtitle && (
                    <p className="border-t border-slate-100 pt-2 text-[11px] leading-relaxed text-slate-600">
                      {selectedEvent.subtitle}
                    </p>
                  )}
                </div>

                {/* Quick Actions & RSVP — future events only (past events show info only) */}
                {new Date(selectedEvent.endDatetime || selectedEvent.startDatetime).getTime() >=
                nowMs ? (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <AddToCalendarButton
                        variant="default"
                        event={{
                          id: selectedEvent.id,
                          title: selectedEvent.title,
                          startDatetime: selectedEvent.startDatetime,
                          endDatetime: selectedEvent.endDatetime,
                          venueName: selectedEvent.venueName,
                          description: selectedEvent.subtitle,
                        }}
                      />
                      {selectedEvent.weekend && (
                        <InviteCoupleReligiousButton
                          weekend={selectedEvent.weekend}
                          variant="gold"
                        />
                      )}
                    </div>

                    {/* Quick Sunday Twin-Event RSVP Box for Encountered Members */}
                    {(selectedEvent.isPreSalubongEnrichment || selectedEvent.isSundaySalubong) &&
                      selectedEvent.linkedWeekendId && (
                        <div className="rounded-xl border border-[#00A3AD]/30 bg-white p-3.5 space-y-2.5">
                          <p className="text-xs font-semibold text-[#53565A] flex items-center gap-1.5">
                            <UserCheck className="h-4 w-4 text-[#00A3AD]" />
                            Quick Sunday RSVP ({myProfile?.displayName || 'Our Profile'})
                          </p>

                          {alreadyRsvpedForSelected || rsvpJustSaved ? (
                            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-medium text-emerald-800 flex items-center gap-2">
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                              <span>You&apos;re confirmed for Sunday Enrichment &amp; Salubong!</span>
                            </div>
                          ) : (
                            <>
                              <div className="space-y-1.5 text-xs">
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={rsvpEnrichment}
                                    onChange={(e) => setRsvpEnrichment(e.target.checked)}
                                    className="rounded border-slate-300 text-[#00A3AD]"
                                  />
                                  <span>1:30 PM Pre-Salubong Enrichment</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={rsvpSalubong}
                                    onChange={(e) => setRsvpSalubong(e.target.checked)}
                                    className="rounded border-slate-300 text-[#CB333B]"
                                  />
                                  <span>3:30 PM Grand Salubong &amp; Closing Mass</span>
                                </label>
                              </div>
                              <input
                                type="text"
                                value={rsvpCarPlate}
                                onChange={(e) => setRsvpCarPlate(e.target.value)}
                                placeholder="Optional: Car Plate # for Gate Pass"
                                className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs uppercase"
                              />
                              <button
                                type="button"
                                onClick={handleQuickSundayRsvp}
                                disabled={!rsvpEnrichment && !rsvpSalubong}
                                className="w-full rounded-lg bg-[#CB333B] hover:bg-[#a82830] disabled:opacity-50 px-3 py-2 text-xs font-semibold text-white shadow-xs transition-colors"
                              >
                                Confirm Our Sunday Attendance
                              </button>
                            </>
                          )}
                        </div>
                      )}
                  </>
                ) : (
                  <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-medium text-slate-600">
                    Past event — archived information only.
                  </p>
                )}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-xs text-slate-500 py-10">
                <CalendarIcon className="h-8 w-8 text-slate-300 mb-2" />
                <p>Select any event on the calendar to view details and RSVP.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
