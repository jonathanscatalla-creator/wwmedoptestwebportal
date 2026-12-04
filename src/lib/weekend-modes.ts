import type {
  ScheduleItem,
  ThreeReSession,
  WeekendBatch,
  WeekendMode,
} from '@/types/communio';

export interface WeekendModeMeta {
  mode: WeekendMode;
  icon: string;
  label: string;
  badgeLabel: string;
  shortDescription: string;
  scheduleSummary: string;
  badgeClasses: string;
  requiresLodging: boolean;
  requiresPhysicalVenue: boolean;
  supportsShortenedDialogue: boolean;
  isMultiSession3RE: boolean;
  isVirtual: boolean;
  logisticsTabLabel: string;
  closingHeading: string;
}

export const WEEKEND_MODE_META: Record<WeekendMode, WeekendModeMeta> = {
  live_in_3day: {
    mode: 'live_in_3day',
    icon: '🏡',
    label: 'Live-In (3-Day Residential)',
    badgeLabel: '🏡 Live-In (3-Day Residential)',
    shortDescription: 'Standard residential retreat from Friday PM to Sunday PM with full lodging & 6 meals.',
    scheduleSummary: 'Fri ~7:30 PM – Sun ~5:00 PM',
    badgeClasses: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    requiresLodging: true,
    requiresPhysicalVenue: true,
    supportsShortenedDialogue: false,
    isMultiSession3RE: false,
    isVirtual: false,
    logisticsTabLabel: 'Check-In & Rooming',
    closingHeading: 'Sunday Afternoon Program: Enrichment & Salubong',
  },
  live_in_2day: {
    mode: 'live_in_2day',
    icon: '⏱️',
    label: 'Live-In (2-Day Compressed)',
    badgeLabel: '⏱️ Live-In (2-Day Compressed)',
    shortDescription: 'Compressed Saturday AM to Sunday PM residential experience (Saturday overnight rooming).',
    scheduleSummary: 'Sat ~7:30 AM – Sun ~5:00 PM',
    badgeClasses: 'bg-[#00A3AD]/15 text-[#006b73] border-[#00A3AD]/40',
    requiresLodging: true,
    requiresPhysicalVenue: true,
    supportsShortenedDialogue: false,
    isMultiSession3RE: false,
    isVirtual: false,
    logisticsTabLabel: 'Check-In & Rooming',
    closingHeading: 'Sunday Afternoon Program: Enrichment & Salubong',
  },
  live_in_weekday: {
    mode: 'live_in_weekday',
    icon: '📅',
    label: 'Live-In (Weekday Experience)',
    badgeLabel: '📅 Live-In (Weekday Experience)',
    shortDescription: 'Consecutive weekdays (e.g., Tue PM to Thu PM) ideal for clergy and non-traditional schedules.',
    scheduleSummary: 'Tue ~7:30 PM – Thu ~5:00 PM',
    badgeClasses: 'bg-teal-100 text-teal-900 border-teal-300',
    requiresLodging: true,
    requiresPhysicalVenue: true,
    supportsShortenedDialogue: false,
    isMultiSession3RE: false,
    isVirtual: false,
    logisticsTabLabel: 'Check-In & Rooming',
    closingHeading: 'Concluding Weekday Afternoon: Enrichment & Salubong',
  },
  live_out: {
    mode: 'live_out',
    icon: '🚗',
    label: 'Live-Out (Non-Residential)',
    badgeLabel: '🚗 Live-Out (Non-Residential)',
    shortDescription: 'Day retreat at a parish hall or venue; couples sleep at home. Supports 75/75 min curfew dialogue.',
    scheduleSummary: 'Day Sessions • Couples Sleep at Home',
    badgeClasses: 'bg-amber-100 text-amber-950 border-amber-300',
    requiresLodging: false,
    requiresPhysicalVenue: true,
    supportsShortenedDialogue: true,
    isMultiSession3RE: false,
    isVirtual: false,
    logisticsTabLabel: 'Commuter & Venue Arrangements',
    closingHeading: 'Sunday Afternoon Program: Parish Hall Enrichment & Salubong',
  },
  format_3re: {
    mode: 'format_3re',
    icon: '🔄',
    label: '3RE (6-Session Series)',
    badgeLabel: '🔄 3RE (6-Session Series)',
    shortDescription: 'REnew, REkindle, REstore — 6 sessions spanning 2 consecutive weekends (no overnight lodging).',
    scheduleSummary: '6 Sessions across 2 Consecutive Weekends',
    badgeClasses: 'bg-purple-100 text-purple-900 border-purple-300',
    requiresLodging: false,
    requiresPhysicalVenue: true,
    supportsShortenedDialogue: false,
    isMultiSession3RE: true,
    isVirtual: false,
    logisticsTabLabel: 'Commuter & Venue Arrangements',
    closingHeading: 'Session 6 (Week 2 Sunday): Pre-Salubong Enrichment & Salubong',
  },
  virtual_online: {
    mode: 'virtual_online',
    icon: '💻',
    label: 'Virtual / Online Experience',
    badgeLabel: '💻 Virtual / Online Experience',
    shortDescription: 'Conducted via Zoom/Google Meet with off-camera spousal dialogue timers & digital palanca.',
    scheduleSummary: 'Video Conference • Off-Camera Dialogue',
    badgeClasses: 'bg-blue-100 text-blue-900 border-blue-300',
    requiresLodging: false,
    requiresPhysicalVenue: false,
    supportsShortenedDialogue: true,
    isMultiSession3RE: false,
    isVirtual: true,
    logisticsTabLabel: 'Online Weekend Support',
    closingHeading: 'Virtual Closing Ceremony: Digital Enrichment & Virtual Salubong',
  },
};

