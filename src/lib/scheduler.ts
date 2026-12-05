import type { CommunityEvent, EventType } from '@/types/communio';

export interface EventTypeConfig {
  type: EventType;
  label: string;
  shortLabel: string;
  color: string;
  bgTint: string;
  textClass: string;
  filterGroup: 'weekends' | 'enrichments' | 'team_meetings' | 'board_meetings' | 'conventions';
}

export const EVENT_TAXONOMY: Record<EventType, EventTypeConfig> = {
  original_weekend: {
    type: 'original_weekend',
    label: 'Original Weekend',
    shortLabel: 'Weekend',
    color: '#CB333B',
    bgTint: 'bg-[#CB333B]/10 border-[#CB333B]/30',
    textClass: 'text-[#CB333B]',
    filterGroup: 'weekends',
  },
  deeper_weekend: {
    type: 'deeper_weekend',
    label: 'Deeper Weekend',
    shortLabel: 'Deeper Wknd',
    color: '#00A3AD',
    bgTint: 'bg-[#00A3AD]/10 border-[#00A3AD]/30',
    textClass: 'text-[#00777F]',
    filterGroup: 'weekends',
  },
  board_meeting: {
    type: 'board_meeting',
    label: 'Board Meeting',
    shortLabel: 'Board Mtg',
    color: '#53565A',
    bgTint: 'bg-[#53565A]/10 border-[#53565A]/30',
    textClass: 'text-[#53565A]',
    filterGroup: 'board_meetings',
  },
  team_meeting: {
    type: 'team_meeting',
    label: 'Team Meeting',
    shortLabel: 'Team Mtg',
    color: '#3B82F6',
    bgTint: 'bg-blue-50 border-blue-200',
    textClass: 'text-blue-700',
    filterGroup: 'team_meetings',
  },
  enrichment_session: {
    type: 'enrichment_session',
    label: 'Regular Enrichment Session',
    shortLabel: 'Enrichment',
    color: '#8B5CF6',
    bgTint: 'bg-violet-50 border-violet-200',
    textClass: 'text-violet-700',
    filterGroup: 'enrichments',
  },
  team_convention: {
    type: 'team_convention',
    label: 'Team Convention',
    shortLabel: 'Team Conv',
    color: '#F0B323',
    bgTint: 'bg-[#F0B323]/20 border-[#F0B323]/50',
    textClass: 'text-[#7A5800]',
    filterGroup: 'conventions',
  },
  priest_convention: {
    type: 'priest_convention',
    label: 'Priest Convention',
    shortLabel: 'Priest Conv',
    color: '#6366F1',
    bgTint: 'bg-indigo-50 border-indigo-200',
    textClass: 'text-indigo-700',
    filterGroup: 'conventions',
  },
  world_marriage_day: {
    type: 'world_marriage_day',
    label: 'World Marriage Day (WMD)',
    shortLabel: 'WMD',
    color: '#EC4899',
    bgTint: 'bg-pink-50 border-pink-200',
    textClass: 'text-pink-700',
    filterGroup: 'conventions',
  },
  world_priest_day: {
    type: 'world_priest_day',
    label: 'World Priest Day (WPD)',
    shortLabel: 'WPD',
    color: '#6366F1',
    bgTint: 'bg-indigo-50 border-indigo-200',
    textClass: 'text-indigo-700',
    filterGroup: 'conventions',
  },
  anniversary: {
    type: 'anniversary',
    label: 'Chapter Anniversary',
    shortLabel: 'Anniversary',
    color: '#CB333B',
    bgTint: 'bg-[#CB333B]/10 border-[#CB333B]/30',
    textClass: 'text-[#CB333B]',
    filterGroup: 'conventions',
  },
  family_day: {
    type: 'family_day',
    label: 'Family Day',
    shortLabel: 'Family Day',
    color: '#10B981',
    bgTint: 'bg-emerald-50 border-emerald-200',
    textClass: 'text-emerald-700',
    filterGroup: 'conventions',
  },
  other: {
    type: 'other',
    label: 'Community Event',
    shortLabel: 'Community',
    color: '#64748B',
    bgTint: 'bg-slate-100 border-slate-200',
    textClass: 'text-slate-700',
    filterGroup: 'conventions',
  },
};

export const AUDIENCE_LABELS: Record<CommunityEvent['targetAudience'], string> = {
  board_only: 'Board Only',
  teams_only: 'Presenting Teams Only',
  community_wide: 'Encountered Community',
  open_to_all: 'Open to Parish Couples',
};

export interface CalendarEventInput {
  id: string;
  title: string;
  startDatetime: string;
  endDatetime: string;
  isAllDay?: boolean;
  venueName?: string;
  venueAddress?: string;
  description?: string;
}

