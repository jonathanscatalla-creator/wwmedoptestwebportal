'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  ChevronRight,
  History,
  Maximize2,
  Users,
} from 'lucide-react';
import { OriginalWeekendBanner } from '@/components/weekend/OriginalWeekendBanner';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { DailyDialogueGeneratorCard } from '@/components/portal/DailyDialogueGeneratorCard';
import { MemberEncouragementWidget } from '@/components/portal/MemberEncouragementWidget';
import { SustainWeekendCard } from '@/components/SustainWeekendCard';
import { MemberEventsCalendarModal } from '@/components/calendar/MemberEventsCalendarModal';
import { PastWeekendsDirectory } from '@/components/weekend/PastWeekendsDirectory';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import {
  buildMemberCalendarEvents,
  formatReadableDate,
  resolveMemberPortalContext,
  type MemberPortalTier,
} from '@/lib/member-portal-tier';
import type { WeekendBatch } from '@/types/communio';

interface UnifiedMemberPortalViewProps {
  /** Optional tier override (e.g., `/team-portal` forces `presenting_team`). */
  forcedTier?: MemberPortalTier;
}

/**
 * Unified, Relational 3-Tier Member Portal (Presenting Team · Discerned Pre-Team · Encountered Member)
 * seamlessly adapted across all 4 responsive screen modes via `ScreenAdaptationProvider` + CSS:
 *
 * - Phone Portrait: ~1/6 Our Weekend Banner → Role Encouragement Widget → Minimalist 10/10 DQ Widget,
 *   followed by a 1-column stack of Sustain the Next Weekend → Minimalist Calendar → Our Shared History → Community Roster.
 * - Tablet Portrait: Roomier 1-column hero stack above the fold, followed by a 2x2 grid below the fold.
 * - Tablet Landscape: Full-width slim panoramic banner (~100px), 2-col side-by-side Hero bordered Pop-Up Widgets
 *   (Left 45–50% Role Encouragement, Right 50–55% DQ Generator), followed by a 2x2 grid below the fold.
 * - Desktop (1024px+): Expanded sidebar, panoramic banner (~110px), 2-col side-by-side inline borderless Hero
 *   (Role Encouragement + Full 10/10 DQ Generator), followed by a 2-column grid of Sustain (compact bordered),
 *   Minimalist Calendar, Our Shared History, and Community Roster.
 */