export function resolveWeekendMode(weekend?: WeekendBatch | null): WeekendMode {
  if (!weekend) return 'live_in_2day';
  if (weekend.mode) return weekend.mode;
  if (weekend.format === 'Live-in 3-Day') return 'live_in_3day';
  if (weekend.format === 'Non-Live-in') return 'live_out';
  if (weekend.startDate && weekend.endDate) {
    const startMs = new Date(`${weekend.startDate}T00:00:00`).getTime();
    const endMs = new Date(`${weekend.endDate}T00:00:00`).getTime();
    const diffDays = Math.round((endMs - startMs) / (1000 * 60 * 60 * 24));
    if (diffDays >= 2) return 'live_in_3day';
  }
  return 'live_in_2day';
}

export function createDefault3ReSessions(baseStartDate: string): ThreeReSession[] {
  const start = new Date(`${baseStartDate || '2027-05-07'}T00:00:00`);
  const fmt = (offsetDays: number) => {
    const d = new Date(start.getTime() + offsetDays * 86400000);
    return d.toISOString().slice(0, 10);
  };
  return [
    { sessionNumber: 1, label: 'Week 1 — Session 1 (Fri PM)', date: fmt(0), startTime: '18:30', endTime: '21:30' },
    { sessionNumber: 2, label: 'Week 1 — Session 2 (Sat PM)', date: fmt(1), startTime: '13:30', endTime: '17:30' },
    { sessionNumber: 3, label: 'Week 1 — Session 3 (Sun PM)', date: fmt(2), startTime: '13:30', endTime: '17:30' },
    { sessionNumber: 4, label: 'Week 2 — Session 4 (Fri PM)', date: fmt(7), startTime: '18:30', endTime: '21:30' },
    { sessionNumber: 5, label: 'Week 2 — Session 5 (Sat PM)', date: fmt(8), startTime: '13:30', endTime: '17:30' },
    { sessionNumber: 6, label: 'Week 2 — Session 6 (Sun PM + Salubong)', date: fmt(9), startTime: '13:30', endTime: '17:30' },
  ];
}

