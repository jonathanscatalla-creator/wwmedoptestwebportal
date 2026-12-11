'use client';

import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CalendarDays, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { CLICKABLE_CARD_CLASS, useUrlModalState } from '@/components/ui/UniversalCardModal';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { MissionCallToActionCard } from '@/components/portal/MissionCallToActionCard';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import {
  MemberEventsCalendarModal,
  type MemberPortalEventItem,
} from '@/components/calendar/MemberEventsCalendarModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  formatWeekendName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';

const EVENT_TYPE_BADGE: Record<
  string,
  { label: string; variant: 'red' | 'yellow' | 'teal' | 'orange' | 'emerald' | 'slate' }
> = {
  original_weekend: { label: 'Weekend', variant: 'yellow' },
  deeper_weekend: { label: 'Deeper Weekend', variant: 'teal' },
  enrichment_session: { label: 'Enrichment', variant: 'emerald' },
  world_marriage_day: { label: 'World Marriage Day', variant: 'red' },
  family_day: { label: 'Family Day', variant: 'orange' },
  team_convention: { label: 'Convention', variant: 'teal' },
  priest_convention: { label: 'Clergy Conv.', variant: 'yellow' },
  board_meeting: { label: 'Board Meeting', variant: 'slate' },
  team_meeting: { label: 'Team Meeting', variant: 'slate' },
  other: { label: 'DOP Event', variant: 'slate' },
};

/**
 * Shared top experience used by Encountered Members (/member-portal)
 * and Presenting Teams & Priests (/team-portal):
 *  1. <RoleDashboardHero /> — Original Weekend Banner + Mission CTA (left) + 10/10 DQ Generator (right)
 *  2. Upcoming WWME DOP Events & Interactive Month Calendar directly below
 */
