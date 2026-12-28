'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clock,
  Copy,
  Download,
  Heart,
  Layers,
  ListChecks,
  Mail,
  MessageSquareShare,
  Plus,
  ShieldAlert,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PermissionGate, ReadOnlyBadge } from '@/components/auth/PermissionGate';
import { ROLE_METADATA } from '@/lib/rbac';
import {
  buildSponsorPalancaPing,
  buildTaskReminderMessage,
  computeTMinusDays,
  evaluateDynamicUrgency,
  PRE_WEEKEND_TRACKS,
} from '@/lib/pre-weekend';
import { cn, downloadCSV, formatWeekendName } from '@/lib/utils';
import type { PreWeekendTaskStatus, PreWeekendTrack } from '@/types/communio';

export default function PreWeekendOrchestratorPage() {
  const params = useParams();
  const routeWeekendId = typeof params?.id === 'string' ? params.id : '';

  const { role: activeRole, canEdit: checkEdit } = usePermissions();
  const canEdit = checkEdit('weekends');

  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const preWeekendTasks = useCommunioStore((s) => s.preWeekendTasks);
  const updatePreWeekendTaskStatus = useCommunioStore((s) => s.updatePreWeekendTaskStatus);
  const addPreWeekendTask = useCommunioStore((s) => s.addPreWeekendTask);
  const palancaManifests = useCommunioStore((s) => s.palancaManifests);
  const togglePalancaManifestFlag = useCommunioStore((s) => s.togglePalancaManifestFlag);
  const updateFamilyLettersCount = useCommunioStore((s) => s.updateFamilyLettersCount);
  const prayerCouplePairings = useCommunioStore((s) => s.prayerCouplePairings);
  const togglePrayerGuidelinesSent = useCommunioStore((s) => s.togglePrayerGuidelinesSent);

  const resolvedWeekend = weekends.find((w) => w.id === routeWeekendId) ?? weekends[0] ?? null;
  const weekend = resolvedWeekend ?? {
    id: '',
    batchNumber: 0,
    theme: '',
    venueName: '',
    startDate: '',
    endDate: '',
    status: 'planning' as const,
  };
  const weekendName = resolvedWeekend ? formatWeekendName(resolvedWeekend.startDate) : 'Unscheduled';
  const daysRemaining = resolvedWeekend ? computeTMinusDays(resolvedWeekend.startDate) : 0;

  const [activeTab, setActiveTab] = useState<'tracks' | 'timeline' | 'palanca'>('tracks');
  const [roleFilter, setRoleFilter] = useState<'all' | 'my_pillar' | 'non_pillar' | 'urgent'>('all');
  const [openTracks, setOpenTracks] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(PRE_WEEKEND_TRACKS.map((t) => [t.id, true]))
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);

  const [newTask, setNewTask] = useState({
    track: 'candidate_intake' as PreWeekendTrack,
    title: '',
    description: '',
    targetTMinusDays: 7,
    nonPillarRole: 'Sponsoring Couples',
    assignedCoupleName: '',
  });

  const weekendCandidates = candidates.filter((c) => c.weekendId === weekend.id);

  const evaluatedTasks = useMemo(() => {
    const list = preWeekendTasks
      .filter((t) => t.weekendId === weekend.id)
      .map((t) => ({
        ...t,
        computedUrgency: evaluateDynamicUrgency(t, daysRemaining),
      }));

    return list.filter((t) => {
      if (roleFilter === 'my_pillar') return t.assignedPillar === activeRole;
      if (roleFilter === 'non_pillar') return Boolean(t.nonPillarRole);
      if (roleFilter === 'urgent') {
        return t.status !== 'completed' && (t.computedUrgency === 'critical' || t.computedUrgency === 'overdue');
      }
      return true;
    });
  }, [preWeekendTasks, weekend.id, daysRemaining, roleFilter, activeRole]);

  const urgentAlerts = useMemo(() => {
    return preWeekendTasks
      .filter((t) => t.weekendId === weekend.id && t.status !== 'completed')
      .map((t) => ({ ...t, computedUrgency: evaluateDynamicUrgency(t, daysRemaining) }))
      .filter((t) => t.computedUrgency === 'critical' || t.computedUrgency === 'overdue');
  }, [preWeekendTasks, weekend.id, daysRemaining]);

  const missingFamilyLetterCandidates = useMemo(() => {
    return weekendCandidates.filter((c) => {
      const m = palancaManifests.find((p) => p.candidateId === c.id);
      return !m || m.familyLettersCount === 0;
    });
  }, [weekendCandidates, palancaManifests]);

  const completedTasksCount = preWeekendTasks.filter(
    (t) => t.weekendId === weekend.id && t.status === 'completed'
  ).length;
  const totalTasksCount = preWeekendTasks.filter((t) => t.weekendId === weekend.id).length;

  async function handleCopyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setCopiedId(null);
    }
  }

  function handleExportBrandNametags() {
    downloadCSV(
      `${weekendName.replace(/[^A-Z0-9]+/g, '_')}_WWME_Brand_Nametags.csv`,
      ['Large Nickname (Husband)', 'Large Nickname (Wife)', 'Full Names', 'Room #', 'Sponsor Couple', 'Font / Brand Spec'],
      weekendCandidates.map((c) => [
        c.husbandNickname.toUpperCase(),
        c.wifeNickname.toUpperCase(),
        `${c.husbandName}❤️${c.wifeName}`,
        c.roomNumber,
        c.sponsorCouple,
        'Montserrat Bold • #CB333B / #F0B323',
      ])
    );
  }

  function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    if (!newTask.title.trim() || !newTask.assignedCoupleName.trim()) return;
    addPreWeekendTask({
      weekendId: weekend.id,
      track: newTask.track,
      title: newTask.title.trim(),
      description: newTask.description.trim() || 'Added in the Pre-Weekend Preparation Guide.',
      targetTMinusDays: Number(newTask.targetTMinusDays),
      nonPillarRole: newTask.nonPillarRole.trim() || undefined,
      assignedCoupleName: newTask.assignedCoupleName.trim(),
      status: 'pending',
      urgency: 'normal',
    });
    setShowAddTask(false);
    setNewTask({
      track: 'candidate_intake',
      title: '',
      description: '',
      targetTMinusDays: 7,
      nonPillarRole: 'Sponsoring Couples',
      assignedCoupleName: '',
    });
  }

  if (!resolvedWeekend) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/weekend"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#53565A] hover:text-[#CB333B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to The Encounter
          </Link>
          <ReadOnlyBadge module="weekends" />
        </div>
        <Card className="rounded-2xl border border-gray-200/80 bg-white p-6 text-center shadow-xs sm:p-8">
          <p className="font-heading text-base font-semibold text-[#1A1C1E]">
            No upcoming Weekend scheduled yet
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#53565A]/80">
            Schedule your next Marriage Encounter Weekend batch first to organize pre-weekend tasks, Prayer Couples, and palanca preparations.
          </p>
          {canEdit && (
            <div className="mt-4">
              <Link
                href="/weekend/new"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#b02a31]"
              >
                + Create Weekend
              </Link>
            </div>
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Breadcrumb */}
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/weekend"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#53565A] hover:text-[#CB333B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to The Weekend
        </Link>
        <ReadOnlyBadge module="weekends" />
      </div>

      {/* A. Pre-Weekend Command Header & T-Minus Countdown Banner */}
      <Card className="rounded-2xl border border-[#CB333B]/20 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="royal"
                size="sm"
                icon={<Clock className="h-3.5 w-3.5 text-[#F0B323]" />}
                target={{
                  kind: 'weekend',
                  weekendId: weekend.id,
                  weekendDate: weekend.startDate,
                  batchNumber: weekend.batchNumber,
                }}
              >
                T-{Math.max(0, daysRemaining)} DAYS • {weekendName}
              </EntityTagButton>
              <EntityTagButton
                variant="yellow"
                target={{
                  kind: 'weekend',
                  weekendId: weekend.id,
                  weekendDate: weekend.startDate,
                  batchNumber: weekend.batchNumber,
                }}
              >
                {weekend.venueName}
              </EntityTagButton>
              <EntityTagButton
                variant="teal"
                target={{
                  kind: 'info',
                  title: `${weekendCandidates.length} Candidate Couples Registered`,
                  category: `${weekendName} Pre-Weekend`,
                  accentStrip: 'teal',
                  summary: `Registered couples for ${weekendName} at ${weekend.venueName}.`,
                  tags: weekendCandidates.slice(0, 6).map((c) => ({
                    label: `${c.husbandNickname}❤️${c.wifeNickname}`,
                    variant: 'red',
                    target: {
                      kind: 'profile',
                      displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                      fallbackParish: c.homeParish,
                    },
                  })),
                }}
              >
                {weekendCandidates.length} Couples Registered
              </EntityTagButton>
              {urgentAlerts.length > 0 && (
                <EntityTagButton
                  variant="crimson"
                  className="animate-pulse"
                  target={{
                    kind: 'info',
                    title: `${urgentAlerts.length} Urgent / Overdue Tasks`,
                    category: `${weekendName} T-Minus Alerts`,
                    accentStrip: 'red',
                    summary: 'Tasks currently flagged as critical or overdue relative to T-minus deadlines.',
                    facts: urgentAlerts.slice(0, 5).map((a) => ({
                      label: `T-${a.targetTMinusDays}d`,
                      value: `${a.title} (${a.assignedCoupleName})`,
                    })),
                  }}
                >
                  {urgentAlerts.length} Urgent Flags
                </EntityTagButton>
              )}
            </div>
            <h1 className="mt-2.5 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
              pre-weekend preparation guide
            </h1>
            <p className="mt-1 text-sm font-light text-[#53565A]/85 sm:font-normal">
              7-Track pastoral, venue &amp; spiritual preparation across Board Pillars and Service Couples ({completedTasksCount}/{totalTasksCount} completed).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExportBrandNametags}>
              <Download className="h-3.5 w-3.5" />
              Export WWME Nametags
            </Button>
            <PermissionGate module="weekends">
              <Button variant="primary" size="sm" onClick={() => setShowAddTask((s) => !s)}>
                <Plus className="h-4 w-4" />
                Add Task
              </Button>
            </PermissionGate>
          </div>
        </div>

        {/* Urgent Action Carousel */}
        {(urgentAlerts.length > 0 || missingFamilyLetterCandidates.length > 0) && (
          <div className="mt-5 border-t border-gray-100 pt-4">
            <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#CB333B]">
              <ShieldAlert className="h-4 w-4" />
              Automated T-Minus Flags &amp; Urgent Actions
            </p>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {missingFamilyLetterCandidates.length > 0 && (
                <div className="flex min-w-[290px] max-w-[340px] shrink-0 flex-col justify-between gap-2.5 rounded-2xl border border-[#CB333B]/30 bg-[#CB333B]/5 p-3.5">
                  <div>
                    <EntityTagButton
                      variant="crimson"
                      target={{
                        kind: 'info',
                        title: 'T-48h Missing Family Love Letters',
                        category: 'Palanca Red Flag',
                        accentStrip: 'red',
                        summary: `${missingFamilyLetterCandidates.length} candidate couples still have 0 recorded family love letters.`,
                        tags: missingFamilyLetterCandidates.slice(0, 6).map((c) => ({
                          label: `${c.husbandNickname}❤️${c.wifeNickname}`,
                          variant: 'red',
                          target: {
                            kind: 'profile',
                            displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                            fallbackParish: c.homeParish,
                          },
                        })),
                      }}
                    >
                      T-48h CRITICAL RED FLAG
                    </EntityTagButton>
                    <p className="mt-1.5 text-xs font-semibold text-[#53565A]">
                      {missingFamilyLetterCandidates.length} Candidate Couples missing family love letters
                    </p>
                  </div>
                  <Button size="sm" variant="primary" onClick={() => setActiveTab('palanca')}>
                    Open Palanca Checklist →
                  </Button>
                </div>
              )}

              {urgentAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex min-w-[290px] max-w-[340px] shrink-0 flex-col justify-between gap-2.5 rounded-2xl border border-[#F68D2E]/40 bg-[#F0B323]/10 p-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <EntityTagButton
                        variant={alert.computedUrgency === 'overdue' ? 'crimson' : 'orange'}
                        target={{
                          kind: 'info',
                          title: alert.title,
                          category: `T-${alert.targetTMinusDays}d Flag`,
                          accentStrip: 'orange',
                          summary: alert.description,
                          facts: [
                            { label: 'Assigned Couple', value: alert.assignedCoupleName },
                            {
                              label: 'Role',
                              value:
                                alert.nonPillarRole ??
                                (alert.assignedPillar ? ROLE_METADATA[alert.assignedPillar].shortLabel : 'Board'),
                            },
                          ],
                        }}
                      >
                        {alert.computedUrgency.toUpperCase()} • T-{alert.targetTMinusDays}d
                      </EntityTagButton>
                      <span className="text-[11px] font-medium text-[#53565A]/75 truncate">
                        {alert.nonPillarRole ?? (alert.assignedPillar ? ROLE_METADATA[alert.assignedPillar].shortLabel : 'Board')}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-semibold text-[#53565A]">{alert.title}</p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-[#53565A]/75">
                      <span>Owner:</span>
                      <EntityTagButton
                        variant="default"
                        target={{
                          kind: 'profile',
                          displayName: alert.assignedCoupleName,
                          fallbackSubtitle: alert.title,
                        }}
                      >
                        {alert.assignedCoupleName}
                      </EntityTagButton>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="gold"
                    onClick={() =>
                      handleCopyText(
                        `alert-${alert.id}`,
                        buildTaskReminderMessage(alert, weekendName, daysRemaining)
                      )
                    }
                  >
                    {copiedId === `alert-${alert.id}` ? <Check className="h-3.5 w-3.5" /> : <MessageSquareShare className="h-3.5 w-3.5" />}
                    {copiedId === `alert-${alert.id}` ? 'Copied Reminder!' : 'Copy Messenger Reminder'}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Add Task Inline Form */}
      {showAddTask && canEdit && (
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>Add Custom Pre-Weekend Task</CardTitle>
            <CardDescription>Assign to a Board Pillar or Non-Pillar Service Role with T-minus deadline</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateTask} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Select
                value={newTask.track}
                onChange={(e) => setNewTask({ ...newTask, track: e.target.value as PreWeekendTrack })}
              >
                {PRE_WEEKEND_TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </Select>
              <Input
                required
                placeholder="Task Title"
                value={newTask.title}
                onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              />
              <Input
                type="number"
                min={0}
                max={60}
                placeholder="T-Minus Days (e.g. 7)"
                value={newTask.targetTMinusDays}
                onChange={(e) => setNewTask({ ...newTask, targetTMinusDays: Number(e.target.value) })}
              />
              <Input
                placeholder="Service Role (e.g. Sponsoring Couple, Sacristan)"
                value={newTask.nonPillarRole}
                onChange={(e) => setNewTask({ ...newTask, nonPillarRole: e.target.value })}
              />
              <Input
                required
                placeholder="Assigned Couple / Volunteer Name"
                value={newTask.assignedCoupleName}
                onChange={(e) => setNewTask({ ...newTask, assignedCoupleName: e.target.value })}
              />
              <Input
                placeholder="Short notes / instructions"
                value={newTask.description}
                onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              />
              <div className="flex gap-2 sm:col-span-3">
                <Button type="submit" size="sm">Save Task</Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setShowAddTask(false)}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* B. View Tabs + Role Filter Chips */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { id: 'tracks' as const, label: '7-Track Preparation Guide', icon: Layers },
            { id: 'timeline' as const, label: 'T-Minus Timeline (T-30d ➔ T-0)', icon: ListChecks },
            { id: 'palanca' as const, label: 'Palanca & Prayer Couples', icon: Mail },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  'inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-colors',
                  active
                    ? 'bg-[#CB333B] text-white shadow-sm'
                    : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40'
                )}
              >
                <Icon className={cn('h-4 w-4', active ? 'text-[#F0B323]' : 'text-[#53565A]/60')} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab !== 'palanca' && (
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: 'all' as const, label: 'All Roles' },
              { id: 'my_pillar' as const, label: 'Our Pillar' },
              { id: 'non_pillar' as const, label: 'Non-Pillar Roles' },
              { id: 'urgent' as const, label: 'Critical / Overdue' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setRoleFilter(chip.id)}
                className={cn(
                  'min-h-[34px] cursor-pointer rounded-full px-3 text-xs font-medium transition-colors',
                  roleFilter === chip.id
                    ? 'bg-[#53565A] text-white'
                    : 'border border-gray-200 bg-white text-[#53565A] hover:bg-[#FAFAF8]'
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: 7-TRACK ACCORDION ORCHESTRATOR                                */}
      {/* ==================================================================== */}
      {activeTab === 'tracks' && (
        <div className="space-y-4">
          {PRE_WEEKEND_TRACKS.map((track) => {
            const trackTasks = evaluatedTasks.filter((t) => t.track === track.id);
            const doneCount = trackTasks.filter((t) => t.status === 'completed').length;
            const isOpen = openTracks[track.id];

            return (
              <Card key={track.id} accentStrip={track.accent}>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setOpenTracks((prev) => ({ ...prev, [track.id]: !prev[track.id] }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setOpenTracks((prev) => ({ ...prev, [track.id]: !prev[track.id] }));
                    }
                  }}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading text-sm font-semibold text-[#53565A] sm:text-base">
                        {track.title}
                      </h2>
                      <EntityTagButton
                        variant={doneCount === trackTasks.length && trackTasks.length > 0 ? 'emerald' : 'slate'}
                        target={{
                          kind: 'info',
                          title: track.title,
                          category: `Pre-Weekend Track (${doneCount}/${trackTasks.length} Done)`,
                          accentStrip: 'teal',
                          summary: track.subtitle,
                        }}
                      >
                        {doneCount}/{trackTasks.length} Done
                      </EntityTagButton>
                    </div>
                    <p className="mt-0.5 text-xs text-[#53565A]/75">{track.subtitle}</p>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#53565A]/60" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#53565A]/60" />
                  )}
                </div>

                {isOpen && (
                  <CardContent className="divide-y divide-gray-100 border-t border-gray-100 p-0">
                    {trackTasks.length === 0 ? (
                      <p className="px-5 py-4 text-xs text-[#53565A]/60">
                        No tasks matching the current role filter in this track.
                      </p>
                    ) : (
                      trackTasks.map((task) => (
                        <div
                          key={task.id}
                          className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                        >
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <EntityTagButton
                                variant={
                                  task.status === 'completed'
                                    ? 'emerald'
                                    : task.computedUrgency === 'overdue'
                                    ? 'crimson'
                                    : task.computedUrgency === 'critical'
                                    ? 'red'
                                    : task.computedUrgency === 'warning'
                                    ? 'orange'
                                    : 'slate'
                                }
                                target={{
                                  kind: 'info',
                                  title: task.title,
                                  category: `Target T-${task.targetTMinusDays} Days`,
                                  accentStrip: task.status === 'completed' ? 'teal' : 'red',
                                  summary: task.description,
                                  facts: [
                                    { label: 'Status', value: task.status.replace('_', ' ') },
                                    { label: 'Assigned Couple', value: task.assignedCoupleName },
                                  ],
                                }}
                              >
                                T-{task.targetTMinusDays}d
                              </EntityTagButton>
                              {task.assignedPillar && (
                                <EntityTagButton
                                  variant="teal"
                                  target={{
                                    kind: 'info',
                                    title: ROLE_METADATA[task.assignedPillar].label,
                                    category: 'Board Pillar Owner',
                                    accentStrip: 'teal',
                                    summary: `Task "${task.title}" falls under ${ROLE_METADATA[task.assignedPillar].label}.`,
                                  }}
                                >
                                  Pillar: {ROLE_METADATA[task.assignedPillar].shortLabel}
                                </EntityTagButton>
                              )}
                              {task.nonPillarRole && (
                                <EntityTagButton
                                  variant="yellow"
                                  target={{
                                    kind: 'info',
                                    title: task.nonPillarRole,
                                    category: 'Non-Pillar Service Role',
                                    accentStrip: 'yellow',
                                    summary: `${task.nonPillarRole} stewarding "${task.title}" for ${weekendName}.`,
                                  }}
                                >
                                  {task.nonPillarRole}
                                </EntityTagButton>
                              )}
                              <EntityTagButton
                                variant="default"
                                showChevron
                                target={{
                                  kind: 'profile',
                                  displayName: task.assignedCoupleName,
                                  fallbackSubtitle: `Task Owner • ${task.title}`,
                                }}
                              >
                                {task.assignedCoupleName}
                              </EntityTagButton>
                            </div>
                            <p
                              className={cn(
                                'text-sm font-semibold text-[#53565A]',
                                task.status === 'completed' && 'line-through opacity-60'
                              )}
                            >
                              {task.title}
                            </p>
                            <p className="text-xs text-[#53565A]/75 line-clamp-1">{task.description}</p>
                          </div>

                          <div className="flex flex-wrap shrink-0 items-center gap-2">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                handleCopyText(
                                  task.id,
                                  buildTaskReminderMessage(task, weekendName, daysRemaining)
                                )
                              }
                            >
                              {copiedId === task.id ? (
                                <Check className="h-3.5 w-3.5 text-[#00A3AD]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                              {copiedId === task.id ? 'Copied!' : 'Messenger Reminder'}
                            </Button>

                            <Select
                              aria-label={`Status for ${task.title}`}
                              disabled={!canEdit}
                              value={task.status}
                              onChange={(e) =>
                                updatePreWeekendTaskStatus(task.id, e.target.value as PreWeekendTaskStatus)
                              }
                              className={cn(
                                'min-h-[38px] w-36 py-1 text-xs font-semibold',
                                task.status === 'completed' && 'border-emerald-300 bg-emerald-50 text-emerald-800',
                                task.status === 'in_progress' && 'border-[#F0B323] bg-[#F0B323]/20 text-[#7A5800]',
                                task.status === 'blocked' && 'border-red-300 bg-red-50 text-[#CB333B]'
                              )}
                            >
                              <option value="pending">Pending</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                              <option value="blocked">Blocked</option>
                            </Select>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: T-MINUS COUNTDOWN TIMELINE (T-30d -> T-0h)                    */}
      {/* ==================================================================== */}
      {activeTab === 'timeline' && (
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle>Pre-Weekend Countdown Schedule — {weekendName}</CardTitle>
            <CardDescription>
              Chronological milestones stepping from T-30 Days to Friday Zero-Day Advance Party
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative space-y-4 pl-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gray-200">
              {[...evaluatedTasks]
                .sort((a, b) => b.targetTMinusDays - a.targetTMinusDays)
                .map((task) => {
                  const isDone = task.status === 'completed';
                  const isOverdue = !isDone && task.computedUrgency === 'overdue';
                  return (
                    <div key={task.id} className="relative rounded-2xl border border-gray-100 bg-[#FAFAF8] p-4">
                      <span
                        className={cn(
                          'absolute -left-[22px] top-5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white',
                          isDone
                            ? 'bg-[#00A3AD]'
                            : isOverdue
                            ? 'bg-[#CB333B] animate-pulse'
                            : 'bg-[#F0B323]'
                        )}
                      />
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-[#CB333B]">
                              {task.targetTMinusDays === 0 ? 'T-4h (Friday)' : `T-${task.targetTMinusDays} Days`}
                            </span>
                            <EntityTagButton
                              variant={isDone ? 'emerald' : isOverdue ? 'crimson' : 'yellow'}
                              target={{
                                kind: 'info',
                                title: task.title,
                                category: `Milestone • T-${task.targetTMinusDays}d`,
                                accentStrip: isDone ? 'teal' : 'red',
                                summary: task.description,
                              }}
                            >
                              {isDone ? 'Completed' : isOverdue ? 'Overdue' : task.status.replace('_', ' ')}
                            </EntityTagButton>
                            <EntityTagButton
                              variant="default"
                              showChevron
                              target={{
                                kind: 'profile',
                                displayName: task.assignedCoupleName,
                                fallbackSubtitle: task.title,
                              }}
                            >
                              {task.assignedCoupleName}
                            </EntityTagButton>
                          </div>
                          <p className="mt-1 text-sm font-semibold text-[#53565A]">{task.title}</p>
                        </div>
                        {canEdit && (
                          <Button
                            size="sm"
                            variant={isDone ? 'outline' : 'teal'}
                            onClick={() =>
                              updatePreWeekendTaskStatus(task.id, isDone ? 'in_progress' : 'completed')
                            }
                          >
                            {isDone ? 'Reopen' : 'Mark Complete'}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: LOVE LETTER / PALANCA BUNDLE & PRAYER COUPLE MATRIX           */}
      {/* ==================================================================== */}
      {activeTab === 'palanca' && (
        <Card accentStrip="teal">
          <CardHeader className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-[#CB333B]" />
                Palanca Love Letter Bundles &amp; 1-to-1 Prayer Couples
              </CardTitle>
              <CardDescription>
                Ensure every candidate couple has Sponsor, Family/Children, and Prayer Couple letters before T-48 Hours
              </CardDescription>
            </div>
            <EntityTagButton
              variant={missingFamilyLetterCandidates.length > 0 ? 'crimson' : 'emerald'}
              size="sm"
              target={{
                kind: 'info',
                title:
                  missingFamilyLetterCandidates.length > 0
                    ? `${missingFamilyLetterCandidates.length} Missing Family Letters`
                    : '100% Palanca Ready',
                category: `${weekendName} Palanca Readiness`,
                accentStrip: missingFamilyLetterCandidates.length > 0 ? 'red' : 'teal',
                summary:
                  missingFamilyLetterCandidates.length > 0
                    ? 'Candidate couples below need family love letters collected before T-48 hours.'
                    : 'All candidate couples have sponsor, family, and prayer couple love letters.',
                tags: missingFamilyLetterCandidates.slice(0, 6).map((c) => ({
                  label: `${c.husbandNickname}❤️${c.wifeNickname}`,
                  variant: 'red',
                  target: {
                    kind: 'profile',
                    displayName: `${c.husbandNickname}❤️${c.wifeNickname}`,
                    fallbackParish: c.homeParish,
                  },
                })),
              }}
            >
              {missingFamilyLetterCandidates.length > 0
                ? `${missingFamilyLetterCandidates.length} Missing Family Letters`
                : '100% Palanca Ready'}
            </EntityTagButton>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs uppercase text-[#53565A]/70">
                  <th className="pb-2.5 font-medium">Candidate Couple</th>
                  <th className="pb-2.5 font-medium">Sponsoring Couple</th>
                  <th className="pb-2.5 font-medium">1-to-1 Prayer Couple</th>
                  <th className="pb-2.5 text-center font-medium">Sponsor Letter</th>
                  <th className="pb-2.5 text-center font-medium">Family Letters</th>
                  <th className="pb-2.5 text-center font-medium">Prayer Letter</th>
                  <th className="pb-2.5 font-medium">Bundle Status</th>
                  <th className="pb-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {weekendCandidates.map((c) => {
                  const manifest = palancaManifests.find((m) => m.candidateId === c.id) ?? {
                    candidateId: c.id,
                    weekendId: weekend.id,
                    sponsorLetterReceived: false,
                    familyLettersCount: 0,
                    prayerCoupleLetterReceived: false,
                    lettersBundledAndVerified: false,
                  };
                  const prayer = prayerCouplePairings.find((p) => p.candidateId === c.id);
                  const isComplete =
                    manifest.sponsorLetterReceived &&
                    manifest.familyLettersCount > 0 &&
                    manifest.prayerCoupleLetterReceived;
                  const isCritical = manifest.familyLettersCount === 0;
                  const candLabel = `${c.husbandNickname}❤️${c.wifeNickname}`;

                  return (
                    <tr key={c.id} className={cn('hover:bg-[#FAFAF8]', isCritical && 'bg-[#CB333B]/4')}>
                      <td className="py-3 pr-3">
                        <EntityTagButton
                          variant="default"
                          showChevron
                          target={{
                            kind: 'profile',
                            displayName: candLabel,
                            fallbackParish: c.homeParish,
                            fallbackSubtitle: `Candidate Couple • Rm ${c.roomNumber}`,
                          }}
                        >
                          {candLabel}
                        </EntityTagButton>
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        <EntityTagButton
                          variant="slate"
                          target={{
                            kind: 'profile',
                            displayName: c.sponsorCouple,
                            fallbackSubtitle: `Sponsoring ${candLabel}`,
                          }}
                        >
                          {c.sponsorCouple}
                        </EntityTagButton>
                      </td>
                      <td className="py-3 pr-3 text-xs">
                        {prayer?.prayerCoupleName ? (
                          <EntityTagButton
                            variant="teal"
                            target={{
                              kind: 'profile',
                              displayName: prayer.prayerCoupleName,
                              fallbackSubtitle: `Prayer Couple for ${candLabel}`,
                            }}
                          >
                            {prayer.prayerCoupleName}
                          </EntityTagButton>
                        ) : (
                          <span className="font-medium text-slate-400">Unassigned</span>
                        )}
                        {prayer && (
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => togglePrayerGuidelinesSent(c.id)}
                            className="mt-1 block cursor-pointer text-[11px] text-[#53565A]/75 hover:underline"
                          >
                            {prayer.guidelinesSent ? '✓ Guidelines Sent' : '○ Send Guidelines'}
                          </button>
                        )}
                      </td>
                      <td className="py-3 text-center">
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() => togglePalancaManifestFlag(c.id, 'sponsorLetterReceived')}
                          className="cursor-pointer disabled:cursor-not-allowed"
                          aria-label={`Toggle sponsor letter for ${candLabel}`}
                        >
                          {manifest.sponsorLetterReceived ? (
                            <CheckCircle2 className="mx-auto h-5 w-5 text-[#00A3AD]" />
                          ) : (
                            <Circle className="mx-auto h-5 w-5 text-gray-300" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!canEdit || manifest.familyLettersCount <= 0}
                            onClick={() => updateFamilyLettersCount(c.id, manifest.familyLettersCount - 1)}
                            className="h-6 w-6 cursor-pointer rounded-full border border-gray-200 bg-white text-xs font-bold text-[#53565A] hover:bg-gray-100 disabled:opacity-40"
                          >
                            -
                          </button>
                          <span
                            className={cn(
                              'min-w-[28px] font-mono text-xs font-bold tabular-nums',
                              manifest.familyLettersCount === 0 ? 'text-[#CB333B]' : 'text-[#00777F]'
                            )}
                          >
                            {manifest.familyLettersCount}
                          </span>
                          <button
                            type="button"
                            disabled={!canEdit}
                            onClick={() => updateFamilyLettersCount(c.id, manifest.familyLettersCount + 1)}
                            className="h-6 w-6 cursor-pointer rounded-full border border-gray-200 bg-white text-xs font-bold text-[#53565A] hover:bg-gray-100 disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 text-center">
                        <button
                          type="button"
                          disabled={!canEdit}
                          onClick={() => togglePalancaManifestFlag(c.id, 'prayerCoupleLetterReceived')}
                          className="cursor-pointer disabled:cursor-not-allowed"
                          aria-label={`Toggle prayer letter for ${candLabel}`}
                        >
                          {manifest.prayerCoupleLetterReceived ? (
                            <CheckCircle2 className="mx-auto h-5 w-5 text-[#00A3AD]" />
                          ) : (
                            <Circle className="mx-auto h-5 w-5 text-gray-300" />
                          )}
                        </button>
                      </td>
                      <td className="py-3 pr-3">
                        <EntityTagButton
                          variant={isComplete ? 'emerald' : isCritical ? 'crimson' : 'orange'}
                          target={{
                            kind: 'info',
                            title: `${candLabel} — Palanca Bundle`,
                            category: isComplete ? 'Complete' : isCritical ? 'Missing Family Letters' : 'In Progress',
                            accentStrip: isComplete ? 'teal' : 'red',
                            facts: [
                              { label: 'Sponsor Letter', value: manifest.sponsorLetterReceived ? 'Received' : 'Pending' },
                              { label: 'Family Letters', value: String(manifest.familyLettersCount) },
                              { label: 'Prayer Couple Letter', value: manifest.prayerCoupleLetterReceived ? 'Received' : 'Pending' },
                            ],
                          }}
                        >
                          {isComplete ? 'Complete' : isCritical ? 'CRITICAL (0 Family)' : 'Incomplete'}
                        </EntityTagButton>
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          size="sm"
                          variant={isCritical ? 'primary' : 'outline'}
                          onClick={() =>
                            handleCopyText(
                              `ping-${c.id}`,
                              buildSponsorPalancaPing({
                                sponsorName: c.sponsorCouple,
                                candidateName: candLabel,
                                weekendName,
                                daysRemaining,
                                missingSponsorLetter: !manifest.sponsorLetterReceived,
                                familyLettersCount: manifest.familyLettersCount,
                              })
                            )
                          }
                        >
                          {copiedId === `ping-${c.id}` ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <MessageSquareShare className="h-3.5 w-3.5" />
                          )}
                          {copiedId === `ping-${c.id}` ? 'Ping Copied!' : 'Ping Sponsor'}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
