import type {
  CandidatePalancaManifest,
  CandidatePrayerCouple,
  PreWeekendTask,
  PreWeekendTrack,
  TaskUrgency,
} from '@/types/communio';

export interface TrackConfig {
  id: PreWeekendTrack;
  number: number;
  title: string;
  subtitle: string;
  accent: 'red' | 'yellow' | 'teal' | 'orange';
}

export const PRE_WEEKEND_TRACKS: TrackConfig[] = [
  {
    id: 'candidate_intake',
    number: 1,
    title: 'Track 1: Candidate Sponsoring, Welcome & Registration',
    subtitle: 'Candidate journey follow-up, nicknames, dietary/mobility notes, and sponsor care',
    accent: 'red',
  },
  {
    id: 'financial_management',
    number: 2,
    title: 'Track 2: Financial Management & Reservation Fees',
    subtitle: '₱2,000 reservation deposits, hotel disbursements, and discreet ZET subsidy approval',
    accent: 'yellow',
  },
  {
    id: 'team_formation',
    number: 3,
    title: 'Track 3: Presenting & Service Team Alignment',
    subtitle: '1st/2nd/3rd Setters, Priest, AO2019 workshopping, and commissioning recollection',
    accent: 'red',
  },
  {
    id: 'prayer_vigil_palanca',
    number: 4,
    title: 'Track 4: Spiritual Powerhouse (Prayer Vigil & Love Letters)',
    subtitle: '1-to-1 Prayer Couple matching, 24-hour vigil timetable, and secret Palanca bundles',
    accent: 'teal',
  },
  {
    id: 'venue_safeguarding',
    number: 5,
    title: 'Track 5: Retreat House Arrangements & Safe Environment Reviews',
    subtitle: 'Venue contracts, mobility-matched rooming, and Vatican/Asian Secretariat safety review',
    accent: 'teal',
  },
  {
    id: 'collateral_supplies',
    number: 6,
    title: 'Track 6: Paraphernalia, Printing & Weekend Materials',
    subtitle: 'Large-nickname WWME nametags, talk worksheets, song sheets, and sacristy checklist',
    accent: 'yellow',
  },
  {
    id: 'countdown_dispatch',
    number: 7,
    title: 'Track 7: Final 48-Hour Countdown & Weekend Welcome',
    subtitle: 'Sponsor confirmation calls and Friday Morning Advance Party hall/audio setup',
    accent: 'orange',
  },
];

export const SEED_PRE_WEEKEND_TASKS: PreWeekendTask[] = [];

export const SEED_PALANCA_MANIFESTS: CandidatePalancaManifest[] = [];

export const SEED_PRAYER_COUPLES: CandidatePrayerCouple[] = [];

/**
 * Deterministic T-minus countdown calculator (safe for Next.js 16 SSR prerendering).
 */
export function computeTMinusDays(startDateStr: string, referenceDateStr = '2026-11-27'): number {
  const [sy, sm, sd] = startDateStr.split('-').map(Number);
  const [ry, rm, rd] = referenceDateStr.split('-').map(Number);
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const refUtc = Date.UTC(ry, rm - 1, rd);
  return Math.round((startUtc - refUtc) / (1000 * 60 * 60 * 24));
}

export function evaluateDynamicUrgency(task: PreWeekendTask, daysRemaining: number): TaskUrgency {
  if (task.status === 'completed') return 'normal';
  if (daysRemaining < task.targetTMinusDays) return 'overdue';
  if (daysRemaining === task.targetTMinusDays || task.urgency === 'critical') return 'critical';
  if (daysRemaining - task.targetTMinusDays <= 3) return 'warning';
  return task.urgency;
}

export function buildTaskReminderMessage(
  task: PreWeekendTask,
  weekendName: string,
  daysRemaining: number
): string {
  return [
    `❤️💛 **WWME Pre-Weekend Reminder — ${weekendName}**`,
    `⏱️ **T-${Math.max(0, daysRemaining)} Days Remaining**`,
    '',
    `Dearest **${task.assignedCoupleName}**,`,
    `Friendly reminder for our upcoming **${weekendName}** preparation:`,
    '',
    `📋 **Task:** ${task.title}`,
    `🎯 **Target Milestone:** T-${task.targetTMinusDays} Days`,
    task.notes ? `📝 **Note:** ${task.notes}` : '',
    '',
    `Thank you for your generous service! Kindly update the status on the **WWME Philippines Web Portal** once completed. 🙏💍✝️`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildSponsorPalancaPing(params: {
  sponsorName: string;
  candidateName: string;
  weekendName: string;
  daysRemaining: number;
  missingSponsorLetter: boolean;
  familyLettersCount: number;
}): string {
  const missingItems: string[] = [];
  if (params.missingSponsorLetter) missingItems.push('• Sponsor Couple Love Letter');
  if (params.familyLettersCount === 0) missingItems.push('• Secret Family / Children Love Letters');

  return [
    `💌🙏 Dearest **${params.sponsorName}**,`,
    '',
    `We are now **T-${Math.max(0, params.daysRemaining)} days** away from **${params.weekendName}**! ✨`,
    `Checking in on the Palanca Love Letter bundle for your sponsored couple **${params.candidateName}**.`,
    '',
    `We are still awaiting:`,
    ...missingItems,
    '',
    `Let's make sure ${params.candidateName} feel deeply loved and surprised on the weekend! Please reply here or drop off the letters with our Coordinating Couple. Thank you so much! ❤️💛💍`,
  ].join('\n');
}
