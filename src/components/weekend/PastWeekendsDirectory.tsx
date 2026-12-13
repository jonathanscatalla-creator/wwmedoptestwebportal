'use client';

import { useMemo, useState } from 'react';
import {
  CalendarDays,
  ChevronRight,
  History,
  MapPin,
  Search,
  Users,
  Video,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import { cn, formatWeekendName } from '@/lib/utils';
import {
  ViewModeToggle,
  useViewModePreference,
} from '@/components/ui/ViewModeToggle';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import type { WeekendBatch } from '@/types/communio';

interface PastWeekendSummary {
  weekend: WeekendBatch;
  weekendTitle: string;
  modeLabel: string;
  isVirtual: boolean;
  venueLabel: string;
  priestName: string | null;
  presentingCouplesCount: number;
  teamSummary: string;
  graduateCount: number;
}

interface PastWeekendsDirectoryProps {
  /** Optional external callback when a Weekend card/row is clicked. Falls back to internal WeekendDetailModal. */
  onSelectWeekend?: (weekendId: string) => void;
  /** Whether the internal modal (if used) allows editing. */
  canEdit?: boolean;
  /** Optional heading override */
  heading?: string;
  /** Optional subtitle override */
  subtitle?: string;
  /** Optional className for outer container */
  className?: string;
  /** Render directory directly without outer AdaptiveWidgetCard wrapper (when already inside a modal). */
  embedded?: boolean;
}

/**
 * Shared Past Weekends Archive section with persisted Grid / List view toggle.
 * Rendered on the Bento Hub, Pillar 1 (/weekend), and anywhere past Weekend history is browsed.
 */
export function PastWeekendsDirectory({
  onSelectWeekend,
  canEdit = false,
  heading = 'past weekends',
  subtitle = 'Revisit previous WWME Diocese of Parañaque Weekends, presenting teams, and graduate classes.',
  className,
  embedded = false,
}: PastWeekendsDirectoryProps) {
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendRosters = useCommunioStore((s) => s.weekendRosters);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  const [viewMode, setViewMode] = useViewModePreference(
    'wwme_past_weekends_view_mode',
    'grid'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [internalDetailId, setInternalDetailId] = useState<string | null>(null);

  const summaries = useMemo<PastWeekendSummary[]>(() => {
    const mergedMap = new Map<string, WeekendBatch>();
    for (const seed of SEED_WEEKENDS) {
      mergedMap.set(seed.id, seed);
    }
    for (const w of weekends) {
      mergedMap.set(w.id, w);
    }

    const completed = Array.from(mergedMap.values())
      .filter((w) => w.status === 'completed')
      .sort((a, b) => b.startDate.localeCompare(a.startDate));

    return completed.map((w) => {
      const mode = resolveWeekendMode(w);
      const modeMeta = WEEKEND_MODE_META[mode];
      const weekendTitle = formatWeekendName(w.startDate);
      const venueLabel = modeMeta.isVirtual
        ? 'Virtual Video Conference'
        : w.venueName || 'Venue to be confirmed';

      // Resolve Presenting Team & Priest from weekendTeams + WeekendBatch fallback fields
      const teamRows = weekendTeams.filter((t) => t.weekendId === w.id);
      const priestFromTeam =
        teamRows.find((t) => t.roleType === 'presenting_priest')?.coupleOrPriestName?.trim() ||
        w.presentingPriest?.trim() ||
        null;

      const presentingCouplesSet = new Set<string>();
      for (const row of teamRows) {
        if (
          (row.roleType === 'set_1' ||
            row.roleType === 'set_2' ||
            row.roleType === 'set_3_mentor') &&
          row.coupleOrPriestName?.trim()
        ) {
          presentingCouplesSet.add(row.coupleOrPriestName.trim());
        }
      }
      if (w.presentingCouple1?.trim()) presentingCouplesSet.add(w.presentingCouple1.trim());
      if (w.presentingCouple2?.trim()) presentingCouplesSet.add(w.presentingCouple2.trim());
      if (w.presentingCouple3?.trim()) presentingCouplesSet.add(w.presentingCouple3.trim());

      const presentingCouplesCount = presentingCouplesSet.size;
      let teamSummary = 'Team details inside';
      if (priestFromTeam && presentingCouplesCount > 0) {
        teamSummary = `${priestFromTeam} · ${presentingCouplesCount} presenting ${
          presentingCouplesCount === 1 ? 'couple' : 'couples'
        }`;
      } else if (priestFromTeam) {
        teamSummary = priestFromTeam;
      } else if (presentingCouplesCount > 0) {
        teamSummary = `${presentingCouplesCount} presenting ${
          presentingCouplesCount === 1 ? 'couple' : 'couples'
        }`;
      }

      // Compute graduate count across rosters, graduate bridge records, and community profiles
      const rosterGradCount = weekendRosters.filter(
        (r) =>
          r.weekendId === w.id &&
          r.role === 'Weekender' &&
          r.attendanceStatus !== 'Cancelled'
      ).length;

      const bridgeGradCount = (weekendGraduates ?? []).filter(
        (g) => g.weekendId === w.id
      ).length;

      const profileGradCount = communityProfiles.filter((p) => {
        if (p.weekendDate && p.weekendDate === w.startDate) return true;
        if (
          w.batchNumber > 0 &&
          typeof p.batchNumber === 'number' &&
          p.batchNumber === w.batchNumber
        ) {
          return true;
        }
        return false;
      }).length;

      const graduateCount = Math.max(rosterGradCount, bridgeGradCount, profileGradCount);

      return {
        weekend: w,
        weekendTitle,
        modeLabel: modeMeta.badgeLabel,
        isVirtual: modeMeta.isVirtual,
        venueLabel,
        priestName: priestFromTeam,
        presentingCouplesCount,
        teamSummary,
        graduateCount,
      };
    });
  }, [weekends, weekendTeams, weekendRosters, weekendGraduates, communityProfiles]);

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return summaries;
    return summaries.filter((item) => {
      const hay = [
        `batch ${item.weekend.batchNumber}`,
        `#${item.weekend.batchNumber}`,
        item.weekendTitle,
        item.weekend.startDate,
        item.venueLabel,
        item.teamSummary,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [summaries, searchQuery]);

  if (summaries.length === 0) {
    return null;
  }

  const handleOpen = (weekendId: string) => {
    if (onSelectWeekend) {
      onSelectWeekend(weekendId);
    } else {
      setInternalDetailId(weekendId);
    }
  };

  const directorySection = (
    <section
      aria-label="Past Weekends Archive"
      className={cn('min-w-0', embedded ? 'p-1 sm:p-2' : 'p-4 sm:p-6', embedded && className)}
    >
      {/* Header Row with View Mode Toggle */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-xs font-medium text-[#CB333B]">
            <History className="h-3.5 w-3.5 shrink-0" />
            <span>Our Shared History · {summaries.length} Completed</span>
          </div>
          <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
            {heading}
          </h2>
          <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {summaries.length > 5 && (
            <div className="relative w-full sm:w-48">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#53565A]/50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter batch or venue…"
                aria-label="Filter past Weekends"
                className="h-[42px] w-full rounded-xl border border-gray-200/90 bg-[#FAFAF8] pl-8 pr-3 text-xs text-[#53565A] placeholder:text-[#53565A]/50 focus:border-[#CB333B] focus:bg-white focus:outline-none"
              />
            </div>
          )}
          <ViewModeToggle
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="Switch Past Weekends view between Grid and List"
          />
        </div>
      </div>

      {/* Empty Search State */}
      {filteredSummaries.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-gray-200 bg-[#FAFAF8] p-6 text-center text-xs text-[#53565A]/75">
          No past Weekends match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : viewMode === 'grid' ? (
        /* =============================================================== */
        /* GRID VIEW                                                       */
        /* =============================================================== */
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredSummaries.map((item) => (
            <div
              key={item.weekend.id}
              role="button"
              tabIndex={0}
              onClick={() => handleOpen(item.weekend.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpen(item.weekend.id);
                }
              }}
              className="group flex min-w-0 cursor-pointer flex-col justify-between rounded-2xl border border-gray-200/85 bg-[#FAF9F6]/65 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CB333B]/45 hover:bg-white hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#CB333B]/35"
            >
              <div className="min-w-0 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-heading text-base font-medium text-[#53565A] transition-colors group-hover:text-[#CB333B]">
                      {item.weekendTitle}
                    </h3>
                  </div>
                  <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#53565A]/80 ring-1 ring-gray-200/90">
                    {item.modeLabel}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-[#53565A]/80">
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#CB333B]/80" />
                    <span className="truncate font-mono text-[11px]">
                      {item.weekend.startDate} to {item.weekend.endDate}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    {item.isVirtual ? (
                      <Video className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                    ) : (
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
                    )}
                    <span className="truncate">{item.venueLabel}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 shrink-0 text-[#A6780D]" />
                    <span className="truncate">{item.teamSummary}</span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-gray-200/70 pt-3 text-xs">
                <span className="font-semibold text-[#53565A] tabular-nums">
                  {item.graduateCount > 0
                    ? `${item.graduateCount} ${
                        item.graduateCount === 1 ? 'graduate' : 'graduates'
                      }`
                    : 'Archive record'}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#CB333B]">
                  <span>View</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* =============================================================== */
        /* LIST VIEW (Desktop Table + Mobile Scannable Rows)               */
        /* =============================================================== */
        <div className="mt-5 overflow-hidden rounded-2xl border border-gray-200/85 bg-white">
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/75">
                  <th className="px-4 py-3">Weekend</th>
                  <th className="px-4 py-3">Dates</th>
                  <th className="px-4 py-3">Venue</th>
                  <th className="px-4 py-3">Presenting Team &amp; Priest</th>
                  <th className="px-4 py-3 text-right">Graduates</th>
                  <th className="px-3 py-3 w-10">
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredSummaries.map((item) => (
                  <tr
                    key={item.weekend.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpen(item.weekend.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleOpen(item.weekend.id);
                      }
                    }}
                    className="group cursor-pointer transition-colors hover:bg-[#FAF9F6]"
                  >
                    <td className="px-4 py-3">
                      <span className="font-heading text-sm font-medium text-[#53565A] group-hover:text-[#CB333B] transition-colors">
                        {item.weekendTitle}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#53565A]/80 whitespace-nowrap">
                      {item.weekend.startDate} – {item.weekend.endDate}
                    </td>
                    <td className="px-4 py-3 text-[#53565A]/85 max-w-[200px] truncate">
                      {item.venueLabel}
                    </td>
                    <td className="px-4 py-3 text-[#53565A]/85 max-w-[240px] truncate">
                      {item.teamSummary}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-[#53565A] tabular-nums whitespace-nowrap">
                      {item.graduateCount > 0 ? item.graduateCount : '—'}
                    </td>
                    <td className="px-3 py-3 text-right">
                      <ChevronRight className="ml-auto h-4 w-4 text-[#53565A]/45 transition-transform group-hover:translate-x-0.5 group-hover:text-[#CB333B]" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked List Rows */}
          <div className="divide-y divide-gray-100 md:hidden">
            {filteredSummaries.map((item) => (
              <div
                key={item.weekend.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpen(item.weekend.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpen(item.weekend.id);
                  }
                }}
                className="flex min-w-0 cursor-pointer items-center justify-between gap-3 px-4 py-3.5 transition-colors active:bg-[#FAF9F6]"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-heading text-sm font-medium text-[#53565A]">
                      {item.weekendTitle}
                    </span>
                  </div>
                  <p className="truncate font-mono text-[11px] text-[#53565A]/75">
                    {item.weekend.startDate} to {item.weekend.endDate} · {item.venueLabel}
                  </p>
                  <p className="truncate text-[11px] text-[#53565A]/75">
                    {item.teamSummary}
                    {item.graduateCount > 0
                      ? ` · ${item.graduateCount} ${
                          item.graduateCount === 1 ? 'graduate' : 'graduates'
                        }`
                      : ''}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#53565A]/45" />
              </div>
            ))}
          </div>
        </div>
      )}

      </section>
  );

  return (
    <>
      {embedded ? (
        directorySection
      ) : (
        <AdaptiveWidgetCard
          title={heading}
          category="Our Shared History"
          subtitle={subtitle}
          icon={<History className="h-5 w-5" />}
          iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
          accent="teal"
          metrics={[{ value: summaries.length, label: 'Completed Weekends', tone: 'teal' }]}
          modalMaxWidthClass="sm:max-w-3xl"
          inlineClassName={cn(
            'overflow-hidden rounded-3xl border border-gray-200/85 bg-white shadow-none',
            className
          )}
        >
          {directorySection}
        </AdaptiveWidgetCard>
      )}

      {/* Optional Internal Weekend Detail Modal when no external callback is provided */}
      {!onSelectWeekend && (
        <WeekendDetailModal
          weekendId={internalDetailId}
          canEdit={canEdit}
          onClose={() => setInternalDetailId(null)}
        />
      )}
    </>
  );
}