export function CommunityHomeCore({ mode = 'member' }: { mode?: 'member' | 'team' }) {
  const weekends = useCommunioStore((s) => s.weekends);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const ensureSundayTwinEventsForWeekend = useCommunioStore(
    (s) => s.ensureSundayTwinEventsForWeekend
  );

  const canEditWeekend =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_weekend';

  const [nowMs] = useState(() => Date.now());
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarFocusEventId, setCalendarFocusEventId] = useState<string | null>(null);
  const [detailWeekendId, setDetailWeekendId] = useUrlModalState('weekend');

  const openCalendarPopup = (eventId?: string) => {
    setCalendarFocusEventId(eventId ?? null);
    setCalendarOpen(true);
  };

  useEffect(() => {
    const upcoming = weekends.filter((w) => w.status !== 'completed');
    upcoming.forEach((w) => ensureSundayTwinEventsForWeekend(w.id));
  }, [weekends, ensureSundayTwinEventsForWeekend]);

  const { firebaseUser } = useFirebaseAuth();
  const myProfile = useMemo(() => {
    if (claimedProfileId) {
      const found = communityProfiles.find((p) => p.id === claimedProfileId);
      if (found) return found;
    }
    if (firebaseUser?.email) {
      const lower = firebaseUser.email.toLowerCase();
      const byEmail = communityProfiles.find(
        (p) =>
          p.husbandEmail?.toLowerCase() === lower ||
          p.wifeEmail?.toLowerCase() === lower ||
          p.clergyEmail?.toLowerCase() === lower ||
          p.survivingSpouseEmail?.toLowerCase() === lower
      );
      if (byEmail) return byEmail;
    }
    return communityProfiles[0] ?? null;
  }, [claimedProfileId, communityProfiles, firebaseUser]);
  const nextUpcoming = getNextUpcomingWeekend(weekends);
  const daysToNext = nextUpcoming ? getDaysUntilWeekend(nextUpcoming.startDate) : null;

  const upcomingDopEvents = useMemo<MemberPortalEventItem[]>(() => {
    const upcomingWeekends = weekends.filter((w) => w.status !== 'completed');
    const upcomingWeekendIds = new Set(upcomingWeekends.map((w) => w.id));
    const completedWeekendIds = new Set(
      weekends.filter((w) => w.status === 'completed').map((w) => w.id)
    );

    const weekendEntries: MemberPortalEventItem[] = upcomingWeekends.map((w) => ({
      id: `wknd-${w.id}`,
      kind: 'weekend',
      title: `${formatWeekendName(w.startDate)} Weekend`,
      dateStr: w.startDate,
      endDateStr: w.endDate,
      startDatetime: `${w.startDate}T08:00:00+08:00`,
      endDatetime: `${w.endDate}T17:30:00+08:00`,
      venueName: w.venueName,
      subtitle: '',
      eventType: 'original_weekend',
      linkedWeekendId: w.id,
      weekend: w,
    }));

    const EXCLUDED_EVENT_TYPES = new Set([
      'board_meeting',
      'team_meeting',
      'team_convention',
    ]);

    const otherEvents: MemberPortalEventItem[] = communityEvents
      .filter((ev) => {
        if (ev.linkedWeekendId && completedWeekendIds.has(ev.linkedWeekendId)) return false;
        if (
          ev.eventType === 'original_weekend' &&
          !ev.isPreSalubongEnrichment &&
          !ev.isSundaySalubong &&
          ev.linkedWeekendId &&
          upcomingWeekendIds.has(ev.linkedWeekendId)
        ) {
          return false;
        }
        if (EXCLUDED_EVENT_TYPES.has(ev.eventType)) return false;
        if (ev.targetAudience === 'board_only' || ev.targetAudience === 'teams_only') return false;
        if (ev.eventType === 'priest_convention' && myProfile?.entityType !== 'clergy_religious') {
          return false;
        }
        return true;
      })
      .map((ev) => ({
        id: ev.id,
        kind: 'event',
        title: ev.title,
        dateStr: ev.startDatetime.slice(0, 10),
        endDateStr: ev.endDatetime ? ev.endDatetime.slice(0, 10) : undefined,
        startDatetime: ev.startDatetime,
        endDatetime: ev.endDatetime || ev.startDatetime,
        timeLabel: ev.isPreSalubongEnrichment
          ? '1:30 PM – 3:15 PM'
          : ev.isSundaySalubong
            ? '3:30 PM – 5:30 PM'
            : undefined,
        venueName: ev.venueName,
        subtitle: ev.topicOrModuleTitle || ev.description || '',
        speakerOrFacilitator: ev.speakerOrFacilitator,
        eventType: ev.eventType,
        linkedWeekendId: ev.linkedWeekendId,
        isPreSalubongEnrichment: ev.isPreSalubongEnrichment,
        isSundaySalubong: ev.isSundaySalubong,
        weekend: undefined,
      }));

    return [...weekendEntries, ...otherEvents].sort((a, b) => {
      const dateCmp = a.dateStr.localeCompare(b.dateStr);
      if (dateCmp !== 0) return dateCmp;
      return a.startDatetime.localeCompare(b.startDatetime);
    });
  }, [weekends, communityEvents, myProfile]);

  return (
    <div className="space-y-6">
      {/* Shared Universal Hero: Original Weekend Banner + Role Mission (7 cols) + 10/10 DQ Generator (5 cols) */}
      <RoleDashboardHero
        profile={myProfile}
        onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
        ariaLabel={
          mode === 'team' ? 'Presenting Team Dashboard Hero' : 'Encountered Member Dashboard Hero'
        }
        leftSlot={
          <MissionCallToActionCard
            mode={mode}
            myProfile={myProfile}
            onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
            onOpenCalendar={() => openCalendarPopup()}
          />
        }
      />

      {/* Upcoming WWME DOP Events & Interactive Calendar */}
      <AdaptiveWidgetCard
        title="upcoming wwme dop events"
        category="Diocesan Calendar"
        subtitle={
          nextUpcoming
            ? `Next: ${formatWeekendName(nextUpcoming.startDate)}`
            : 'Community gatherings, enrichments, and Salubong'
        }
        icon={<CalendarDays className="h-5 w-5" />}
        iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
        accent="gold"
        metrics={[
          ...(nextUpcoming && daysToNext !== null
            ? [{ value: `${daysToNext}d`, label: 'Next Weekend', tone: 'red' as const }]
            : []),
          { value: upcomingDopEvents.length, label: 'Events', tone: 'teal' },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName="border-0 bg-transparent shadow-none"
      >
      <Card
        accentStrip="yellow"
        role="button"
        tabIndex={0}
        onClick={() => openCalendarPopup()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openCalendarPopup();
          }
        }}
        className={`flex flex-col ${CLICKABLE_CARD_CLASS}`}
      >
        <CardHeader className="py-3 sm:py-3.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base font-heading font-medium lowercase text-[#53565A]">
              <CalendarDays className="h-4 w-4 text-[#CB333B] shrink-0" />
              upcoming wwme dop events
            </CardTitle>
            <div className="flex flex-wrap items-center gap-1.5">
              {nextUpcoming && daysToNext !== null && (
                <EntityTagButton
                  variant="yellow"
                  icon={<CalendarClock className="h-3.5 w-3.5 text-[#CB333B]" />}
                  showChevron
                  target={{ kind: 'weekend', weekendId: nextUpcoming.id }}
                >
                  {daysToNext}d to {formatWeekendName(nextUpcoming.startDate)}
                </EntityTagButton>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-2.5 p-3.5 sm:p-4 md:grid-cols-2">
          {upcomingDopEvents.length === 0 ? (
            <div className="md:col-span-2 rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-5 text-center text-xs text-[#53565A]/75">
              No upcoming WWME DOP events scheduled yet.
            </div>
          ) : (
            upcomingDopEvents.slice(0, 6).map((ev) => {
              const badgeMeta = ev.isPreSalubongEnrichment
                ? { label: '1:30 PM 📖 Pre-Salubong Enrichment', variant: 'teal' as const }
                : ev.isSundaySalubong
                  ? { label: '3:30 PM 💒 Grand Salubong', variant: 'red' as const }
                  : EVENT_TYPE_BADGE[ev.eventType] ?? EVENT_TYPE_BADGE.other;
              const cardClass = ev.isPreSalubongEnrichment
                ? 'border-[#00A3AD]/35 bg-[#00A3AD]/[0.06] hover:border-[#00A3AD]/60'
                : ev.isSundaySalubong
                  ? 'border-[#CB333B]/35 bg-amber-50/45 hover:border-[#CB333B]/60'
                  : ev.kind === 'weekend'
                    ? 'border-[#CB333B]/30 bg-red-50/35'
                    : 'border-gray-100 bg-[#FAFAF8] hover:border-gray-200';

              return (
                <div
                  key={ev.id}
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    openCalendarPopup(ev.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      openCalendarPopup(ev.id);
                    }
                  }}
                  className={`cursor-pointer rounded-xl border p-3 transition-colors ${cardClass}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-left font-heading text-xs font-semibold text-[#53565A] hover:text-[#CB333B] sm:text-sm">
                      {ev.title}
                    </span>
                    <div
                      className="flex flex-wrap items-center gap-1.5 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <EntityTagButton
                        variant={badgeMeta.variant}
                        target={
                          ev.linkedWeekendId
                            ? { kind: 'weekend', weekendId: ev.linkedWeekendId }
                            : {
                                kind: 'info',
                                category: 'community event',
                                title: ev.title,
                                subtitle: `${ev.venueName} • ${ev.dateStr}`,
                                summary: ev.subtitle || 'WWME Diocese of Parañaque community event.',
                                facts: [
                                  { label: 'Venue', value: ev.venueName },
                                  { label: 'Date', value: ev.dateStr },
                                  ...(ev.timeLabel ? [{ label: 'Time', value: ev.timeLabel }] : []),
                                ],
                              }
                        }
                      >
                        {badgeMeta.label}
                      </EntityTagButton>
                      {new Date(ev.endDatetime || ev.startDatetime).getTime() >= nowMs ? (
                        <>
                          {(ev.isPreSalubongEnrichment || ev.isSundaySalubong) && (
                            <button
                              type="button"
                              onClick={() => openCalendarPopup(ev.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-[#CB333B] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#a82830] transition-colors"
                            >
                              RSVP
                            </button>
                          )}
                          <AddToCalendarButton
                            variant="compact"
                            event={{
                              id: ev.id,
                              title: ev.title,
                              startDatetime: ev.startDatetime,
                              endDatetime: ev.endDatetime,
                              venueName: ev.venueName,
                              description: ev.subtitle,
                            }}
                          />
                          {ev.weekend && (
                            <InviteCoupleReligiousButton weekend={ev.weekend} variant="compact" />
                          )}
                        </>
                      ) : (
                        <EntityTagButton
                          variant="slate"
                          target={
                            ev.linkedWeekendId
                              ? { kind: 'weekend', weekendId: ev.linkedWeekendId }
                              : {
                                  kind: 'info',
                                  category: 'past community event',
                                  title: ev.title,
                                  subtitle: `${ev.venueName} • ${ev.dateStr}`,
                                  summary: ev.subtitle || 'Archived WWME DOP gathering.',
                                }
                          }
                        >
                          Past Event
                        </EntityTagButton>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#53565A]/80 tabular-nums">
                    <MapPin className="h-3 w-3 shrink-0 text-[#CB333B]" />
                    <span className="truncate">
                      {ev.venueName} · {ev.dateStr}
                      {ev.endDateStr && ev.endDateStr !== ev.dateStr ? ` to ${ev.endDateStr}` : ''}
                      {ev.timeLabel ? ` · ${ev.timeLabel}` : ''}
                    </span>
                  </p>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
      </AdaptiveWidgetCard>

      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={canEditWeekend}
        onClose={() => setDetailWeekendId(null)}
      />

      <MemberEventsCalendarModal
        open={calendarOpen}
        onClose={() => setCalendarOpen(false)}
        events={upcomingDopEvents}
        initialEventId={calendarFocusEventId}
      />
    </div>
  );
}
