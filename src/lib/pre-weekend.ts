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
    subtitle: '₱2,000 reservation deposits, hotel disbursements, and discreet ZET subsidy signoff',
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
    title: 'Track 5: Retreat House Logistics & Safe Environment Audits',
    subtitle: 'Venue contracts, mobility-matched rooming, and Vatican/Asian Secretariat safety audit',
    accent: 'teal',
  },
  {
    id: 'collateral_supplies',
    number: 6,
    title: 'Track 6: Paraphernalia, Printing & Collateral Production',
    subtitle: 'Large-nickname WWME nametags, talk worksheets, song sheets, and sacristy audit',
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

export const SEED_PRE_WEEKEND_TASKS: PreWeekendTask[] = [
  {
    id: 'pwt-1',
    weekendId: 'wknd-feb-27',
    track: 'candidate_intake',
    title: 'Verify minimum quorum (12+ couples) & validate candidate dossiers',
    description: 'Confirm formal names, mandatory informal nicknames, dietary restrictions, and mobility flags with Sponsoring Couples.',
    targetTMinusDays: 30,
    assignedPillar: 'pillar_weekend',
    assignedCoupleName: 'Dado & Cory Villanueva',
    assignedCouplePhone: '+63 918 441 9023',
    status: 'in_progress',
    urgency: 'warning',
    notes: 'Currently 6 couples registered; 6 more slots open for parish referrals.',
  },
  {
    id: 'pwt-2',
    weekendId: 'wknd-feb-27',
    track: 'team_formation',
    title: 'Complete AO2019 talk manuscript workshopping & outline verification',
    description: '1st, 2nd, 3rd Setters and Presenting Priest complete AO2019 fidelity review and commissioning recollection.',
    targetTMinusDays: 21,
    assignedPillar: 'pillar_weekend',
    nonPillarRole: 'Presenting Team',
    assignedCoupleName: 'Jonathan & Eden + Msgr. Rolly',
    assignedCouplePhone: '+63 917 512 8841',
    status: 'completed',
    urgency: 'normal',
    completedAt: '2026-11-16',
  },
  {
    id: 'pwt-3',
    weekendId: 'wknd-feb-27',
    track: 'financial_management',
    title: 'Remit Villa Silvina venue deposit & lock preliminary meal headcount',
    description: 'Confirm ₱2,000 reservation deposits, discreet ZET subsidy approvals, and retreat house contract billing.',
    targetTMinusDays: 14,
    assignedPillar: 'pillar_finance',
    assignedCoupleName: 'Rico & Liza Santos',
    assignedCouplePhone: '+63 917 654 3310',
    status: 'completed',
    urgency: 'normal',
    completedAt: '2026-11-22',
  },
  {
    id: 'pwt-4',
    weekendId: 'wknd-feb-27',
    track: 'prayer_vigil_palanca',
    title: 'Publish 24-Hour Prayer Vigil timetable & pair 1-to-1 Prayer Couples',
    description: 'Fill all Friday 7:00 PM to Sunday 3:00 PM slots and send Prayer Couple intercession guidelines.',
    targetTMinusDays: 10,
    assignedPillar: 'pillar_secretariat',
    nonPillarRole: 'Community Volunteers',
    assignedCoupleName: 'Bong & Marites Reyes',
    assignedCouplePhone: '+63 917 992 1408',
    status: 'in_progress',
    urgency: 'warning',
    notes: '2 Saturday vigil slots still open (03:00–06:00 and 15:00–18:00).',
  },
  {
    id: 'pwt-5',
    weekendId: 'wknd-feb-27',
    track: 'prayer_vigil_palanca',
    title: 'Collect secret Sponsor, Family/Children & Prayer Couple Love Letters',
    description: 'Follow up with all Sponsoring Couples to ensure discreet gathering of family/children palanca letters.',
    targetTMinusDays: 7,
    nonPillarRole: 'Sponsoring Couples',
    assignedCoupleName: 'All Assigned Sponsoring Couples',
    status: 'in_progress',
    urgency: 'critical',
    notes: '2 candidate couples (Gelo & Kat, Nando & Josie) still missing family letters!',
  },
  {
    id: 'pwt-6',
    weekendId: 'wknd-feb-27',
    track: 'venue_safeguarding',
    title: 'Complete Retreat Venue Safe-Environment Audit & Master Rooming List',
    description: 'Verify private room locks, emergency exits, corridor lighting, first-aid preparation, and ground-floor mobility rooms.',
    targetTMinusDays: 5,
    assignedPillar: 'safeguarding',
    assignedCoupleName: 'Atty. Noel & Dra. Grace Cruz',
    assignedCouplePhone: '+63 917 770 4092',
    status: 'in_progress',
    urgency: 'warning',
    notes: '4 of 5 Vatican/Asian Secretariat checklist items signed off; awaiting team code signatures.',
  },
  {
    id: 'pwt-7',
    weekendId: 'wknd-feb-27',
    track: 'collateral_supplies',
    title: 'Print WWME Large-Nickname Nametags, Talk Worksheets & Song Sheets',
    description: 'Produce Montserrat Passionate Red/Yellow nametags, Nuts & Bolts sheet, sequential talk packs, and Aldonza/Impossible Dream lyrics.',
    targetTMinusDays: 3,
    assignedPillar: 'pillar_secretariat',
    assignedCoupleName: 'Bong & Marites Reyes',
    assignedCouplePhone: '+63 917 992 1408',
    status: 'pending',
    urgency: 'normal',
  },
  {
    id: 'pwt-8',
    weekendId: 'wknd-feb-27',
    track: 'collateral_supplies',
    title: 'Complete Liturgical & Sacristy Supplies Audit',
    description: 'Verify altar linens, cruets, chalice, paten, unconsecrated hosts, sacramental wine, and Roman Missal.',
    targetTMinusDays: 3,
    nonPillarRole: 'Sacristan Couple',
    assignedCoupleName: 'Jun & Malou Navarro',
    assignedCouplePhone: '+63 917 443 2190',
    status: 'in_progress',
    urgency: 'normal',
  },
  {
    id: 'pwt-9',
    weekendId: 'wknd-feb-27',
    track: 'prayer_vigil_palanca',
    title: 'T-48h Palanca Bundle Gate: Zero Candidates Missing Family Letters',
    description: 'Final audit of bundled love letters per couple; immediate Sponsor escalation for any empty bundle.',
    targetTMinusDays: 2,
    nonPillarRole: 'Sponsoring Couples & CC',
    assignedCoupleName: 'Dado & Cory Villanueva (CC)',
    assignedCouplePhone: '+63 918 441 9023',
    status: 'pending',
    urgency: 'critical',
  },
  {
    id: 'pwt-10',
    weekendId: 'wknd-feb-27',
    track: 'countdown_dispatch',
    title: 'T-24h Outbound Candidate Confirmation Calls (Packing, Call Time & Maps)',
    description: 'Sponsoring Couples confirm Friday 6:30 PM arrival, attire, medications, and Villa Silvina Google Maps pin.',
    targetTMinusDays: 1,
    nonPillarRole: 'Sponsoring Couples',
    assignedCoupleName: 'All Assigned Sponsoring Couples',
    status: 'pending',
    urgency: 'normal',
  },
  {
    id: 'pwt-11',
    weekendId: 'wknd-feb-27',
    track: 'countdown_dispatch',
    title: 'Friday Advance Party Setup (Audio, Room Keys, Altar & Welcome Table)',
    description: 'Test sound system & mic batteries, arrange presentation table, altar, room key rack, and arrival snacks.',
    targetTMinusDays: 0,
    nonPillarRole: 'Coordinating & Logistics Team',
    assignedCoupleName: 'Dado & Cory + Logistics Team',
    assignedCouplePhone: '+63 918 441 9023',
    status: 'pending',
    urgency: 'normal',
  },
];

export const SEED_PALANCA_MANIFESTS: CandidatePalancaManifest[] = [
  { candidateId: 'cand-1', weekendId: 'wknd-feb-27', sponsorLetterReceived: true, familyLettersCount: 6, prayerCoupleLetterReceived: true, lettersBundledAndVerified: true, verifiedBy: 'Dado & Cory' },
  { candidateId: 'cand-2', weekendId: 'wknd-feb-27', sponsorLetterReceived: true, familyLettersCount: 5, prayerCoupleLetterReceived: true, lettersBundledAndVerified: true, verifiedBy: 'Dado & Cory' },
  { candidateId: 'cand-3', weekendId: 'wknd-feb-27', sponsorLetterReceived: true, familyLettersCount: 4, prayerCoupleLetterReceived: true, lettersBundledAndVerified: false },
  { candidateId: 'cand-4', weekendId: 'wknd-feb-27', sponsorLetterReceived: true, familyLettersCount: 0, prayerCoupleLetterReceived: true, lettersBundledAndVerified: false },
  { candidateId: 'cand-5', weekendId: 'wknd-feb-27', sponsorLetterReceived: false, familyLettersCount: 0, prayerCoupleLetterReceived: false, lettersBundledAndVerified: false },
  { candidateId: 'cand-6', weekendId: 'wknd-feb-27', sponsorLetterReceived: true, familyLettersCount: 3, prayerCoupleLetterReceived: true, lettersBundledAndVerified: false },
];

export const SEED_PRAYER_COUPLES: CandidatePrayerCouple[] = [
  { candidateId: 'cand-1', weekendId: 'wknd-feb-27', prayerCoupleName: 'Art & Nida Gonzales', prayerCoupleContact: '+63 917 501 1122', guidelinesSent: true, letterSubmitted: true },
  { candidateId: 'cand-2', weekendId: 'wknd-feb-27', prayerCoupleName: 'Rey & Beth Ocampo', prayerCoupleContact: '+63 917 612 3344', guidelinesSent: true, letterSubmitted: true },
  { candidateId: 'cand-3', weekendId: 'wknd-feb-27', prayerCoupleName: 'Lito & Cora Ramos', prayerCoupleContact: '+63 918 773 8899', guidelinesSent: true, letterSubmitted: true },
  { candidateId: 'cand-4', weekendId: 'wknd-feb-27', prayerCoupleName: 'Ernie & Gina Mercado', prayerCoupleContact: '+63 917 440 2231', guidelinesSent: true, letterSubmitted: true },
  { candidateId: 'cand-5', weekendId: 'wknd-feb-27', prayerCoupleName: 'Benjie & Susan Lim', prayerCoupleContact: '+63 917 889 0041', guidelinesSent: false, letterSubmitted: false },
  { candidateId: 'cand-6', weekendId: 'wknd-feb-27', prayerCoupleName: 'Vic & Marivic Aquino', prayerCoupleContact: '+63 917 319 6670', guidelinesSent: true, letterSubmitted: true },
];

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