export function UnifiedMemberPortalView({ forcedTier }: UnifiedMemberPortalViewProps) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);
  const weekendPreTeamDiscernments = useCommunioStore((s) => s.weekendPreTeamDiscernments);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const communityEvents = useCommunioStore((s) => s.communityEvents);

  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);
  const [calendarModalOpen, setCalendarModalOpen] = useState(false);
  const [calendarInitialEventId, setCalendarInitialEventId] = useState<string | null>(null);

  const myProfile = useMemo(() => {
    if (claimedProfileId) {
      const claimed = communityProfiles.find((p) => p.id === claimedProfileId);
      if (claimed) return claimed;
    }
    return communityProfiles[0] ?? null;
  }, [communityProfiles, claimedProfileId]);

  const mergedWeekends = useMemo<WeekendBatch[]>(() => {
    const map = new Map<string, WeekendBatch>();
    for (const s of SEED_WEEKENDS) map.set(s.id, s);
    for (const w of weekends) map.set(w.id, w);
    return Array.from(map.values());
  }, [weekends]);

  const originalWeekend = useMemo<WeekendBatch | null>(() => {
    if (myProfile) {
      if (myProfile.weekendDate) {
        const byDate = mergedWeekends.find((w) => w.startDate === myProfile.weekendDate);
        if (byDate) return byDate;
      }
      if (typeof myProfile.batchNumber === 'number' && myProfile.batchNumber > 0) {
        const byBatch = mergedWeekends.find((w) => w.batchNumber === myProfile.batchNumber);
        if (byBatch) return byBatch;
      }
    }
    const completed = mergedWeekends
      .filter((w) => w.status === 'completed')
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
    return completed[0] ?? mergedWeekends[0] ?? null;
  }, [myProfile, mergedWeekends]);

  const memberContext = useMemo(
    () =>
      resolveMemberPortalContext({
        activeRole,
        testRolePresetId,
        forcedTier,
        profile: myProfile,
        weekends: mergedWeekends,
        weekendTeams,
        presentingTeamsManifest,
        deeperWeekends,
        deeperWeekendParticipants,
        weekendPreTeamDiscernments,
        rookieWeekendRecords,
        loveCircles,
        originalWeekend,
      }),
    [
      activeRole,
      testRolePresetId,
      forcedTier,
      myProfile,
      mergedWeekends,
      weekendTeams,
      presentingTeamsManifest,
      deeperWeekends,
      deeperWeekendParticipants,
      weekendPreTeamDiscernments,
      rookieWeekendRecords,
      loveCircles,
      originalWeekend,
    ]
  );

  // Calendar events (upcoming WWME DOP events, enrichments, Deeper Weekends)
  const allCalendarEvents = useMemo(
    () => buildMemberCalendarEvents(mergedWeekends, communityEvents, deeperWeekends),
    [mergedWeekends, communityEvents, deeperWeekends]
  );

  const todayKey = new Date().toISOString().slice(0, 10);
  const upcomingCalendarEvents = useMemo(
    () => allCalendarEvents.filter((ev) => (ev.endDateStr || ev.dateStr) >= todayKey),
    [allCalendarEvents, todayKey]
  );
  const previewCalendarEvents = (
    upcomingCalendarEvents.length > 0 ? upcomingCalendarEvents : allCalendarEvents
  ).slice(0, 3);

  const completedWeekendsCount = useMemo(
    () => mergedWeekends.filter((w) => w.status === 'completed').length,
    [mergedWeekends]
  );

  const rosterMetrics = useMemo(() => {
    const totalMembers = communityProfiles.length;
    const parishSet = new Set(
      communityProfiles.map((p) => p.homeParish?.trim().toLowerCase()).filter(Boolean)
    );
    return {
      totalMembers,
      parishCount: parishSet.size,
    };
  }, [communityProfiles]);

  const handleOpenCalendar = (eventId?: string) => {
    setCalendarInitialEventId(eventId ?? upcomingCalendarEvents[0]?.id ?? null);
    setCalendarModalOpen(true);
  };

  return (
    <div className="min-w-0 space-y-2.5 overflow-x-clip sm:space-y-5">
      {/* =================================================================== */}
      {/* 1. TOP BANNER: OUR ORIGINAL WEEKEND                                 */}
      {/* Phone compact scenic strip | Tablet Landscape ~100px | Desktop ~110px */}
      {/* =================================================================== */}
      {originalWeekend ? (
        <OriginalWeekendBanner
          originalWeekend={originalWeekend}
          profile={myProfile}
          onOpenWeekendDetail={(id) => setDetailWeekendId(id)}
        />
      ) : (
        <div className="rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5 shadow-2xs">
          <p className="font-heading text-sm font-semibold text-[#1A1C1E]">
            WWME Diocese of Parañaque Community
          </p>
          <p className="text-xs text-[#53565A]/80">
            No upcoming Weekend scheduled yet. Upcoming Marriage Encounter Weekend dates and community gatherings will appear here once posted.
          </p>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. HERO ROW: ROLE ENCOURAGEMENT & ACTION + 10/10 DQ GENERATOR       */}
      {/* Phone/Tablet Portrait: 1-col stack                                  */}
      {/* Tablet Landscape: 2-col 45/55 bordered Pop-Up Widgets               */}
      {/* Desktop (1024px+): 2-col inline, borderless side-by-side            */}
      {/* =================================================================== */}
      <section
        aria-label="Personal Encouragement and Daily Dialogue"
        className="member-hero-grid grid min-w-0 grid-cols-1 gap-2.5 sm:gap-4 lg:grid-cols-2 lg:items-start lg:gap-6"
      >
        <div className="min-w-0">
          <MemberEncouragementWidget context={memberContext} profile={myProfile} />
        </div>

        <div className="min-w-0">
          <DailyDialogueGeneratorCard
            myProfile={myProfile}
            compactOnPhone
            borderlessDesktop
          />
        </div>
      </section>

      {/* =================================================================== */}
      {/* 3. BELOW THE FOLD: 4 SHARED COMMUNITY WIDGETS IN EXACT ORDER        */}
      {/* Phone Portrait: 1-col stack                                         */}
      {/* Tablet Portrait & Tablet Landscape: 2x2 grid                        */}
      {/* Desktop: 2-col grid                                                 */}
      {/* Order: Sustain the Next Weekend -> Minimalist Calendar ->           */}
      {/*        Our Shared History -> Community Roster                       */}
      {/* =================================================================== */}
      <section
        aria-label="Community Stewardship and Shared History"
        className="member-below-grid grid min-w-0 grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-2 lg:gap-5"
      >
        {/* 1. Sustain the Next Weekend (always compact bordered widget) */}
        <div className="min-w-0">
          <SustainWeekendCard borderedWidget />
        </div>

        {/* 2. Minimalist Calendar */}
        <div className="min-w-0">
          <div
            role="button"
            tabIndex={0}
            onClick={() => handleOpenCalendar()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleOpenCalendar();
              }
            }}
            aria-label="Open WWME DOP Community Calendar"
            className="group relative flex h-full min-h-[156px] min-w-0 cursor-pointer flex-col justify-between gap-3 rounded-2xl border-2 border-[#00A3AD]/65 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:border-[#00A3AD] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A3AD] sm:p-5"
          >
            <span
              aria-hidden="true"
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#00A3AD]/12 text-[#007a82] transition-colors group-hover:bg-[#00A3AD] group-hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </span>

            <div className="space-y-1 pr-10">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#007a82]">
                <CalendarDays className="h-4 w-4 shrink-0" />
                <span>Minimalist Calendar</span>
              </p>
              <h2 className="font-heading text-base font-medium lowercase text-[#53565A] sm:text-lg">
                upcoming wwme dop events
              </h2>
            </div>

            {previewCalendarEvents.length === 0 ? (
              <p className="text-sm font-montserrat-light text-[#53565A]/80">
                Tap to explore Weekends, Pre-Salubong Enrichments, and Deeper Weekends.
              </p>
            ) : (
              <ul className="space-y-2">
                {previewCalendarEvents.map((ev) => (
                  <li
                    key={ev.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenCalendar(ev.id);
                    }}
                    className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-gray-100 bg-[#FAFAF8] px-3.5 py-2.5 transition-colors hover:border-[#00A3AD]/45 hover:bg-white"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#53565A] break-words">
                        {ev.title}
                      </p>
                      <p className="text-xs font-montserrat-light text-[#53565A]/80 tabular-nums break-words">
                        {formatReadableDate(ev.dateStr)} · {ev.venueName}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-[#00A3AD]" />
                  </li>
                ))}
              </ul>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-sm">
              <span className="font-montserrat-light text-[#53565A]/80 tabular-nums">
                {upcomingCalendarEvents.length} upcoming{' '}
                {upcomingCalendarEvents.length === 1 ? 'event' : 'events'}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#007a82]">
                <span>Open month calendar</span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </div>
        </div>

        {/* 3. Our Shared History (opens Past Weekends Directory inside a clean modal) */}
        <div className="min-w-0">
          <AdaptiveWidgetCard
            mode="always-widget"
            title="our shared history"
            category="Past Weekends Archive"
            subtitle="Revisit WWME Diocese of Parañaque Original Weekends, presenting teams, and class memories."
            icon={<History className="h-5 w-5" />}
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent="red"
            metrics={[
              {
                value: completedWeekendsCount,
                label: 'Archived Weekends',
                tone: 'red',
              },
            ]}
            modalMaxWidthClass="sm:max-w-4xl"
          >
            <div className="min-w-0">
              <PastWeekendsDirectory
                canEdit={false}
                embedded
                onSelectWeekend={(id) => setDetailWeekendId(id)}
              />
            </div>
          </AdaptiveWidgetCard>
        </div>

        {/* 4. Community Roster (opens /roster) */}
        <div className="min-w-0">
          <Link
            href="/roster"
            className="group relative flex h-full min-h-[156px] min-w-0 flex-col justify-between gap-3 rounded-2xl border-2 border-[#53565A]/45 bg-white p-4 text-left shadow-xs transition-all duration-150 hover:border-[#CB333B] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B] sm:p-5"
          >
            <span
              aria-hidden="true"
              className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#53565A]/10 text-[#53565A] transition-colors group-hover:bg-[#CB333B] group-hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </span>

            <div className="space-y-1 pr-10">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#53565A]/80">
                <Users className="h-4 w-4 shrink-0 text-[#CB333B]" />
                <span>Diocesan Directory</span>
              </p>
              <h2 className="font-heading text-base font-medium lowercase text-[#53565A] sm:text-lg">
                community roster
              </h2>
              <p className="text-sm font-montserrat-light leading-relaxed text-[#53565A]/85">
                Connect with encountered couples, priests, and religious across the Diocese of
                Parañaque.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF8] px-3.5 py-2.5">
                <p className="text-2xl font-bold leading-tight text-[#53565A] tabular-nums">
                  {rosterMetrics.totalMembers}
                </p>
                <p className="text-xs text-[#53565A]/80">Community Records</p>
              </div>
              <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF8] px-3.5 py-2.5">
                <p className="text-2xl font-bold leading-tight text-[#007a82] tabular-nums">
                  {rosterMetrics.parishCount}
                </p>
                <p className="text-xs text-[#53565A]/80">Parishes Reached</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2.5 text-sm">
              <span className="font-montserrat-light text-[#53565A]/80">
                RA 10173 privacy-protected directory
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-[#CB333B]">
                <span>Open Roster</span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Modals (auto-stacked via ModalStacker) */}
      <MemberEventsCalendarModal
        open={calendarModalOpen}
        onClose={() => setCalendarModalOpen(false)}
        events={allCalendarEvents}
        initialEventId={calendarInitialEventId}
      />

      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={false}
        onClose={() => setDetailWeekendId(null)}
      />
    </div>
  );
}
