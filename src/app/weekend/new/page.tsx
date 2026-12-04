'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  MapPin,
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
  Input,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  WEEKEND_MODE_META,
  createDefault3ReSessions,
  generateModeSchedule,
} from '@/lib/weekend-modes';
import { cn, formatWeekendName } from '@/lib/utils';
import { VenueSelect } from '@/components/weekend/VenueSelect';
import type { ThreeReSession, WeekendMode } from '@/types/communio';

const ORDERED_MODES: WeekendMode[] = [
  'live_in_3day',
  'live_in_2day',
  'live_in_weekday',
  'live_out',
  'format_3re',
  'virtual_online',
];

export default function NewMultiModeWeekendPage() {
  const router = useRouter();
  const createMultiModeWeekend = useCommunioStore((s) => s.createMultiModeWeekend);

  const [mode, setMode] = useState<WeekendMode>('live_in_3day');
  const [startDate, setStartDate] = useState('2027-05-07');
  const [endDate, setEndDate] = useState('2027-05-09');
  const [venueName, setVenueName] = useState('San Carlos Pastoral Formation Complex');
  const [venueAddress, setVenueAddress] = useState('EDSA, Guadalupe Viejo, Makati City');
  const [roomCount, setRoomCount] = useState('24');
  const [parkingCapacity, setParkingCapacity] = useState('40 vehicles (Parish Compound)');
  const [curfewTime, setCurfewTime] = useState('21:00');
  const [extendedDialogueMinutes, setExtendedDialogueMinutes] = useState<75 | 90>(90);
  const [virtualMeetingUrl, setVirtualMeetingUrl] = useState('https://zoom.us/j/98412345678');
  const [virtualMeetingId, setVirtualMeetingId] = useState('984 1234 5678');
  const [virtualPasscode, setVirtualPasscode] = useState('WWME-DOP');
  const [techHostCouple, setTechHostCouple] = useState('Eric❤️Judy Saclamitao');
  const [sessionDates, setSessionDates] = useState<ThreeReSession[]>(() =>
    createDefault3ReSessions('2027-05-07')
  );
  const [notes, setNotes] = useState('');

  const meta = WEEKEND_MODE_META[mode];

  const handleModeChange = (nextMode: WeekendMode) => {
    setMode(nextMode);
    if (nextMode === 'live_in_2day') {
      setStartDate('2027-05-08');
      setEndDate('2027-05-09');
    } else if (nextMode === 'live_in_weekday') {
      setStartDate('2027-05-11');
      setEndDate('2027-05-13');
    } else if (nextMode === 'format_3re') {
      const defaults = createDefault3ReSessions(startDate);
      setSessionDates(defaults);
      setEndDate(defaults[5]?.date ?? endDate);
      if (venueName === 'San Carlos Pastoral Formation Complex') {
        setVenueName("St. Andrew's Cathedral Parish Hall");
        setVenueAddress('Quirino Ave., La Huerta, Parañaque City');
      }
    } else if (nextMode === 'live_out') {
      if (venueName === 'San Carlos Pastoral Formation Complex') {
        setVenueName("St. Andrew's Cathedral Parish Hall");
        setVenueAddress('Quirino Ave., La Huerta, Parañaque City');
      }
    } else if (nextMode === 'virtual_online') {
      setStartDate('2027-05-07');
      setEndDate('2027-05-09');
    }
  };

  const handleUpdateSession = (
    idx: number,
    field: keyof ThreeReSession,
    value: string
  ) => {
    setSessionDates((prev) => {
      const next = prev.map((s, i) => (i === idx ? { ...s, [field]: value } : s));
      if (idx === 0 && field === 'date' && value) {
        setStartDate(value);
      }
      if (idx === next.length - 1 && field === 'date' && value) {
        setEndDate(value);
      }
      return next;
    });
  };

  const schedulePreview = useMemo(
    () => generateModeSchedule('preview', mode, extendedDialogueMinutes),
    [mode, extendedDialogueMinutes]
  );

  const previewWeekendCode = formatWeekendName(
    mode === 'format_3re' ? sessionDates[0]?.date || startDate : startDate
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveStart =
      mode === 'format_3re' ? sessionDates[0]?.date || startDate : startDate;
    const effectiveEnd =
      mode === 'format_3re'
        ? sessionDates[sessionDates.length - 1]?.date || endDate
        : endDate;

    createMultiModeWeekend({
      mode,
      startDate: effectiveStart,
      endDate: effectiveEnd,
      venueName: meta.isVirtual
        ? 'Virtual Online Room (Zoom / Google Meet)'
        : venueName.trim() || 'Diocesan Venue TBA',
      venueAddress: meta.isVirtual
        ? virtualMeetingUrl.trim() || 'Online Video Conference'
        : venueAddress.trim() || 'Diocese of Parañaque',
      roomCount: meta.requiresLodging ? Math.max(1, Number(roomCount) || 20) : undefined,
      parkingCapacity:
        mode === 'live_out' || mode === 'format_3re'
          ? parkingCapacity.trim() || undefined
          : undefined,
      curfewTime: mode === 'live_out' ? curfewTime || undefined : undefined,
      extendedDialogueMinutes: meta.supportsShortenedDialogue
        ? extendedDialogueMinutes
        : 90,
      virtualMeetingUrl: meta.isVirtual ? virtualMeetingUrl.trim() || undefined : undefined,
      virtualMeetingId: meta.isVirtual ? virtualMeetingId.trim() || undefined : undefined,
      virtualPasscode: meta.isVirtual ? virtualPasscode.trim() || undefined : undefined,
      techHostCouple: meta.isVirtual ? techHostCouple.trim() || undefined : undefined,
      sessionDates: mode === 'format_3re' ? sessionDates : undefined,
      notes: notes.trim() || undefined,
    });

    router.push('/weekend');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/weekend"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#007a82] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Pillar 1: The Weekend
          </Link>
          <h1 className="mt-1 font-heading text-xl font-semibold tracking-tight text-[#53565A] sm:text-2xl">
            Plan a New Weekend — 6-Mode Schedule Builder
          </h1>
          <p className="text-xs text-[#53565A]/80 sm:text-sm">
            Automatically prepares the AO2019 / 3RE / Virtual Weekend Program, venue arrangements, and closing Salubong gathering.
          </p>
        </div>
        <EntityTagButton
          variant={meta.isVirtual ? 'teal' : 'red'}
          size="sm"
          className="self-start"
          target={{
            kind: 'info',
            title: meta.label,
            category: 'Selected Conducted Mode',
            accentStrip: 'red',
            summary: meta.shortDescription,
            facts: [
              { label: 'Schedule', value: meta.scheduleSummary },
              {
                label: 'Lodging',
                value: meta.requiresLodging ? 'Overnight Residential' : 'Non-Residential',
              },
            ],
          }}
        >
          {meta.badgeLabel}
        </EntityTagButton>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Step 1: Mode Selector Grid */}
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-[#CB333B]" />
              1. Select Conducted Mode
            </CardTitle>
            <CardDescription>
              Choose how this Weekend experience will be conducted. Rooming, venue, dialogue timers, and Salubong adapt automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ORDERED_MODES.map((m) => {
              const item = WEEKEND_MODE_META[m];
              const selected = mode === m;
              return (
                <div
                  key={m}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleModeChange(m)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleModeChange(m);
                    }
                  }}
                  className={cn(
                    'flex cursor-pointer flex-col items-start rounded-2xl border p-4 text-left transition-all',
                    selected
                      ? 'border-[#CB333B] bg-[#CB333B]/[0.05] ring-2 ring-[#CB333B]/25 shadow-xs'
                      : 'border-gray-200 bg-white hover:border-[#00A3AD]/50 hover:bg-[#FAFAF8]'
                  )}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xl" aria-hidden="true">
                      {item.icon}
                    </span>
                    {selected && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#CB333B]" />
                    )}
                  </div>
                  <p className="mt-2 font-heading text-sm font-semibold text-[#53565A]">
                    {item.label}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-[#007a82]">
                    {item.scheduleSummary}
                  </p>
                  <p className="mt-1.5 text-xs text-[#53565A]/75 leading-relaxed line-clamp-2">
                    {item.shortDescription}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <EntityTagButton
                      variant={item.requiresLodging ? 'emerald' : 'slate'}
                      target={{
                        kind: 'info',
                        title: `${item.label} — Lodging Policy`,
                        category: 'Weekend Format & Lodging',
                        accentStrip: 'teal',
                        summary: item.requiresLodging
                          ? 'Includes overnight rooming, hotel rooming list export, and room key issuance.'
                          : 'Non-residential format — couples sleep at home; overnight rooming is disabled.',
                      }}
                    >
                      {item.requiresLodging ? 'Overnight Lodging' : 'No Lodging'}
                    </EntityTagButton>
                    {item.supportsShortenedDialogue && (
                      <EntityTagButton
                        variant="amber"
                        target={{
                          kind: 'info',
                          title: 'Flexible Dialogue Duration (75 or 90 mins)',
                          category: item.label,
                          accentStrip: 'yellow',
                          summary:
                            'Supports both the canonical 90/90-minute dialogue and a 75/75-minute shortened schedule for evening curfews.',
                        }}
                      >
                        75/75 or 90/90 Dialogue
                      </EntityTagButton>
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* Step 2: Mode-Adaptive Details */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card accentStrip="teal" className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {meta.isVirtual ? (
                  <Video className="h-4 w-4 text-blue-600" />
                ) : meta.requiresLodging ? (
                  <Home className="h-4 w-4 text-emerald-600" />
                ) : (
                  <MapPin className="h-4 w-4 text-amber-600" />
                )}
                2. {meta.label} — Schedule &amp; Venue Details
              </CardTitle>
              <CardDescription>
                Canonical Code Preview: <strong className="text-[#CB333B]">{previewWeekendCode}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Dates for non-3RE modes */}
              {mode !== 'format_3re' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                      Start Date
                    </label>
                    <Input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                      End / Concluding Date
                    </label>
                    <Input
                      type="date"
                      required
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>
              )}

              {/* Physical Venue Menu & Fields (Hidden for Virtual) */}
              {meta.requiresPhysicalVenue && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                      Weekend Venue Menu (★ = Recommended for {meta.label})
                    </label>
                    <VenueSelect
                      value={venueName}
                      mode={mode}
                      onSelectVenue={(v) => {
                        if (!v) return;
                        setVenueName(v.name);
                        setVenueAddress(v.address);
                        if (v.defaultRoomCount) {
                          setRoomCount(String(v.defaultRoomCount));
                        }
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        {meta.requiresLodging ? 'Retreat House Name' : 'Parish Hall / Venue Name'}
                      </label>
                      <Input
                        required
                        value={venueName}
                        onChange={(e) => setVenueName(e.target.value)}
                        placeholder={
                          meta.requiresLodging
                            ? 'e.g., Oasis of Prayer - Retreat House'
                            : "e.g., St. Andrew's Cathedral Parish Hall"
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Venue Address
                      </label>
                      <Input
                        required
                        value={venueAddress}
                        onChange={(e) => setVenueAddress(e.target.value)}
                        placeholder="Complete street, barangay, city"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Live-In Specific: Overnight Room Capacity */}
              {meta.requiresLodging && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold text-emerald-900">
                    🏡 Residential Lodging Enabled
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-emerald-950">
                        Reserved Overnight Rooms
                      </label>
                      <Input
                        type="number"
                        min={1}
                        max={100}
                        value={roomCount}
                        onChange={(e) => setRoomCount(e.target.value)}
                      />
                    </div>
                    <div className="flex items-end pb-1 text-xs text-emerald-900/80">
                      Room assignments, hotel rooming CSV export, and key issuance will be active in Pillar 1.
                    </div>
                  </div>
                </div>
              )}

              {/* Live-Out Specific: Parking, Curfew & Dialogue Duration */}
              {mode === 'live_out' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-amber-950">
                      🚗 Live-Out Commuter Guardrails (No Overnight Rooming)
                    </p>
                    <EntityTagButton
                      variant="yellow"
                      target={{
                        kind: 'info',
                        title: 'Couples Sleep at Home',
                        category: 'Live-Out Guardrail',
                        accentStrip: 'yellow',
                        summary:
                          'Live-Out Weekends run as daytime parish/hall sessions without overnight lodging; commuter parking and curfew timers apply.',
                      }}
                    >
                      Couples Sleep at Home
                    </EntityTagButton>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Parking Capacity / Notes
                      </label>
                      <Input
                        value={parkingCapacity}
                        onChange={(e) => setParkingCapacity(e.target.value)}
                        placeholder="e.g., 40 vehicles inside parish compound"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Venue Evening Curfew Time
                      </label>
                      <Input
                        type="time"
                        value={curfewTime}
                        onChange={(e) => setCurfewTime(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Extended Dialogue Duration Toggle (Live-Out & Virtual) */}
              {meta.supportsShortenedDialogue && (
                <div className="rounded-xl border border-[#00A3AD]/30 bg-[#00A3AD]/[0.05] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#007a82]">
                    Extended Dialogue Duration Allocation
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {([90, 75] as const).map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setExtendedDialogueMinutes(mins)}
                        className={cn(
                          'cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                          extendedDialogueMinutes === mins
                            ? 'bg-[#00A3AD] text-white shadow-2xs'
                            : 'border border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
                        )}
                      >
                        {mins === 90
                          ? '90/90 min (Canonical Standard)'
                          : '75/75 min (Shortened Venue Curfew)'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 3RE 6-Session Date & Time Picker */}
              {mode === 'format_3re' && (
                <div className="rounded-xl border border-purple-200 bg-purple-50/40 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-purple-950 flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-purple-700" />
                        3RE 6-Session Series (2 Consecutive Weekends)
                      </p>
                      <p className="text-[11px] text-purple-900/75">
                        No overnight lodging. Pre-Salubong Enrichment &amp; Salubong are linked to Session 6 (Week 2 Sunday PM).
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const base = sessionDates[0]?.date || startDate;
                        const generated = createDefault3ReSessions(base);
                        setSessionDates(generated);
                        setEndDate(generated[5]?.date ?? endDate);
                      }}
                    >
                      Auto-Fill 2 Weekends
                    </Button>
                  </div>

                  <div className="space-y-2">
                    {sessionDates.map((sess, idx) => (
                      <div
                        key={sess.sessionNumber}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-purple-100 bg-white p-2.5 sm:grid-cols-12 sm:items-center"
                      >
                        <div className="sm:col-span-5">
                          <p className="text-xs font-semibold text-[#53565A]">
                            {sess.label}
                          </p>
                        </div>
                        <div className="sm:col-span-3">
                          <Input
                            type="date"
                            aria-label={`Session ${sess.sessionNumber} Date`}
                            value={sess.date}
                            onChange={(e) => handleUpdateSession(idx, 'date', e.target.value)}
                            className="text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <Input
                            type="time"
                            aria-label={`Session ${sess.sessionNumber} Start`}
                            value={sess.startTime}
                            onChange={(e) => handleUpdateSession(idx, 'startTime', e.target.value)}
                            className="text-xs"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <Input
                            type="time"
                            aria-label={`Session ${sess.sessionNumber} End`}
                            value={sess.endTime}
                            onChange={(e) => handleUpdateSession(idx, 'endTime', e.target.value)}
                            className="text-xs"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Virtual / Online Fields */}
              {meta.isVirtual && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-blue-950">
                      💻 Virtual Experience Credentials &amp; Tech Host
                    </p>
                    <EntityTagButton
                      variant="teal"
                      target={{
                        kind: 'info',
                        title: 'Virtual Video Conference Mode',
                        category: 'No Physical Venue / Lodging',
                        accentStrip: 'teal',
                        summary:
                          'Virtual Weekends run online with off-camera 10/10 dialogue timers and a dedicated Tech Host Couple.',
                      }}
                    >
                      No Physical Venue / Lodging
                    </EntityTagButton>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Video Conference URL (Zoom / Google Meet)
                      </label>
                      <Input
                        required
                        type="url"
                        value={virtualMeetingUrl}
                        onChange={(e) => setVirtualMeetingUrl(e.target.value)}
                        placeholder="https://zoom.us/j/..."
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Meeting ID
                      </label>
                      <Input
                        value={virtualMeetingId}
                        onChange={(e) => setVirtualMeetingId(e.target.value)}
                        placeholder="e.g., 984 1234 5678"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Passcode
                      </label>
                      <Input
                        value={virtualPasscode}
                        onChange={(e) => setVirtualPasscode(e.target.value)}
                        placeholder="e.g., WWME-DOP"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                        Designated Tech Host Couple
                      </label>
                      <Input
                        value={techHostCouple}
                        onChange={(e) => setTechHostCouple(e.target.value)}
                        placeholder="e.g., Eric❤️Judy Saclamitao"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Optional Notes */}
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#53565A]">
                  Coordinator Notes (Optional)
                </label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Special diocesan parish coordination notes, accessibility details, etc."
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button type="submit" variant="primary">
                  <Sparkles className="h-4 w-4" />
                  Create {previewWeekendCode} &amp; Prepare Weekend Program
                </Button>
                <Link
                  href="/weekend"
                  className="text-xs font-semibold text-[#53565A] hover:underline"
                >
                  Cancel
                </Link>
              </div>
            </CardContent>
          </Card>

          {/* Right Column: Live Auto-Generated Weekend Program Preview */}
          <Card accentStrip="yellow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4 text-[#CB333B]" />
                Weekend Program Preview
              </CardTitle>
              <CardDescription>
                {schedulePreview.length} sessions tailored for {meta.label}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {schedulePreview.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 bg-[#FAFAF8] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-[#CB333B]">
                      {item.scheduledTime}
                    </span>
                    <EntityTagButton
                      variant="slate"
                      target={{
                        kind: 'info',
                        title: item.activityTitle,
                        category: `${meta.label} • ${item.talkCode || `Day ${item.dayNumber}`}`,
                        accentStrip: 'red',
                        summary: `Scheduled at ${item.scheduledTime} (${item.dialogueMinutes > 0 ? `${item.dialogueMinutes} min dialogue` : 'Plenary / Liturgy'}).`,
                      }}
                    >
                      {item.talkCode || `Day ${item.dayNumber}`}
                    </EntityTagButton>
                  </div>
                  <p className="mt-1 font-semibold text-[#53565A]">{item.activityTitle}</p>
                  {item.dialogueMinutes > 0 && (
                    <p className="mt-0.5 text-[11px] text-[#007a82]">
                      Dialogue allocation: {item.dialogueMinutes} min
                    </p>
                  )}
                </div>
              ))}

              <div className="rounded-xl border border-[#00A3AD]/25 bg-[#00A3AD]/[0.05] p-3 text-[11px] text-[#53565A]">
                <p className="font-semibold text-[#007a82] flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Closing Program Ready
                </p>
                <p className="mt-1">{meta.closingHeading}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