function normalizeIso(str: string, endOfDay = false): string {
  if (!str) return new Date().toISOString();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return `${str}T${endOfDay ? '17:00:00' : '08:00:00'}+08:00`;
  }
  return str;
}

function toICSDate(isoStr: string, endOfDay = false): string {
  const d = new Date(normalizeIso(isoStr, endOfDay));
  return d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

export function downloadUniversalICS(event: CalendarEventInput, calendarEmail?: string) {
  const location = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WWME Philippines Web Portal//Diocese of Paranaque//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@wwme.ph`,
    `DTSTAMP:${toICSDate(new Date().toISOString())}`,
    `DTSTART:${toICSDate(event.startDatetime)}`,
    `DTEND:${toICSDate(event.endDatetime, true)}`,
    `SUMMARY:${event.title}`,
    location ? `LOCATION:${location}` : '',
    `DESCRIPTION:${(event.description ?? '').replace(/\n/g, '\\n')}`,
    calendarEmail ? `ATTENDEE:mailto:${calendarEmail}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ].filter(Boolean);
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadEventICS(event: CommunityEvent) {
  downloadUniversalICS(event);
}

export function getGoogleCalendarSyncUrl(
  event: CalendarEventInput,
  calendarEmail?: string
): string {
  const start = toICSDate(event.startDatetime);
  const end = toICSDate(event.endDatetime, true);
  const location = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${start}/${end}`,
    details: event.description ?? '',
    location,
  });
  if (calendarEmail?.trim()) {
    params.set('authuser', calendarEmail.trim());
  }
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function getOutlookCalendarSyncUrl(
  event: CalendarEventInput,
  calendarEmail?: string
): string {
  const startIso = new Date(normalizeIso(event.startDatetime)).toISOString();
  const endIso = new Date(normalizeIso(event.endDatetime, true)).toISOString();
  const location = [event.venueName, event.venueAddress].filter(Boolean).join(', ');
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: startIso,
    enddt: endIso,
    body: event.description ?? '',
    location,
  });
  if (calendarEmail?.trim()) {
    params.set('login_hint', calendarEmail.trim());
  }
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function getGoogleCalendarUrl(event: CommunityEvent): string {
  return getGoogleCalendarSyncUrl({
    ...event,
    description: `${event.description ?? ''}${
      event.topicOrModuleTitle ? `\nTopic: ${event.topicOrModuleTitle}` : ''
    }`,
  });
}

export function syncEventToPreferredCalendar(
  event: CalendarEventInput,
  provider: 'google' | 'outlook' | 'apple_ics' = 'google',
  calendarEmail?: string
) {
  if (provider === 'apple_ics') {
    downloadUniversalICS(event, calendarEmail);
    return;
  }
  const url =
    provider === 'outlook'
      ? getOutlookCalendarSyncUrl(event, calendarEmail)
      : getGoogleCalendarSyncUrl(event, calendarEmail);
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function buildMessengerAnnouncement(event: CommunityEvent): string {
  const meta = EVENT_TAXONOMY[event.eventType];
  const startDate = new Date(event.startDatetime).toLocaleDateString('en-PH', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const startTime = event.isAllDay
    ? 'All-Day / Multi-Day'
    : new Date(event.startDatetime).toLocaleTimeString('en-PH', {
        hour: 'numeric',
        minute: '2-digit',
      });

  const parts = [
    `❤️💛 **WWME Philippines — ${meta.label.toUpperCase()}**`,
    `✨ **${event.title}**`,
    '',
    `📅 **Date:** ${startDate}`,
    `⏰ **Time:** ${startTime}`,
    `📍 **Venue:** ${event.venueName}${event.venueAddress ? ` (${event.venueAddress})` : ''}`,
  ];

  if (event.topicOrModuleTitle) {
    parts.push(`📖 **Module / Topic:** ${event.topicOrModuleTitle}`);
  }
  if (event.speakerOrFacilitator) {
    parts.push(`🎙️ **Facilitator:** ${event.speakerOrFacilitator}`);
  }
  if (event.mapsUrl) {
    parts.push(`🗺️ **Directions:** ${event.mapsUrl}`);
  }
  if (event.virtualMeetingUrl) {
    parts.push(`💻 **Online Link:** ${event.virtualMeetingUrl}`);
  }
  if (event.description) {
    parts.push('', event.description);
  }
  parts.push(
    '',
    `🙏 Kindly confirm your RSVP on the **WWME Philippines Web Portal**. Live your best life in love! 💍✝️`
  );

  return parts.join('\n');
}
