'use client';

import { useMemo, useState } from 'react';
import {
  addMonths,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import {
  BookOpen,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Flag,
  Heart,
  HeartHandshake,
  List,
  MapPin,
  MessageSquareShare,
  Plus,
  Repeat,
  Sparkles,
  Sun,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PermissionGate, ReadOnlyBadge } from '@/components/auth/PermissionGate';
import {
  AUDIENCE_LABELS,
  buildMessengerAnnouncement,
  downloadEventICS,
  EVENT_TAXONOMY,
  getGoogleCalendarUrl,
} from '@/lib/scheduler';
import { AddToCalendarButton } from '@/components/calendar/AddToCalendarButton';
import { cn, formatWeekendName } from '@/lib/utils';
import { sanitizeGoogleMapsUrl } from '@/lib/venues';
import type {
  CommunityEvent,
  EventType,
  RecurrenceOption,
  TargetAudience,
} from '@/types/communio';

function sanitizeHttpsUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

type ViewMode = 'roadmap' | 'month' | 'agenda';
type FilterChip = 'all' | 'weekends' | 'enrichments' | 'team_meetings' | 'board_meetings' | 'conventions';

const FILTER_CHIPS: { key: FilterChip; label: string }[] = [
  { key: 'all', label: 'All Events' },
  { key: 'weekends', label: 'Weekends' },
  { key: 'enrichments', label: 'Enrichments' },
  { key: 'team_meetings', label: 'Team Meetings' },
  { key: 'board_meetings', label: 'Board Meetings' },
  { key: 'conventions', label: 'Conventions & Celebrations' },
];

function EventTypeIcon({ type, className }: { type: EventType; className?: string }) {
  switch (type) {
    case 'original_weekend':
      return <Heart className={className} />;
    case 'deeper_weekend':
      return <BookOpen className={className} />;
    case 'board_meeting':
      return <Users className={className} />;
    case 'team_meeting':
      return <HeartHandshake className={className} />;
    case 'enrichment_session':
      return <Sparkles className={className} />;
    case 'team_convention':
      return <Flag className={className} />;
    case 'priest_convention':
      return <BookOpen className={className} />;
    case 'world_marriage_day':
      return <Heart className={className} />;
    case 'family_day':
      return <Sun className={className} />;
    default:
      return <Calendar className={className} />;
  }
}

export default function SchedulerPage() {
  const { profile: activeProfile, canEdit: checkEdit } = usePermissions();
  const canEdit = checkEdit('scheduler');

  const events = useCommunioStore((s) => s.communityEvents);
  const addCommunityEvent = useCommunioStore((s) => s.addCommunityEvent);
  const updateCommunityEvent = useCommunioStore((s) => s.updateCommunityEvent);
  const deleteCommunityEvent = useCommunioStore((s) => s.deleteCommunityEvent);
  const rsvps = useCommunioStore((s) => s.eventRsvps);
  const upsertEventRsvp = useCommunioStore((s) => s.upsertEventRsvp);
  const roleAssignments = useCommunioStore((s) => s.eventRoleAssignments);
  const addEventRoleAssignment = useCommunioStore((s) => s.addEventRoleAssignment);
  const weekends = useCommunioStore((s) => s.weekends);

  const [nowMs] = useState(() => Date.now());
  const [viewMode, setViewMode] = useState<ViewMode>('roadmap');
  const [filterChip, setFilterChip] = useState<FilterChip>('all');
  const [roadmapYear, setRoadmapYear] = useState<number>(() => new Date().getFullYear());
  const [currentMonth, setCurrentMonth] = useState<Date>(() => startOfMonth(new Date()));

  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [linkedWeekendModalId, setLinkedWeekendModalId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedBroadcast, setCopiedBroadcast] = useState(false);

  // Role delegation quick-add inside drawer
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleAssignee, setNewRoleAssignee] = useState('');

  // Create Event Form State
  const [formState, setFormState] = useState({
    title: '',
    eventType: 'enrichment_session' as EventType,
    startDate: new Date().toISOString().slice(0, 10),
    startTime: '14:00',
    endDate: new Date().toISOString().slice(0, 10),
    endTime: '17:00',
    isAllDay: false,
    recurrence: 'none' as RecurrenceOption,
    venueName: '',
    venueAddress: '',
    mapsUrl: '',
    virtualMeetingUrl: '',
    targetAudience: 'community_wide' as TargetAudience,
    topicOrModuleTitle: '',
    speakerOrFacilitator: '',
    description: '',
    driveFolderUrl: '',
    linkedWeekendId: '',
  });

  // Edit Event Form State (inside event pop-up for authorized editors)
  const [editForm, setEditForm] = useState({
    title: '',
    eventType: 'enrichment_session' as EventType,
    startDate: '',
    startTime: '09:00',
    endDate: '',
    endTime: '17:00',
    isAllDay: false,
    venueName: '',
    venueAddress: '',
    mapsUrl: '',
    virtualMeetingUrl: '',
    targetAudience: 'community_wide' as TargetAudience,
    topicOrModuleTitle: '',
    speakerOrFacilitator: '',
    description: '',
    driveFolderUrl: '',
  });

  // Merge all portal Weekends (past, active, planning) into Master Calendar events
  // so no Weekend is ever missing when navigating to previous or future months.
  const allEvents = useMemo<CommunityEvent[]>(() => {
    const linkedIds = new Set(
      events
        .filter((e) => e.linkedWeekendId && e.eventType === 'original_weekend')
        .map((e) => e.linkedWeekendId!)
    );
    const weekendDerived: CommunityEvent[] = weekends
      .filter((w) => !linkedIds.has(w.id) && Boolean(w.startDate))
      .map((w) => ({
        id: `wknd-ev-${w.id}`,
        title: w.title || `WWME DOP ${formatWeekendName(w.startDate)} Weekend`,
        eventType: 'original_weekend',
        startDatetime: `${w.startDate}T08:00:00+08:00`,
        endDatetime: `${w.endDate || w.startDate}T17:30:00+08:00`,
        isAllDay: true,
        recurrence: 'none',
        venueName: w.venueName || 'Diocese of Parañaque',
        venueAddress: w.venueAddress,
        targetAudience: 'community_wide',
        description: w.notes,
        linkedWeekendId: w.id,
      }));
    return [...events, ...weekendDerived];
  }, [events, weekends]);

  const availableRoadmapYears = useMemo(() => {
    const yrs = new Set<number>([new Date().getFullYear(), new Date().getFullYear() + 1]);
    allEvents.forEach((ev) => {
      const y = parseISO(ev.startDatetime).getFullYear();
      if (!Number.isNaN(y)) yrs.add(y);
    });
    return Array.from(yrs).sort((a, b) => b - a);
  }, [allEvents]);

  const filteredEvents = useMemo(() => {
    return allEvents
      .filter((e) => {
        if (filterChip === 'all') return true;
        return EVENT_TAXONOMY[e.eventType].filterGroup === filterChip;
      })
      .sort((a, b) => a.startDatetime.localeCompare(b.startDatetime));
  }, [allEvents, filterChip]);

  const openEventCard = (ev: CommunityEvent) => {
    if (ev.id.startsWith('wknd-ev-') && ev.linkedWeekendId) {
      setLinkedWeekendModalId(ev.linkedWeekendId);
      return;
    }
    setIsEditingEvent(false);
    setSelectedEventId(ev.id);
  };

  const selectedEvent = allEvents.find((e) => e.id === selectedEventId) ?? null;
  const isSelectedEventPersisted = selectedEvent
    ? events.some((e) => e.id === selectedEvent.id)
    : false;
  const isSelectedEventPast = selectedEvent
    ? parseISO(selectedEvent.endDatetime || selectedEvent.startDatetime).getTime() < nowMs
    : false;

  const startEditingEvent = (ev: CommunityEvent) => {
    const startDt = parseISO(ev.startDatetime);
    const endDt = parseISO(ev.endDatetime || ev.startDatetime);
    setEditForm({
      title: ev.title,
      eventType: ev.eventType,
      startDate: format(startDt, 'yyyy-MM-dd'),
      startTime: format(startDt, 'HH:mm'),
      endDate: format(endDt, 'yyyy-MM-dd'),
      endTime: format(endDt, 'HH:mm'),
      isAllDay: ev.isAllDay,
      venueName: ev.venueName,
      venueAddress: ev.venueAddress ?? '',
      mapsUrl: ev.mapsUrl ?? '',
      virtualMeetingUrl: ev.virtualMeetingUrl ?? '',
      targetAudience: ev.targetAudience,
      topicOrModuleTitle: ev.topicOrModuleTitle ?? '',
      speakerOrFacilitator: ev.speakerOrFacilitator ?? '',
      description: ev.description ?? '',
      driveFolderUrl: ev.driveFolderUrl ?? '',
    });
    setIsEditingEvent(true);
  };

  const handleSaveEditEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent || !canEdit) return;
    const startDatetime = editForm.isAllDay
      ? `${editForm.startDate}T00:00:00`
      : `${editForm.startDate}T${editForm.startTime || '09:00'}:00`;
    const endDatetime = editForm.isAllDay
      ? `${editForm.endDate || editForm.startDate}T23:59:00`
      : `${editForm.endDate || editForm.startDate}T${editForm.endTime || '17:00'}:00`;
    updateCommunityEvent(selectedEvent.id, {
      title: editForm.title.trim() || selectedEvent.title,
      eventType: editForm.eventType,
      startDatetime,
      endDatetime,
      isAllDay: editForm.isAllDay,
      venueName: editForm.venueName.trim(),
      venueAddress: editForm.venueAddress.trim() || undefined,
      mapsUrl: sanitizeGoogleMapsUrl(editForm.mapsUrl) || undefined,
      virtualMeetingUrl: sanitizeHttpsUrl(editForm.virtualMeetingUrl) || undefined,
      targetAudience: editForm.targetAudience,
      topicOrModuleTitle: editForm.topicOrModuleTitle.trim() || undefined,
      speakerOrFacilitator: editForm.speakerOrFacilitator.trim() || undefined,
      description: editForm.description.trim() || undefined,
      driveFolderUrl: sanitizeHttpsUrl(editForm.driveFolderUrl) || undefined,
    });
    setIsEditingEvent(false);
  };

  // Month Grid Days
  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // Agenda Grouping by Month-Year
  const agendaByMonth = useMemo(() => {
    const map = new Map<string, CommunityEvent[]>();
    for (const ev of filteredEvents) {
      const key = format(parseISO(ev.startDatetime), 'MMMM yyyy');
      const existing = map.get(key) ?? [];
      existing.push(ev);
      map.set(key, existing);
    }
    return Array.from(map.entries());
  }, [filteredEvents]);

  // Roadmap Quarters for selected year
  const roadmapQuarters = useMemo(() => {
    const quarters = [
      { label: 'Q1 • Jan – Mar', months: [0, 1, 2], accent: 'red' as const, highlight: 'World Marriage Day & Lent' },
      { label: 'Q2 • Apr – Jun', months: [3, 4, 5], accent: 'teal' as const, highlight: 'Deeper Weekend & Team Convention' },
      { label: 'Q3 • Jul – Sep', months: [6, 7, 8], accent: 'yellow' as const, highlight: 'Priest Convention & Family Day' },
      { label: 'Q4 • Oct – Dec', months: [9, 10, 11], accent: 'orange' as const, highlight: 'Weekends & Advent Gatherings' },
    ];
    return quarters.map((q) => ({
      ...q,
      items: filteredEvents.filter((ev) => {
        const d = parseISO(ev.startDatetime);
        return d.getFullYear() === roadmapYear && q.months.includes(d.getMonth());
      }),
    }));
  }, [filteredEvents, roadmapYear]);

  function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!formState.title.trim() || !formState.venueName.trim()) return;
    const startIso = `${formState.startDate}T${formState.isAllDay ? '08:00' : formState.startTime}:00+08:00`;
    const endIso = `${formState.endDate || formState.startDate}T${formState.isAllDay ? '17:00' : formState.endTime}:00+08:00`;

    addCommunityEvent({
      title: formState.title.trim(),
      eventType: formState.eventType,
      startDatetime: startIso,
      endDatetime: endIso,
      isAllDay: formState.isAllDay,
      recurrence: formState.recurrence,
      venueName: formState.venueName.trim(),
      venueAddress: formState.venueAddress.trim() || undefined,
      mapsUrl: sanitizeGoogleMapsUrl(formState.mapsUrl) || undefined,
      virtualMeetingUrl: sanitizeHttpsUrl(formState.virtualMeetingUrl) || undefined,
      targetAudience: formState.targetAudience,
      topicOrModuleTitle: formState.topicOrModuleTitle.trim() || undefined,
      speakerOrFacilitator: formState.speakerOrFacilitator.trim() || undefined,
      description: formState.description.trim() || undefined,
      driveFolderUrl: sanitizeHttpsUrl(formState.driveFolderUrl) || undefined,
      linkedWeekendId: formState.linkedWeekendId || undefined,
    });
    setShowCreateModal(false);
    setFormState({
      title: '',
      eventType: 'enrichment_session',
      startDate: '2027-04-10',
      startTime: '14:00',
      endDate: '2027-04-10',
      endTime: '17:00',
      isAllDay: false,
      recurrence: 'none',
      venueName: '',
      venueAddress: '',
      mapsUrl: '',
      virtualMeetingUrl: '',
      targetAudience: 'community_wide',
      topicOrModuleTitle: '',
      speakerOrFacilitator: '',
      description: '',
      driveFolderUrl: '',
      linkedWeekendId: '',
    });
  }

  async function handleCopyAnnouncement(ev: CommunityEvent) {
    const text = buildMessengerAnnouncement(ev);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedBroadcast(true);
      setTimeout(() => setCopiedBroadcast(false), 2500);
    } catch {
      setCopiedBroadcast(false);
    }
  }

  function handleAddRole(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvent || !newRoleName.trim() || !newRoleAssignee.trim()) return;
    addEventRoleAssignment({
      eventId: selectedEvent.id,
      roleName: newRoleName.trim(),
      assignedName: newRoleAssignee.trim(),
      status: 'confirmed',
    });
    setNewRoleName('');
    setNewRoleAssignee('');
  }

  return (
    <div className="space-y-6">
      {/* Header & Top Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#CB333B] lowercase">
            annual pastoral & community calendar • wwme philippines web portal
          </p>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="mt-1 font-heading text-2xl font-medium tracking-tight text-[#53565A] lowercase sm:text-3xl">
              diocesan & community scheduler
            </h1>
            <ReadOnlyBadge module="scheduler" />
          </div>
          <p className="text-sm font-light text-[#53565A]/85 sm:font-normal">
            Master annual calendar for Original Weekends, Deeper Weekends, Enrichments, Team Meetings, Conventions & Celebrations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Switcher */}
          <div className="inline-flex rounded-full border border-gray-200 bg-white p-1 shadow-2xs">
            {[
              { id: 'roadmap' as const, label: 'Yearly Calendar', icon: Flag },
              { id: 'month' as const, label: 'Month Grid', icon: CalendarDays },
              { id: 'agenda' as const, label: 'Agenda List', icon: List },
            ].map((v) => {
              const Icon = v.icon;
              const active = viewMode === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setViewMode(v.id)}
                  className={cn(
                    'inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors',
                    active ? 'bg-[#CB333B] text-white shadow-2xs' : 'text-[#53565A] hover:text-[#CB333B]'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{v.label}</span>
                </button>
              );
            })}
          </div>

          <PermissionGate module="scheduler">
            <Button variant="primary" onClick={() => setShowCreateModal(true)}>
              <Plus className="h-4 w-4" />
              Schedule New Event
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Category Filter Chips */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTER_CHIPS.map((chip) => {
          const active = filterChip === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilterChip(chip.key)}
              className={cn(
                'min-h-[38px] shrink-0 cursor-pointer rounded-full px-4 text-xs font-medium transition-colors',
                active
                  ? 'bg-[#53565A] text-white'
                  : 'border border-gray-200 bg-white text-[#53565A] hover:border-[#CB333B]/40 hover:bg-[#FAFAF8]'
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* VIEW 1: YEAR-AT-A-GLANCE ROADMAP (Q1 – Q4 JOURNEY MAP)               */}
      {/* ==================================================================== */}
      {viewMode === 'roadmap' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-[#53565A]">
              Liturgical & Pastoral Year Journey Map ({roadmapYear})
            </p>
            <div className="flex items-center gap-2">
              <Select
                aria-label="Select Calendar Year"
                value={String(roadmapYear)}
                onChange={(e) => setRoadmapYear(Number(e.target.value))}
                className="w-auto min-w-[100px] text-xs font-semibold"
              >
                {availableRoadmapYears.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {roadmapQuarters.map((q) => (
              <Card key={q.label} accentStrip={q.accent}>
                <CardHeader className="flex-row items-center justify-between">
                  <div>
                    <CardTitle>{q.label}</CardTitle>
                    <CardDescription>{q.highlight}</CardDescription>
                  </div>
                  <EntityTagButton
                    variant="slate"
                    showChevron
                    target={{
                      kind: 'info',
                      category: 'pastoral quarter',
                      title: `${q.label} (${roadmapYear})`,
                      subtitle: q.highlight,
                      summary: `${q.items.length} scheduled WWME Diocese of Parañaque events in this quarter.`,
                      facts: q.items.slice(0, 6).map((item) => ({
                        label: format(parseISO(item.startDatetime), 'MMM dd'),
                        value: item.title,
                      })),
                    }}
                  >
                    {q.items.length} Events
                  </EntityTagButton>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {q.items.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[#53565A]/60">
                      No scheduled events in {q.label} {roadmapYear}.
                    </p>
                  ) : (
                    q.items.map((ev) => {
                      const meta = EVENT_TAXONOMY[ev.eventType];
                      const chipColor = ev.isPreSalubongEnrichment
                        ? '#00A3AD'
                        : ev.isSundaySalubong
                        ? '#CB333B'
                        : meta.color;
                      const chipLabel = ev.isPreSalubongEnrichment
                        ? '1:30 PM 📖 Pre-Salubong Enrichment'
                        : ev.isSundaySalubong
                        ? '3:30 PM 💒 Grand Salubong'
                        : meta.shortLabel;
                      const tagVariant = ev.isPreSalubongEnrichment
                        ? 'teal'
                        : ev.isSundaySalubong || ev.eventType === 'original_weekend'
                        ? 'red'
                        : ev.eventType === 'enrichment_session'
                        ? 'emerald'
                        : 'slate';
                      return (
                        <div
                          key={ev.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openEventCard(ev)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              openEventCard(ev);
                            }
                          }}
                          className="flex w-full cursor-pointer items-start gap-3 rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-left transition-all hover:border-[#CB333B]/30 hover:bg-white hover:shadow-xs"
                        >
                          <div
                            className="mt-0.5 flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: chipColor }}
                          >
                            <span className="text-[9px] font-semibold uppercase leading-none">
                              {format(parseISO(ev.startDatetime), 'MMM')}
                            </span>
                            <span className="text-xs font-bold leading-tight">
                              {format(parseISO(ev.startDatetime), 'dd')}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <EntityTagButton
                                variant={tagVariant}
                                target={
                                  ev.linkedWeekendId
                                    ? { kind: 'weekend', weekendId: ev.linkedWeekendId }
                                    : { kind: 'event', event: ev }
                                }
                              >
                                {chipLabel}
                              </EntityTagButton>
                              {ev.recurrence !== 'none' && (
                                <EntityTagButton
                                  variant="slate"
                                  icon={<Repeat className="h-2.5 w-2.5" />}
                                  target={{
                                    kind: 'info',
                                    category: 'event recurrence',
                                    title: ev.title,
                                    subtitle: `Repeats ${ev.recurrence}`,
                                    summary: `${ev.venueName} • ${AUDIENCE_LABELS[ev.targetAudience]}`,
                                  }}
                                >
                                  {ev.recurrence}
                                </EntityTagButton>
                              )}
                            </div>
                            <p className="mt-1 text-sm font-semibold text-[#53565A] truncate">
                              {ev.title}
                            </p>
                            <p className="text-xs text-[#53565A]/75 truncate">{ev.venueName}</p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* VIEW 2: RESPONSIVE MONTHLY GRID VIEW                                 */}
      {/* ==================================================================== */}
      {viewMode === 'month' && (
        <Card accentStrip="red">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>{format(currentMonth, 'MMMM yyyy')}</CardTitle>
              <CardDescription>Click any event chip to open details, RSVP, .ics export & Messenger draft</CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                variant="ghost"
                size="sm"
                aria-label="Previous month"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(new Date('2026-12-01T00:00:00'))}
              >
                Dec 2026
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentMonth(new Date('2027-02-01T00:00:00'))}
              >
                Feb 2027
              </Button>
              <Button
                variant="ghost"
                size="sm"
                aria-label="Next month"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-2.5 sm:p-5">
            <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-xs font-semibold uppercase text-[#53565A]/70 pb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {monthDays.map((day) => {
                const inMonth = isSameMonth(day, currentMonth);
                const dayTime = day.getTime();
                const dayEvents = filteredEvents.filter((ev) => {
                  const start = startOfDay(parseISO(ev.startDatetime)).getTime();
                  const end = endOfDay(parseISO(ev.endDatetime || ev.startDatetime)).getTime();
                  return dayTime >= start && dayTime <= end;
                });
                return (
                  <div
                    key={day.toISOString()}
                    className={cn(
                      'min-h-[64px] sm:min-h-[104px] rounded-lg sm:rounded-xl border p-1 sm:p-1.5 transition-colors min-w-0',
                      inMonth ? 'border-gray-100 bg-white' : 'border-transparent bg-[#FAFAF8]/60 opacity-50'
                    )}
                  >
                    <p
                      className={cn(
                        'text-right text-[11px] sm:text-xs font-semibold tabular-nums',
                        dayEvents.length > 0 ? 'text-[#CB333B]' : 'text-[#53565A]/70'
                      )}
                    >
                      {format(day, 'd')}
                    </p>
                    <div className="mt-1 space-y-1">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const meta = EVENT_TAXONOMY[ev.eventType];
                        const chipColor = ev.isPreSalubongEnrichment
                          ? '#00A3AD'
                          : ev.isSundaySalubong
                          ? '#CB333B'
                          : meta.color;
                        const chipText = ev.isPreSalubongEnrichment
                          ? `1:30 PM | 📖 ${ev.topicOrModuleTitle || ev.title}`
                          : ev.isSundaySalubong
                          ? `3:30 PM | 💒 ${ev.title}`
                          : ev.title;
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => openEventCard(ev)}
                            style={{ backgroundColor: chipColor }}
                            className="block w-full cursor-pointer truncate rounded-md px-1.5 py-0.5 text-left text-[10px] font-medium text-white shadow-2xs hover:opacity-90"
                            title={ev.title}
                          >
                            {chipText}
                          </button>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <p className="text-[10px] font-semibold text-[#53565A]">
                          +{dayEvents.length - 3} more
                        </p>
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
      {/* VIEW 3: CHRONOLOGICAL AGENDA LIST VIEW (MOBILE-FIRST PWA)            */}
      {/* ==================================================================== */}
      {viewMode === 'agenda' && (
        <div className="space-y-6">
          {agendaByMonth.map(([monthLabel, monthEvents]) => (
            <div key={monthLabel} className="space-y-3">
              <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#CB333B]">
                {monthLabel}
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {monthEvents.map((ev) => {
                  const meta = EVENT_TAXONOMY[ev.eventType];
                  const evRsvps = rsvps.filter((r) => r.eventId === ev.id && r.status === 'attending');
                  return (
                    <Card
                      key={ev.id}
                      onClick={() => openEventCard(ev)}
                      className="cursor-pointer transition-all hover:border-[#CB333B]/35"
                    >
                      <CardContent className="flex items-start gap-4 p-4">
                        <div
                          className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl text-white"
                          style={{ backgroundColor: meta.color }}
                        >
                          <span className="text-[10px] font-semibold uppercase leading-none">
                            {format(parseISO(ev.startDatetime), 'MMM')}
                          </span>
                          <span className="text-base font-bold leading-tight">
                            {format(parseISO(ev.startDatetime), 'dd')}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <EntityTagButton
                              variant={
                                ev.isPreSalubongEnrichment
                                  ? 'teal'
                                  : ev.isSundaySalubong || ev.eventType === 'original_weekend'
                                  ? 'red'
                                  : 'slate'
                              }
                              icon={<EventTypeIcon type={ev.eventType} className="h-3 w-3" />}
                              target={
                                ev.linkedWeekendId
                                  ? { kind: 'weekend', weekendId: ev.linkedWeekendId }
                                  : { kind: 'event', event: ev }
                              }
                            >
                              {meta.label}
                            </EntityTagButton>
                            {ev.topicOrModuleTitle && (
                              <EntityTagButton
                                variant="teal"
                                target={{
                                  kind: 'info',
                                  category: 'enrichment session',
                                  title: ev.topicOrModuleTitle,
                                  subtitle: ev.speakerOrFacilitator || ev.venueName,
                                  summary:
                                    ev.description || 'Enrichment guide prepared for this event.',
                                }}
                              >
                                Enrichment Ready
                              </EntityTagButton>
                            )}
                          </div>
                          <p className="font-heading text-sm font-semibold text-[#53565A]">{ev.title}</p>
                          <p className="flex items-center gap-1 text-xs text-[#53565A]/75">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                            <span className="truncate">{ev.venueName}</span>
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#53565A]/70">
                            <div className="flex flex-wrap items-center gap-3">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {ev.isAllDay ? 'All-Day / Multi-Day' : format(parseISO(ev.startDatetime), 'h:mm a')}
                              </span>
                              {parseISO(ev.endDatetime || ev.startDatetime).getTime() >= nowMs ? (
                                <span className="inline-flex items-center gap-1">
                                  <UserCheck className="h-3 w-3 text-[#00A3AD]" />
                                  {evRsvps.length} RSVP Confirmed
                                </span>
                              ) : (
                                <EntityTagButton
                                  variant="slate"
                                  target={{ kind: 'event', event: ev }}
                                >
                                  Past Event
                                </EntityTagButton>
                              )}
                            </div>
                            {parseISO(ev.endDatetime || ev.startDatetime).getTime() >= nowMs && (
                              <AddToCalendarButton
                                variant="compact"
                                event={{
                                  id: ev.id,
                                  title: ev.title,
                                  startDatetime: ev.startDatetime,
                                  endDatetime: ev.endDatetime,
                                  isAllDay: ev.isAllDay,
                                  venueName: ev.venueName,
                                  venueAddress: ev.venueAddress,
                                  description: ev.description,
                                }}
                              />
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ==================================================================== */}
      {/* EVENT PEEK DRAWER (DETAILS, RSVP, ROLES, .ICS, MESSENGER DRAFT)      */}
      {/* ==================================================================== */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="event-drawer-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-3 sm:p-5"
          onClick={() => {
            setSelectedEventId(null);
            setIsEditingEvent(false);
            setCopiedBroadcast(false);
          }}
        >
          <div
            className="flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-2xl flex-col overflow-y-auto overflow-x-clip overscroll-contain rounded-2xl border border-slate-200 bg-white shadow-2xl safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 bg-white pl-4 pr-16 py-4 sm:pl-6 sm:pr-16 sm:py-5">
              <button
                type="button"
                aria-label="Close event drawer"
                onClick={() => {
                  setSelectedEventId(null);
                  setIsEditingEvent(false);
                  setCopiedBroadcast(false);
                }}
                className="absolute right-3.5 top-3.5 sm:right-4 sm:top-4 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#53565A]/70 hover:bg-[#F5F5F3] hover:text-[#CB333B]"
              >
                <X className="h-5 w-5" />
              </button>
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <EntityTagButton
                    variant={
                      selectedEvent.eventType === 'original_weekend'
                        ? 'red'
                        : selectedEvent.eventType === 'enrichment_session'
                        ? 'teal'
                        : 'slate'
                    }
                    size="sm"
                    icon={<EventTypeIcon type={selectedEvent.eventType} className="h-3.5 w-3.5" />}
                    target={
                      selectedEvent.linkedWeekendId
                        ? { kind: 'weekend', weekendId: selectedEvent.linkedWeekendId }
                        : {
                            kind: 'info',
                            category: 'event category',
                            title: EVENT_TAXONOMY[selectedEvent.eventType].label,
                            subtitle: selectedEvent.title,
                            summary: selectedEvent.description || `${selectedEvent.venueName} • ${AUDIENCE_LABELS[selectedEvent.targetAudience]}`,
                          }
                    }
                  >
                    {EVENT_TAXONOMY[selectedEvent.eventType].label}
                  </EntityTagButton>
                  {isSelectedEventPast && (
                    <EntityTagButton
                      variant="slate"
                      target={{
                        kind: 'info',
                        category: 'archived event',
                        title: selectedEvent.title,
                        subtitle: `${selectedEvent.venueName} • ${format(parseISO(selectedEvent.startDatetime), 'MMM d, yyyy')}`,
                        summary: 'This event has already concluded and is preserved as read-only archive.',
                      }}
                    >
                      Past Event • Info Only
                    </EntityTagButton>
                  )}
                </div>
                <h2 id="event-drawer-title" className="font-heading text-lg font-semibold text-[#53565A]">
                  {isEditingEvent ? `Edit: ${selectedEvent.title}` : selectedEvent.title}
                </h2>
              </div>
              {canEdit && isSelectedEventPersisted && !isEditingEvent && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEditingEvent(selectedEvent)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/40"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#CB333B]" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete "${selectedEvent.title}" from the Master Calendar?`)) {
                        deleteCommunityEvent(selectedEvent.id);
                        setSelectedEventId(null);
                        setIsEditingEvent(false);
                      }
                    }}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B] hover:text-white"
                    title="Delete event"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Drawer Body */}
            {isEditingEvent && canEdit ? (
              <form onSubmit={handleSaveEditEvent} className="space-y-3.5 p-6 text-xs">
                <div>
                  <label className="block font-semibold text-[#53565A] mb-1">Event Title *</label>
                  <Input
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Event Type</label>
                    <Select
                      value={editForm.eventType}
                      onChange={(e) =>
                        setEditForm({ ...editForm, eventType: e.target.value as EventType })
                      }
                    >
                      {(Object.keys(EVENT_TAXONOMY) as EventType[]).map((t) => (
                        <option key={t} value={t}>
                          {EVENT_TAXONOMY[t].label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Audience</label>
                    <Select
                      value={editForm.targetAudience}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          targetAudience: e.target.value as TargetAudience,
                        })
                      }
                    >
                      {(Object.keys(AUDIENCE_LABELS) as TargetAudience[]).map((a) => (
                        <option key={a} value={a}>
                          {AUDIENCE_LABELS[a]}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Start Date *</label>
                    <Input
                      type="date"
                      value={editForm.startDate}
                      onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">End Date</label>
                    <Input
                      type="date"
                      value={editForm.endDate}
                      onChange={(e) => setEditForm({ ...editForm, endDate: e.target.value })}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#53565A]">
                  <input
                    type="checkbox"
                    checked={editForm.isAllDay}
                    onChange={(e) => setEditForm({ ...editForm, isAllDay: e.target.checked })}
                  />
                  Multi-Day / All-Day Event
                </label>
                {!editForm.isAllDay && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#53565A] mb-1">Start Time</label>
                      <Input
                        type="time"
                        value={editForm.startTime}
                        onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-[#53565A] mb-1">End Time</label>
                      <Input
                        type="time"
                        value={editForm.endTime}
                        onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                      />
                    </div>
                  </div>
                )}
                <div>
                  <label className="block font-semibold text-[#53565A] mb-1">Venue Name *</label>
                  <Input
                    value={editForm.venueName}
                    onChange={(e) => setEditForm({ ...editForm, venueName: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#53565A] mb-1">Venue Address</label>
                  <Input
                    value={editForm.venueAddress}
                    onChange={(e) => setEditForm({ ...editForm, venueAddress: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">Topic / Module</label>
                    <Input
                      value={editForm.topicOrModuleTitle}
                      onChange={(e) =>
                        setEditForm({ ...editForm, topicOrModuleTitle: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#53565A] mb-1">
                      Speaker / Facilitator
                    </label>
                    <Input
                      value={editForm.speakerOrFacilitator}
                      onChange={(e) =>
                        setEditForm({ ...editForm, speakerOrFacilitator: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#53565A] mb-1">Description</label>
                  <textarea
                    rows={3}
                    value={editForm.description}
                    onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-xs text-[#53565A]"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsEditingEvent(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary" size="sm">
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-5 p-6">
                {/* Date, Venue & Links */}
                <div className="space-y-2.5 rounded-2xl border border-gray-100 bg-[#FAFAF8] p-4 text-xs text-[#53565A]">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 shrink-0 text-[#CB333B]" />
                    <span className="font-semibold">
                      {format(parseISO(selectedEvent.startDatetime), 'EEEE, MMMM d, yyyy')}
                    </span>
                    {!selectedEvent.isAllDay && (
                      <span>• {format(parseISO(selectedEvent.startDatetime), 'h:mm a')}</span>
                    )}
                    {selectedEvent.isAllDay && (
                      <EntityTagButton
                        variant="yellow"
                        target={{
                          kind: 'info',
                          category: 'schedule format',
                          title: 'Multi-Day / All-Day Event',
                          subtitle: selectedEvent.title,
                          summary: `${selectedEvent.startDatetime.slice(0, 10)} to ${(selectedEvent.endDatetime || selectedEvent.startDatetime).slice(0, 10)}`,
                        }}
                      >
                        Multi-Day / All-Day
                      </EntityTagButton>
                    )}
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
                    <div>
                      <p className="font-semibold">{selectedEvent.venueName}</p>
                      {selectedEvent.venueAddress && (
                        <p className="text-[#53565A]/75">{selectedEvent.venueAddress}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <EntityTagButton
                      variant="slate"
                      target={{
                        kind: 'info',
                        category: 'target audience',
                        title: AUDIENCE_LABELS[selectedEvent.targetAudience],
                        subtitle: selectedEvent.title,
                        summary: `Designated audience scope for ${selectedEvent.title}.`,
                      }}
                    >
                      {AUDIENCE_LABELS[selectedEvent.targetAudience]}
                    </EntityTagButton>
                    {selectedEvent.recurrence !== 'none' && (
                      <EntityTagButton
                        variant="teal"
                        target={{
                          kind: 'info',
                          category: 'recurrence cadence',
                          title: `Repeats ${selectedEvent.recurrence}`,
                          subtitle: selectedEvent.title,
                          summary: 'Recurring pastoral gathering on the WWME DOP master calendar.',
                        }}
                      >
                        Repeats {selectedEvent.recurrence}
                      </EntityTagButton>
                    )}
                  </div>

                  {/* External Links */}
                  {(() => {
                    const safeMapsUrl = sanitizeGoogleMapsUrl(selectedEvent.mapsUrl);
                    const safeVirtualUrl = !isSelectedEventPast
                      ? sanitizeHttpsUrl(selectedEvent.virtualMeetingUrl)
                      : '';
                    const safeDriveUrl = sanitizeHttpsUrl(selectedEvent.driveFolderUrl);
                    if (!safeMapsUrl && !safeVirtualUrl && !safeDriveUrl) return null;
                    return (
                      <div className="flex flex-wrap gap-3 pt-2">
                        {safeMapsUrl && (
                          <a
                            href={safeMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#CB333B] hover:underline"
                          >
                            Google Maps <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {safeVirtualUrl && (
                          <a
                            href={safeVirtualUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#00A3AD] hover:underline"
                          >
                            <Video className="h-3.5 w-3.5" /> Join Virtual Link
                          </a>
                        )}
                        {safeDriveUrl && (
                          <a
                            href={safeDriveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#53565A] hover:underline"
                          >
                            Drive Materials <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Enrichment Module / Speaker Details */}
                {(selectedEvent.topicOrModuleTitle || selectedEvent.speakerOrFacilitator) && (
                  <div className="rounded-2xl border border-violet-100 bg-violet-50/50 p-4 text-xs">
                    {selectedEvent.topicOrModuleTitle && (
                      <p className="font-semibold text-violet-900">
                        Enrichment Topic: {selectedEvent.topicOrModuleTitle}
                      </p>
                    )}
                    {selectedEvent.speakerOrFacilitator && (
                      <p className="mt-1 text-violet-800">
                        Facilitator / Speaker: <strong>{selectedEvent.speakerOrFacilitator}</strong>
                      </p>
                    )}
                  </div>
                )}

                {selectedEvent.description && (
                  <p className="text-sm leading-relaxed text-[#53565A]/90">
                    {selectedEvent.description}
                  </p>
                )}

                {/* Linked Weekend Pop-up (never changes view) */}
                {selectedEvent.linkedWeekendId && (
                  <button
                    type="button"
                    onClick={() => setLinkedWeekendModalId(selectedEvent.linkedWeekendId!)}
                    className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#CB333B]/30 bg-[#CB333B]/5 px-4 py-3 text-xs font-semibold text-[#CB333B] hover:bg-[#CB333B]/10"
                  >
                    <span>Linked Weekend Details, Team &amp; Roster</span>
                    <span>View Weekend Pop-up →</span>
                  </button>
                )}

                {/* RSVP Section — strictly ONLY for future events */}
                {!isSelectedEventPast && (
                  <div className="space-y-2.5 rounded-2xl border border-gray-100 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
                        Your RSVP ({activeProfile.coupleNickname})
                      </p>
                      <EntityTagButton
                        variant="teal"
                        showChevron
                        target={{
                          kind: 'info',
                          category: 'event rsvps',
                          title: `${
                            rsvps.filter(
                              (r) => r.eventId === selectedEvent.id && r.status === 'attending'
                            ).length
                          } Attending`,
                          subtitle: selectedEvent.title,
                          facts: rsvps
                            .filter((r) => r.eventId === selectedEvent.id)
                            .map((r) => ({
                              label: r.status,
                              value: r.coupleOrPriestName,
                            })),
                        }}
                      >
                        {
                          rsvps.filter(
                            (r) => r.eventId === selectedEvent.id && r.status === 'attending'
                          ).length
                        }{' '}
                        Attending
                      </EntityTagButton>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {(['attending', 'tentative', 'declined'] as const).map((st) => {
                        const myRsvp = rsvps.find(
                          (r) =>
                            r.eventId === selectedEvent.id && r.profileId === activeProfile.id
                        );
                        const active = myRsvp?.status === st;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() =>
                              upsertEventRsvp({
                                eventId: selectedEvent.id,
                                profileId: activeProfile.id,
                                coupleOrPriestName: activeProfile.coupleNickname,
                                status: st,
                                headcount: activeProfile.priestTitle ? 1 : 2,
                              })
                            }
                            className={cn(
                              'min-h-[38px] cursor-pointer rounded-full border text-xs font-medium capitalize transition-colors',
                              active
                                ? st === 'attending'
                                  ? 'border-[#00A3AD] bg-[#00A3AD] text-white'
                                  : st === 'tentative'
                                  ? 'border-[#F0B323] bg-[#F0B323] text-slate-900'
                                  : 'border-[#CB333B] bg-[#CB333B] text-white'
                                : 'border-gray-200 bg-white text-[#53565A] hover:bg-[#FAFAF8]'
                            )}
                          >
                            {st === 'declined' ? 'Regrets' : st}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Service Role Assignments (shown for future events, or read-only for past events if any exist) */}
                {(!isSelectedEventPast ||
                  roleAssignments.some((r) => r.eventId === selectedEvent.id)) && (
                  <div className="space-y-2.5 rounded-2xl border border-gray-100 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#53565A]">
                      Service Role Assignments
                    </p>
                    <div className="space-y-2">
                      {roleAssignments
                        .filter((r) => r.eventId === selectedEvent.id)
                        .map((r) => (
                          <div
                            key={r.id}
                            className="flex items-center justify-between rounded-xl bg-[#FAFAF8] px-3 py-2 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-[#53565A]">{r.roleName}</p>
                              <p className="text-[#53565A]/75">{r.assignedName}</p>
                            </div>
                            <EntityTagButton
                              variant="emerald"
                              target={{
                                kind: 'profile',
                                displayName: r.assignedName,
                                fallbackSubtitle: `${r.roleName} • ${r.status}`,
                              }}
                            >
                              {r.status}
                            </EntityTagButton>
                          </div>
                        ))}
                    </div>
                    {canEdit && !isSelectedEventPast && (
                      <form
                        onSubmit={handleAddRole}
                        className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-3"
                      >
                        <Input
                          placeholder="Role (e.g. Emcee)"
                          value={newRoleName}
                          onChange={(e) => setNewRoleName(e.target.value)}
                        />
                        <Input
                          placeholder="Assigned Couple / Priest"
                          value={newRoleAssignee}
                          onChange={(e) => setNewRoleAssignee(e.target.value)}
                        />
                        <Button type="submit" size="sm" variant="outline">
                          Assign Role
                        </Button>
                      </form>
                    )}
                  </div>
                )}

                {/* Calendar Sync & Messenger Announcement Bridge — future events only */}
                {!isSelectedEventPast && (
                  <div className="space-y-2.5 pt-1">
                    <AddToCalendarButton
                      variant="default"
                      className="w-full"
                      event={{
                        id: selectedEvent.id,
                        title: selectedEvent.title,
                        startDatetime: selectedEvent.startDatetime,
                        endDatetime: selectedEvent.endDatetime,
                        isAllDay: selectedEvent.isAllDay,
                        venueName: selectedEvent.venueName,
                        venueAddress: selectedEvent.venueAddress,
                        description: selectedEvent.description,
                      }}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => downloadEventICS(selectedEvent)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export .ICS
                      </Button>
                      <a
                        href={getGoogleCalendarUrl(selectedEvent)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-gray-200 bg-[#FAFAF8] px-3.5 text-xs font-medium text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                      >
                        <CalendarPlus className="h-3.5 w-3.5" />
                        Google Calendar
                      </a>
                    </div>
                    <Button
                      variant="gold"
                      size="lg"
                      className="w-full"
                      onClick={() => handleCopyAnnouncement(selectedEvent)}
                    >
                      {copiedBroadcast ? (
                        <Check className="h-4 w-4" />
                      ) : (
                        <MessageSquareShare className="h-4 w-4" />
                      )}
                      {copiedBroadcast
                        ? 'Copied Formatted Announcement for Messenger!'
                        : 'Draft Messenger Announcement (Copy)'}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <WeekendDetailModal
        weekendId={linkedWeekendModalId}
        canEdit={checkEdit('weekends')}
        onClose={() => setLinkedWeekendModalId(null)}
      />

      {/* ==================================================================== */}
      {/* SCHEDULE NEW EVENT MODAL                                             */}
      {/* ==================================================================== */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-event-title"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-3 sm:p-4 backdrop-blur-xs"
        >
          <Card className="max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-2xl overflow-y-auto overflow-x-clip overscroll-contain shadow-2xl" accentStrip="red">
            <CardHeader className="flex-row items-start justify-between gap-3">
              <div className="min-w-0">
                <CardTitle id="create-event-title">Schedule New Community / Diocesan Event</CardTitle>
                <CardDescription>Publish to the WWME Philippines Web Portal master calendar</CardDescription>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreateModal(false)}
                className="shrink-0 cursor-pointer rounded-full p-1.5 text-[#53565A]/70 hover:bg-[#F5F5F3]"
              >
                <X className="h-5 w-5" />
              </button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateEvent} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Event Title</label>
                  <Input
                    required
                    placeholder="e.g. DOP Community Enrichment: Gifted to Give"
                    value={formState.title}
                    onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Event Category</label>
                  <Select
                    value={formState.eventType}
                    onChange={(e) => setFormState({ ...formState, eventType: e.target.value as EventType })}
                  >
                    {(Object.keys(EVENT_TAXONOMY) as EventType[]).map((typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {EVENT_TAXONOMY[typeKey].label}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Recurrence</label>
                  <Select
                    value={formState.recurrence}
                    onChange={(e) => setFormState({ ...formState, recurrence: e.target.value as RecurrenceOption })}
                  >
                    <option value="none">Does Not Repeat</option>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                  </Select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Start Date</label>
                  <Input
                    type="date"
                    required
                    value={formState.startDate}
                    onChange={(e) => setFormState({ ...formState, startDate: e.target.value, endDate: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">End Date</label>
                  <Input
                    type="date"
                    required
                    value={formState.endDate}
                    onChange={(e) => setFormState({ ...formState, endDate: e.target.value })}
                  />
                </div>

                {!formState.isAllDay && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">Start Time</label>
                      <Input
                        type="time"
                        value={formState.startTime}
                        onChange={(e) => setFormState({ ...formState, startTime: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">End Time</label>
                      <Input
                        type="time"
                        value={formState.endTime}
                        onChange={(e) => setFormState({ ...formState, endTime: e.target.value })}
                      />
                    </div>
                  </>
                )}

                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id="all-day-toggle"
                    type="checkbox"
                    checked={formState.isAllDay}
                    onChange={(e) => setFormState({ ...formState, isAllDay: e.target.checked })}
                    className="h-4 w-4 accent-[#CB333B]"
                  />
                  <label htmlFor="all-day-toggle" className="text-xs font-medium text-[#53565A]">
                    All-Day / Multi-Day Event (Weekends, Conventions, Family Day)
                  </label>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Venue / Location</label>
                  <Input
                    required
                    placeholder="Parish hall, retreat house, or Online"
                    value={formState.venueName}
                    onChange={(e) => setFormState({ ...formState, venueName: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Target Audience</label>
                  <Select
                    value={formState.targetAudience}
                    onChange={(e) => setFormState({ ...formState, targetAudience: e.target.value as TargetAudience })}
                  >
                    <option value="board_only">Board Only</option>
                    <option value="teams_only">Presenting Teams Only</option>
                    <option value="community_wide">Encountered Community</option>
                    <option value="open_to_all">Open to Parish Couples</option>
                  </Select>
                </div>

                {(formState.eventType === 'enrichment_session' || formState.eventType === 'deeper_weekend') && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">Module / Topic Title</label>
                      <Input
                        placeholder="e.g. Gifted to Give (LCDJ Module 4)"
                        value={formState.topicOrModuleTitle}
                        onChange={(e) => setFormState({ ...formState, topicOrModuleTitle: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">Facilitator / Speaker</label>
                      <Input
                        placeholder="Presenting couple or priest"
                        value={formState.speakerOrFacilitator}
                        onChange={(e) => setFormState({ ...formState, speakerOrFacilitator: e.target.value })}
                      />
                    </div>
                  </>
                )}

                {formState.eventType === 'original_weekend' && (
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">Link to Weekend Batch</label>
                    <Select
                      value={formState.linkedWeekendId}
                      onChange={(e) => setFormState({ ...formState, linkedWeekendId: e.target.value })}
                    >
                      <option value="">Select Weekend Batch...</option>
                      {[...weekends]
                        .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            {formatWeekendName(w.startDate)} — {w.venueName}
                          </option>
                        ))}
                    </Select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Google Maps / Virtual Link</label>
                  <Input
                    placeholder="https://maps.google.com/... or Meet link"
                    value={formState.mapsUrl}
                    onChange={(e) => setFormState({ ...formState, mapsUrl: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Google Drive Folder / Slides Link</label>
                  <Input
                    placeholder="https://drive.google.com/..."
                    value={formState.driveFolderUrl}
                    onChange={(e) => setFormState({ ...formState, driveFolderUrl: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#53565A]">Description & Notes</label>
                  <Textarea
                    rows={3}
                    placeholder="Agenda highlights, attire, or preparation instructions..."
                    value={formState.description}
                    onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
                  <Button variant="outline" onClick={() => setShowCreateModal(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="primary">
                    <Copy className="hidden" />
                    Publish to Calendar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
