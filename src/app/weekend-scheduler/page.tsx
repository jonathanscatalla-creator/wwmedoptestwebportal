'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Crown,
  Lock,
  MapPin,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Video,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Select,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { getDefaultRouteForRole } from '@/lib/rbac';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import { cn, formatWeekendName, formatWeekendTitleName } from '@/lib/utils';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import type { WeekendBatch, WeekendMode } from '@/types/communio';

const ORDERED_MODES: WeekendMode[] = [
  'live_in_3day',
  'live_in_2day',
  'live_in_weekday',
  'live_out',
  'format_3re',
  'virtual_online',
];

export default function WeekendSchedulerPage() {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendAdminReports = useCommunioStore((s) => s.weekendAdminReports);
  const setActiveWeekendId = useCommunioStore((s) => s.setActiveWeekendId);
  const updateWeekendModeConfig = useCommunioStore((s) => s.updateWeekendModeConfig);
  const updateWeekendStatus = useCommunioStore((s) => s.updateWeekendStatus);

  const isZet = activeRole === 'zet_couple' || activeRole === 'zet_priest';
  const isWeekendPillar = activeRole === 'pillar_weekend';
  const isSuperAdmin = isZet || isWeekendPillar;

  const [statusFilter, setStatusFilter] = useState<'all' | WeekendBatch['status']>('all');
  const [modeFilter, setModeFilter] = useState<'all' | WeekendMode>('all');
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);

  const sortedWeekends = useMemo(() => {
    return [...weekends]
      .filter((w) => {
        if (statusFilter !== 'all' && w.status !== statusFilter) return false;
        if (modeFilter !== 'all' && resolveWeekendMode(w) !== modeFilter) return false;
        return true;
      })
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [weekends, statusFilter, modeFilter]);

  if (!isSuperAdmin) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <Card accentStrip="red">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-[#CB333B]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="font-heading text-xl font-semibold text-[#53565A]">
              Weekend Scheduler — Super Admin Access Required
            </h1>
            <p className="text-sm text-[#53565A]/80">
              Only the <strong>Zone Ecclesial Team (ZET)</strong> and{' '}
              <strong>Pillar 1: The Weekend</strong> hold Super Admin credentials to schedule
              Weekends and configure their Conducted Mode.
            </p>
            <div className="pt-2">
              <Link href={getDefaultRouteForRole(activeRole)}>
                <Button variant="primary">Return to My View</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleModeChange = (weekend: WeekendBatch, nextMode: WeekendMode) => {
    updateWeekendModeConfig(weekend.id, { mode: nextMode });
    setSavedBanner(
      `${formatWeekendName(weekend.startDate)} mode updated to ${WEEKEND_MODE_META[nextMode].label}. Run-sheet & closing program synchronized.`
    );
    setTimeout(() => setSavedBanner(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Super Admin Header */}
      <Card className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="red"
                size="sm"
                icon={isZet ? <Crown className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
                target={{
                  kind: 'info',
                  title: isZet ? 'ZET Super Admin' : 'Pillar 1: The Weekend Super Admin',
                  category: 'Scheduling Governance',
                  accentStrip: 'red',
                  summary:
                    'ZET and Pillar 1 hold Super Admin authority to schedule WWME DOP Weekends, configure Conducted Modes, and provision run-sheets.',
                }}
              >
                {isZet ? 'ZET Super Admin' : 'Pillar 1: The Weekend Super Admin'}
              </EntityTagButton>
              <EntityTagButton
                variant="amber"
                icon={<Lock className="h-3 w-3" />}
                target={{
                  kind: 'info',
                  title: 'Canonical Mode Authority',
                  category: 'Admin Report Synchronization',
                  accentStrip: 'yellow',
                  summary:
                    'Once a Conducted Mode is assigned here, it automatically configures the run-sheet, closing program, and Admin Report builder.',
                }}
              >
                Canonical Mode Authority
              </EntityTagButton>
            </div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#53565A] flex items-center gap-2">
              <CalendarClock className="h-6 w-6 text-[#CB333B]" />
              WWME DOP Weekend Scheduler
            </h1>
            <p className="text-xs sm:text-sm text-[#53565A]/80 max-w-2xl">
              Schedule upcoming Weekends and set their canonical Conducted Mode (Live-In 3-Day,
              2-Day, Weekday, Live-Out, 3RE 6-Session, or Virtual). Once set here, the Weekend Mode
              is automatically locked in the Presenting Team&apos;s Admin Report builder.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/weekend/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#CB333B] px-4 text-xs font-semibold text-white shadow-sm hover:bg-[#B02A31] transition-colors"
            >
              <Plus className="h-4 w-4 text-[#F0B323]" />
              Schedule New Weekend (6 Modes)
            </Link>
            {isZet && (
              <Link
                href="/weekend-admin-report"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-4 text-xs font-bold text-amber-950 hover:bg-[#F0B323]/35 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-700" />
                ZET Admin Reports
              </Link>
            )}
          </div>
        </div>

        {savedBanner && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            {savedBanner}
          </div>
        )}
      </Card>

      {/* Filters Bar */}
      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-gray-100 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'active', 'planning', 'completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors',
                statusFilter === st
                  ? 'bg-[#53565A] text-white'
                  : 'bg-[#F5F5F3] text-[#53565A] hover:bg-gray-200'
              )}
            >
              {st === 'active' ? 'Upcoming / Active' : st}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-[#53565A]/75">Mode:</span>
          <Select
            aria-label="Filter scheduled Weekends by Mode"
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as 'all' | WeekendMode)}
            className="w-auto min-w-[200px] text-xs"
          >
            <option value="all">All 6 Conducted Modes</option>
            {ORDERED_MODES.map((m) => (
              <option key={m} value={m}>
                {WEEKEND_MODE_META[m].badgeLabel}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Master Scheduled Weekends List */}
      <Card accentStrip="red">
        <CardHeader>
          <CardTitle>Scheduled &amp; Historical Weekends ({sortedWeekends.length})</CardTitle>
          <CardDescription>
            Super Admin controls for setting Conducted Mode, status lifecycle, and run-sheet provisioning
          </CardDescription>
        </CardHeader>
        <CardContent className="divide-y divide-gray-100 p-0">
          {sortedWeekends.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#53565A]/70">
              No Weekends match the selected filters.
            </div>
          ) : (
            sortedWeekends.map((w) => {
              const mode = resolveWeekendMode(w);
              const meta = WEEKEND_MODE_META[mode];
              const existingReport = weekendAdminReports.find((r) => r.weekendId === w.id);
              const isReportStarted = Boolean(existingReport);

              return (
                <div
                  key={w.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setDetailWeekendId(w.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setDetailWeekendId(w.id);
                    }
                  }}
                  className="flex cursor-pointer flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between hover:bg-[#FAFAF8]/70 transition-colors"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-heading text-base font-semibold text-[#53565A]">
                        {formatWeekendName(w.startDate)}
                      </span>
                      <EntityTagButton
                        variant={meta.isVirtual ? 'teal' : 'red'}
                        target={{
                          kind: 'info',
                          title: meta.label,
                          category: `${formatWeekendTitleName(w.startDate)} Weekend Mode`,
                          accentStrip: 'red',
                          summary: meta.shortDescription,
                          facts: [
                            { label: 'Schedule', value: meta.scheduleSummary },
                            { label: 'Venue', value: meta.isVirtual ? 'Virtual Video Conference' : w.venueName },
                          ],
                          tags: [
                            {
                              label: `Open ${formatWeekendName(w.startDate)} Details`,
                              variant: 'teal',
                              target: {
                                kind: 'weekend',
                                weekendId: w.id,
                                weekendDate: w.startDate,
                                batchNumber: w.batchNumber,
                              },
                            },
                          ],
                        }}
                      >
                        {meta.badgeLabel}
                      </EntityTagButton>
                      {isReportStarted && (
                        <EntityTagButton
                          variant="amber"
                          icon={<Lock className="h-3 w-3" />}
                          target={{
                            kind: 'info',
                            title: 'Mode Locked in Admin Report',
                            category: `${formatWeekendName(w.startDate)} Admin Report`,
                            accentStrip: 'yellow',
                            summary:
                              'An Admin Report has already been started for this Weekend, locking its canonical Conducted Mode.',
                            tags: [
                              {
                                label: `View ${formatWeekendName(w.startDate)}`,
                                variant: 'teal',
                                target: {
                                  kind: 'weekend',
                                  weekendId: w.id,
                                  weekendDate: w.startDate,
                                  batchNumber: w.batchNumber,
                                },
                              },
                            ],
                          }}
                        >
                          Mode Locked
                        </EntityTagButton>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#53565A]/80">
                      <span className="font-mono font-semibold text-[#CB333B]">
                        {w.startDate} to {w.endDate}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        {meta.isVirtual ? (
                          <Video className="h-3.5 w-3.5 text-blue-600" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 text-[#00A3AD]" />
                        )}
                        {meta.isVirtual ? 'Virtual Video Conference' : w.venueName}
                      </span>
                      <span className="text-[11px] text-slate-500">{meta.scheduleSummary}</span>
                    </div>
                  </div>

                  {/* Super Admin Controls */}
                  <div
                    className="flex flex-wrap items-center gap-2 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Select
                      aria-label={`Conducted Mode for ${formatWeekendName(w.startDate)}`}
                      value={mode}
                      onChange={(e) => handleModeChange(w, e.target.value as WeekendMode)}
                      className="w-auto min-w-[205px] text-xs font-semibold"
                    >
                      {ORDERED_MODES.map((m) => (
                        <option key={m} value={m}>
                          {WEEKEND_MODE_META[m].badgeLabel}
                        </option>
                      ))}
                    </Select>

                    <Select
                      aria-label={`Status for ${formatWeekendName(w.startDate)}`}
                      value={w.status}
                      onChange={(e) =>
                        updateWeekendStatus(w.id, e.target.value as WeekendBatch['status'])
                      }
                      className="w-auto min-w-[125px] text-xs font-semibold"
                    >
                      <option value="planning">Planning</option>
                      <option value="active">Active / Upcoming</option>
                      <option value="completed">Completed</option>
                    </Select>

                    {isZet && (
                      <Link
                        href={`/weekend-admin-report?weekendId=${w.id}`}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-3 text-xs font-bold text-amber-950 hover:bg-[#F0B323]/35"
                      >
                        Admin Report
                      </Link>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <WeekendDetailModal
        weekendId={detailWeekendId}
        canEdit={isSuperAdmin}
        onClose={() => setDetailWeekendId(null)}
      />
    </div>
  );
}