export function generateModeSchedule(
  weekendId: string,
  mode: WeekendMode,
  extendedDialogueMinutes: 75 | 90 = 90
): ScheduleItem[] {
  const extLabel =
    extendedDialogueMinutes === 75
      ? '75/75 Min Shortened Extended Dialogue (Venue Curfew)'
      : '90/90 Min Extended Dialogue';

  if (mode === 'live_in_2day') {
    return [
      { id: `${weekendId}-s1`, weekendId, dayNumber: 2, talkCode: 'Talk 1', activityTitle: 'Saturday Welcome, Encounter with Self & Reflection', presenterRole: 'set_1', scheduledTime: '07:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 1 },
      { id: `${weekendId}-s2`, weekendId, dayNumber: 2, talkCode: 'Talk 5', activityTitle: 'Listening as a Skill & Feelings Dialogue', presenterRole: 'set_2', scheduledTime: '10:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 2 },
      { id: `${weekendId}-s3`, weekendId, dayNumber: 2, talkCode: 'Talk 7', activityTitle: `Marriage in God's Plan + ${extLabel}`, presenterRole: 'priest', scheduledTime: '14:00', dialogueMinutes: extendedDialogueMinutes, status: 'upcoming', sortOrder: 3 },
      { id: `${weekendId}-s4`, weekendId, dayNumber: 2, talkCode: 'Talk 9', activityTitle: 'The Dialogue Letter & Evening Prayer', presenterRole: 'set_3', scheduledTime: '19:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 4 },
      { id: `${weekendId}-s5`, weekendId, dayNumber: 3, talkCode: 'Talk 11', activityTitle: 'Keeping Our Relationship a Priority', presenterRole: 'set_1', scheduledTime: '13:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 5 },
      { id: `${weekendId}-s6`, weekendId, dayNumber: 3, talkCode: 'Talk 12', activityTitle: 'Sharing the Vision (Co-presented by Set 2 & Set 3)', presenterRole: 'set_2', scheduledTime: '14:15', dialogueMinutes: 0, status: 'upcoming', sortOrder: 6 },
      { id: `${weekendId}-s7`, weekendId, dayNumber: 3, activityTitle: 'Grand Salubong, Closing Mass & Graduation', presenterRole: 'all', scheduledTime: '15:30', dialogueMinutes: 0, status: 'upcoming', sortOrder: 7 },
    ];
  }

  if (mode === 'live_out') {
    return [
      { id: `${weekendId}-lo1`, weekendId, dayNumber: 1, talkCode: 'Talk 1', activityTitle: 'Evening Arrival, Encounter with Self (Sleep at Home)', presenterRole: 'set_1', scheduledTime: '18:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 1 },
      { id: `${weekendId}-lo2`, weekendId, dayNumber: 2, talkCode: 'Talk 5', activityTitle: 'Day Retreat Check-In, Feelings & Listening', presenterRole: 'set_2', scheduledTime: '08:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 2 },
      { id: `${weekendId}-lo3`, weekendId, dayNumber: 2, talkCode: 'Talk 7', activityTitle: `Marriage in God's Plan + ${extLabel}`, presenterRole: 'priest', scheduledTime: '14:00', dialogueMinutes: extendedDialogueMinutes, status: 'upcoming', sortOrder: 3 },
      { id: `${weekendId}-lo4`, weekendId, dayNumber: 2, talkCode: 'Talk 9', activityTitle: 'Curfew Dismissal & Evening Love Letter at Home', presenterRole: 'set_3', scheduledTime: '18:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 4 },
      { id: `${weekendId}-lo5`, weekendId, dayNumber: 3, talkCode: 'Talk 12', activityTitle: 'Talk 11 & Talk 12 (Set 2 & Set 3) + Parish Hall Salubong', presenterRole: 'set_2', scheduledTime: '13:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 5 },
    ];
  }

  if (mode === 'format_3re') {
    return [
      { id: `${weekendId}-3re1`, weekendId, dayNumber: 1, talkCode: 'Session 1', activityTitle: 'Week 1 Fri: Encounter with Self & Vision', presenterRole: 'set_1', scheduledTime: '18:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 1 },
      { id: `${weekendId}-3re2`, weekendId, dayNumber: 1, talkCode: 'Session 2', activityTitle: 'Week 1 Sat: Feelings, Masks & Dialogue Tool', presenterRole: 'set_2', scheduledTime: '13:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 2 },
      { id: `${weekendId}-3re3`, weekendId, dayNumber: 2, talkCode: 'Session 3', activityTitle: 'Week 1 Sun: Listening & Disillusionment', presenterRole: 'priest', scheduledTime: '13:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 3 },
      { id: `${weekendId}-3re4`, weekendId, dayNumber: 2, talkCode: 'Session 4', activityTitle: `Week 2 Fri: God's Plan + ${extLabel}`, presenterRole: 'set_3', scheduledTime: '18:30', dialogueMinutes: extendedDialogueMinutes, status: 'upcoming', sortOrder: 4 },
      { id: `${weekendId}-3re5`, weekendId, dayNumber: 3, talkCode: 'Session 5', activityTitle: 'Week 2 Sat: Sacramental Unity & Continuing Love', presenterRole: 'priest', scheduledTime: '13:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 5 },
      { id: `${weekendId}-3re6`, weekendId, dayNumber: 3, talkCode: 'Session 6', activityTitle: 'Week 2 Sun: Sharing the Vision & Grand Salubong', presenterRole: 'set_2', scheduledTime: '13:30', dialogueMinutes: 0, status: 'upcoming', sortOrder: 6 },
    ];
  }

  if (mode === 'virtual_online') {
    return [
      { id: `${weekendId}-v1`, weekendId, dayNumber: 1, talkCode: 'Talk 1', activityTitle: '[Tech Host Spotlight] Virtual Welcome & Off-Camera 10/10 Setup', presenterRole: 'set_1', scheduledTime: '19:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 1 },
      { id: `${weekendId}-v2`, weekendId, dayNumber: 2, talkCode: 'Talk 5', activityTitle: '[Spotlight] Listening & Off-Camera Spousal Dialogue Timer', presenterRole: 'set_2', scheduledTime: '09:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 2 },
      { id: `${weekendId}-v3`, weekendId, dayNumber: 2, talkCode: 'Talk 7', activityTitle: `[Off-Camera Extended Timer] God's Plan + ${extLabel}`, presenterRole: 'priest', scheduledTime: '14:00', dialogueMinutes: extendedDialogueMinutes, status: 'upcoming', sortOrder: 3 },
      { id: `${weekendId}-v4`, weekendId, dayNumber: 3, talkCode: 'Talk 12', activityTitle: '[Plenary + Digital Palanca] Talk 12 & Virtual Salubong', presenterRole: 'set_2', scheduledTime: '14:00', dialogueMinutes: 0, status: 'upcoming', sortOrder: 4 },
    ];
  }

  // live_in_3day & live_in_weekday default
  return [
    { id: `${weekendId}-3d1`, weekendId, dayNumber: 1, talkCode: 'Talk 1', activityTitle: 'Evening Arrival, Welcome & Encounter with Self', presenterRole: 'set_1', scheduledTime: '19:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 1 },
    { id: `${weekendId}-3d2`, weekendId, dayNumber: 2, talkCode: 'Talk 5', activityTitle: 'Feelings, Listening & 10/10 Dialogue Mastery', presenterRole: 'set_2', scheduledTime: '08:30', dialogueMinutes: 20, status: 'upcoming', sortOrder: 2 },
    { id: `${weekendId}-3d3`, weekendId, dayNumber: 2, talkCode: 'Talk 7', activityTitle: `Marriage in God's Plan + ${extLabel}`, presenterRole: 'priest', scheduledTime: '14:00', dialogueMinutes: extendedDialogueMinutes, status: 'upcoming', sortOrder: 3 },
    { id: `${weekendId}-3d4`, weekendId, dayNumber: 3, talkCode: 'Talk 11', activityTitle: 'Keeping Our Relationship a Priority', presenterRole: 'set_1', scheduledTime: '13:00', dialogueMinutes: 20, status: 'upcoming', sortOrder: 4 },
    { id: `${weekendId}-3d5`, weekendId, dayNumber: 3, talkCode: 'Talk 12', activityTitle: 'Sharing the Vision (Set 2 & Set 3) + Closing Mass & Salubong', presenterRole: 'set_2', scheduledTime: '14:15', dialogueMinutes: 0, status: 'upcoming', sortOrder: 5 },
  ];
}
