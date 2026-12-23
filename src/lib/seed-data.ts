import type {
  BoardActionItem,
  BoardMeeting,
  CandidateCouple,
  EncounteredCouple,
  FormationCandidate,
  LiturgyChecklistItem,
  LoveCircle,
  MessengerTemplate,
  PotluckItem,
  PrayerVigilSlot,
  SafeguardingAuditItem,
  SafeguardingIncident,
  SalubongTask,
  ScheduleItem,
  TicketAssignment,
  TicketCampaign,
  WeekendBatch,
  WeekendLedgerEntry,
  WeekendTeamAssignment,
} from '@/types/communio';
import { MASTER_DIRECTORY_HISTORICAL_WEEKENDS } from '@/lib/master-directory-seed';
import {
  DEFAULT_WEEKEND_VENUE_ADDRESS,
  DEFAULT_WEEKEND_VENUE_MAPS_URL,
  DEFAULT_WEEKEND_VENUE_NAME,
} from '@/lib/venues';

export const SEED_WEEKENDS: WeekendBatch[] = [
  {
    id: 'wknd-feb-27',
    batchNumber: 149,
    theme: 'Love One Another as I Have Loved You',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    venueAddress: DEFAULT_WEEKEND_VENUE_ADDRESS,
    venueMapsUrl: DEFAULT_WEEKEND_VENUE_MAPS_URL,
    startDate: '2027-02-27',
    endDate: '2027-02-28',
    status: 'active',
    driveFolderId: '1DOP_WWME_FEB27_x9K2',
    driveFolderPath: '/WWME_DOP_Drive/Weekends/Feb_2027/',
  },
  {
    id: 'wknd-aug-26',
    batchNumber: 148,
    theme: 'Live Your Best Life in Love',
    venueName: 'St. Joseph Friary / Retreat and Spirituality Center',
    venueAddress: 'Mag-Asawang Ilat, Tagaytay City, Cavite',
    startDate: '2026-08-29',
    endDate: '2026-08-30',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
    classPhotoUrl: '/images/wwme-aug26-class-photo.jpg',
    driveFolderId: '1DOP_WWME_AUG26_a4P9',
    driveFolderPath: '/WWME_DOP_Drive/Weekends/Aug_2026/',
  },
  {
    id: 'wknd-jun-26',
    batchNumber: 147,
    theme: 'Live Your Best Life in Love',
    venueName: 'St. Joseph Friary / Retreat and Spirituality Center',
    venueAddress: 'Mag-Asawang Ilat, Tagaytay City, Cavite',
    startDate: '2026-06-20',
    endDate: '2026-06-21',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-apr-26',
    batchNumber: 146,
    theme: 'Live Your Best Life in Love',
    venueName: 'St. Joseph Friary / Retreat and Spirituality Center',
    venueAddress: 'Mag-Asawang Ilat, Tagaytay City, Cavite',
    startDate: '2026-04-25',
    endDate: '2026-04-26',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-feb-26',
    batchNumber: 145,
    theme: 'Love One Another as I Have Loved You',
    venueName: 'Oasis of Prayer - Retreat House',
    venueAddress: 'Km 51.8 Aguinaldo Highway, Silang, 4118 Cavite',
    startDate: '2026-02-28',
    endDate: '2026-03-01',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-nov-25',
    batchNumber: 144,
    theme: 'Live Your Best Life in Love',
    venueName: "St. Scholastica's Center of Spirituality",
    venueAddress: 'Kabangaan Rd., Tagaytay City, Cavite',
    startDate: '2025-11-15',
    endDate: '2025-11-16',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-sep-25',
    batchNumber: 143,
    theme: 'Live Your Best Life in Love',
    venueName: 'Mariapolis Peace Retreat Center',
    venueAddress: 'Ligaya Drive, Tagaytay City, Cavite',
    startDate: '2025-09-27',
    endDate: '2025-09-28',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-aug-25',
    batchNumber: 142,
    theme: 'Live Your Best Life in Love',
    venueName: 'Mariapolis Peace Retreat Center',
    venueAddress: 'Ligaya Drive, Tagaytay City, Cavite',
    startDate: '2025-08-09',
    endDate: '2025-08-10',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-apr-25',
    batchNumber: 141,
    theme: 'Live Your Best Life in Love',
    venueName: 'St. Joseph Friary / Retreat and Spirituality Center',
    venueAddress: 'Mag-Asawang Ilat, Tagaytay City, Cavite',
    startDate: '2025-04-05',
    endDate: '2025-04-06',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-feb-25',
    batchNumber: 140,
    theme: 'Love One Another as I Have Loved You',
    venueName: "St. Scholastica's Center of Spirituality",
    venueAddress: 'Kabangaan Rd., Tagaytay City, Cavite',
    startDate: '2025-02-15',
    endDate: '2025-02-16',
    mode: 'live_in_2day',
    format: 'Compressed 2-Day',
    sheetStatus: 'Completed',
    status: 'completed',
  },
  {
    id: 'wknd-apr-27',
    batchNumber: 150,
    theme: 'Two-Day Live-In Weekend [2d-os]',
    venueName: 'Venue TBA (Tentative)',
    venueAddress: 'Tagaytay / Parañaque Area',
    startDate: '2027-04-24',
    endDate: '2027-04-25',
    mode: 'live_in_2day',
    status: 'planning',
  },
  {
    id: 'wknd-jun-27',
    batchNumber: 151,
    theme: 'Two-Day Live-In Weekend [2d-os]',
    venueName: 'Venue TBA (Tentative)',
    venueAddress: 'Tagaytay / Parañaque Area',
    startDate: '2027-06-26',
    endDate: '2027-06-27',
    mode: 'live_in_2day',
    status: 'planning',
  },
  {
    id: 'wknd-aug-27',
    batchNumber: 152,
    theme: 'Two-Day Live-In Weekend [2d-os]',
    venueName: 'Venue TBA (Tentative)',
    venueAddress: 'Tagaytay / Parañaque Area',
    startDate: '2027-08-21',
    endDate: '2027-08-22',
    mode: 'live_in_2day',
    status: 'planning',
  },
  {
    id: 'wknd-mar-19',
    batchNumber: 120,
    theme: 'Love One Another As I Have Loved You',
    venueName: 'Villa Silvina Retreat House',
    venueAddress: 'Aguinaldo Hwy, Maitim 2nd East, Tagaytay City, Cavite',
    startDate: '2019-03-15',
    endDate: '2019-03-17',
    mode: 'live_in_3day',
    format: 'Live-in 3-Day',
    sheetStatus: 'Completed',
    status: 'completed',
    classPhotoUrl: '/images/wwme-aug26-class-photo.jpg',
    driveFolderId: '1DOP_WWME_MAR19_m3R9',
    driveFolderPath: '/WWME_DOP_Drive/Weekends/Mar_2019/',
  },
  ...MASTER_DIRECTORY_HISTORICAL_WEEKENDS,
];

export const SEED_WEEKEND_TEAMS: WeekendTeamAssignment[] = [];

export const SEED_CANDIDATES: CandidateCouple[] = [];

export const SEED_LITURGY_CHECKLIST: LiturgyChecklistItem[] = [
  { id: 'lit-1', weekendId: 'wknd-feb-27', category: 'Sacristy', item: 'Chasuble, alb, cincture, and white/gold stoles prepared for the Presenting Priest', ready: false },
  { id: 'lit-2', weekendId: 'wknd-feb-27', category: 'Eucharist', item: 'Altar breads (concelebration + 40 hosts), Mass wine, water cruets, and chalice verified', ready: false },
  { id: 'lit-3', weekendId: 'wknd-feb-27', category: 'Eucharist', item: 'Roman Missal, Lectionary (Sunday readings), and Renewal of Vows rite sheets printed', ready: false },
  { id: 'lit-4', weekendId: 'wknd-feb-27', category: 'Reconciliation', item: 'Quiet reconciliation room (glass-panel sightlines per Safeguarding) arranged with crucifix & chairs', ready: false },
];

export const SEED_SALUBONG_TASKS: SalubongTask[] = [
  { id: 'sal-1', weekendId: 'wknd-feb-27', area: 'Holding Room', task: 'Community Salubong holding hall reserved at St. Joseph Friary Pavilion (2:30 PM Sunday)', assignedTo: '', completed: false },
  { id: 'sal-2', weekendId: 'wknd-feb-27', area: 'Family Flowers', task: 'Confirm family flower bouquets & children welcome notes with Sponsoring Couples', assignedTo: '', completed: false },
  { id: 'sal-3', weekendId: 'wknd-feb-27', area: 'Banners & Choir', task: 'Set up WWME Welcome Home banner, choir guitars, and songbooks for Closing Mass', assignedTo: '', completed: false },
  { id: 'sal-4', weekendId: 'wknd-feb-27', area: '4th-Night Reunion', task: 'Schedule 1st Reunion / 4th-Night gathering & distribute Gifted to Give LCDJ calendar', assignedTo: '', completed: false },
];

// Official AO2019 12-Talk Weekend Structure (Friday Welcome through Sunday Closing)
export const SEED_SCHEDULE: ScheduleItem[] = [
  // Day 1 - Friday
  { id: 'sch-1', weekendId: 'wknd-feb-27', sortOrder: 1, dayNumber: 1, scheduledTime: '18:30', activityTitle: 'Arrival, Registration & Welcome Hospitality', presenterRole: 'coordinators', status: 'upcoming', dialogueMinutes: 0 },
  { id: 'sch-2', weekendId: 'wknd-feb-27', sortOrder: 2, dayNumber: 1, scheduledTime: '20:00', activityTitle: 'Talk 1: Encounter with Self (Introduction & Expectations)', talkCode: 'T1', presenterRole: 'set_1', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-3', weekendId: 'wknd-feb-27', sortOrder: 3, dayNumber: 1, scheduledTime: '21:15', activityTitle: 'Talk 2: Exploration of Our Relationship', talkCode: 'T2', presenterRole: 'set_2', status: 'upcoming', dialogueMinutes: 20 },

  // Day 2 - Saturday
  { id: 'sch-4', weekendId: 'wknd-feb-27', sortOrder: 4, dayNumber: 2, scheduledTime: '08:00', activityTitle: 'Morning Prayer & Breakfast', presenterRole: 'priest', status: 'upcoming', dialogueMinutes: 0 },
  { id: 'sch-5', weekendId: 'wknd-feb-27', sortOrder: 5, dayNumber: 2, scheduledTime: '09:00', activityTitle: 'Talk 3: Marriage in Today\'s World & Masks', talkCode: 'T3', presenterRole: 'set_3', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-6', weekendId: 'wknd-feb-27', sortOrder: 6, dayNumber: 2, scheduledTime: '10:30', activityTitle: 'Talk 4: Feelings & Understanding Our Emotions', talkCode: 'T4', presenterRole: 'set_1', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-7', weekendId: 'wknd-feb-27', sortOrder: 7, dayNumber: 2, scheduledTime: '13:30', activityTitle: 'Talk 5: Dialogue Technique (10/10 Letter Writing & Sharing)', talkCode: 'T5', presenterRole: 'set_2', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-8', weekendId: 'wknd-feb-27', sortOrder: 8, dayNumber: 2, scheduledTime: '15:15', activityTitle: 'Talk 6: Listening & Openness in Communication', talkCode: 'T6', presenterRole: 'set_3', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-9', weekendId: 'wknd-feb-27', sortOrder: 9, dayNumber: 2, scheduledTime: '17:00', activityTitle: 'Talk 7: God\'s Desire for Us & Sacramental Grace', talkCode: 'T7', presenterRole: 'priest', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-10', weekendId: 'wknd-feb-27', sortOrder: 10, dayNumber: 2, scheduledTime: '20:00', activityTitle: 'Talk 8: Reconciliation, Forgiveness & Healing', talkCode: 'T8', presenterRole: 'set_1', status: 'upcoming', dialogueMinutes: 30 },

  // Day 3 - Sunday
  { id: 'sch-11', weekendId: 'wknd-feb-27', sortOrder: 11, dayNumber: 3, scheduledTime: '08:30', activityTitle: 'Talk 9: Intimacy & Sacramental Sexuality', talkCode: 'T9', presenterRole: 'set_2', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-12', weekendId: 'wknd-feb-27', sortOrder: 12, dayNumber: 3, scheduledTime: '10:15', activityTitle: 'Talk 10: Sacramental Marriage & The Church', talkCode: 'T10', presenterRole: 'priest', status: 'upcoming', dialogueMinutes: 20 },
  { id: 'sch-13', weekendId: 'wknd-feb-27', sortOrder: 13, dayNumber: 3, scheduledTime: '13:30', activityTitle: 'Talk 11: Living the Sacrament Daily (90/90 Couple Dialogue)', talkCode: 'T11', presenterRole: 'set_3', status: 'upcoming', dialogueMinutes: 90 },
  { id: 'sch-14', weekendId: 'wknd-feb-27', sortOrder: 14, dayNumber: 3, scheduledTime: '15:30', activityTitle: 'Talk 12: Continuing the Journey (Love Circles & Community)', talkCode: 'T12', presenterRole: 'all', status: 'upcoming', dialogueMinutes: 0 },
  { id: 'sch-15', weekendId: 'wknd-feb-27', sortOrder: 15, dayNumber: 3, scheduledTime: '16:30', activityTitle: 'Closing Eucharistic Celebration & Renewal of Vows', presenterRole: 'priest', status: 'upcoming', dialogueMinutes: 0 },
];

export const SEED_PRAYER_VIGIL: PrayerVigilSlot[] = [];

export const SEED_LOVE_CIRCLES: LoveCircle[] = [];

export const SEED_ENCOUNTERED_COUPLES: EncounteredCouple[] = [];

export const SEED_FORMATION_PIPELINE: FormationCandidate[] = [];

export const SEED_LEDGER_ENTRIES: WeekendLedgerEntry[] = [];

export const SEED_TICKET_CAMPAIGNS: TicketCampaign[] = [];

export const SEED_TICKET_ASSIGNMENTS: TicketAssignment[] = [];

export const SEED_BOARD_MEETINGS: BoardMeeting[] = [];

export const SEED_ACTION_ITEMS: BoardActionItem[] = [];

export const SEED_POTLUCK_ITEMS: PotluckItem[] = [];

export const SEED_MESSENGER_TEMPLATES: MessengerTemplate[] = [
  {
    id: 'tpl-welcome',
    name: 'Weekend Welcome & Packing Reminder',
    category: 'Weekend Welcome',
    body: "✨💍 Dearest {{nickname_husband}}❤️{{nickname_wife}},\n\nWe are so excited to welcome you to **WWME DOP FEB '27** on **{{event_date}}** at **{{venue}}**! 🌿⛰️\n\n📋 Quick Reminders:\n• Check-in starts at 6:30 PM (light dinner will be served)\n• Bring a cozy jacket for cool evening weather 🧥\n• Personal medications & comfortable casual attire\n\nOur whole community from {{parish}} and across the diocese is already praying for a grace-filled weekend for both of you! See you soon! 💙💛",
  },
  {
    id: 'tpl-board',
    name: 'Monthly Board Meeting Notice & Agenda',
    category: 'Board Meetings',
    body: '📋🙏 Warm WWME Greetings, {{nickname_husband}}❤️{{nickname_wife}}!\n\nThis is a reminder for our **Monthly Board Meeting** on **{{event_date}}** at **{{venue}}**.\n\nPlease review your Pillar updates and open action items on the **WWME Philippines Web Portal** before we gather. Looking forward to praying and discerning together! 💙💛',
  },
  {
    id: 'tpl-vigil',
    name: '24-Hour Prayer Vigil Call to Intercessors',
    category: 'Prayer Vigil',
    body: "🕯️🙏 Dear {{nickname_husband}}❤️{{nickname_wife}},\n\n**WWME DOP FEB '27** is happening on **{{event_date}}** at **{{venue}}**! We still have open slots in our **24-Hour Prayer Vigil** to lift up our candidate couples, presenting teams, and priests in continuous prayer. ✝️\n\nCan we count on your Love Circle to cover an hour of intercession? Reply here or claim your slot on the WWME Philippines Web Portal! 💛💙",
  },
  {
    id: 'tpl-stewardship',
    name: 'Love Offering & Stewardship Appreciation',
    category: 'Stewardship & Love Offering',
    body: '💛💙 Dearest {{nickname_husband}}❤️{{nickname_wife}},\n\nThank you from the bottom of our hearts for your generous Love Offering of **{{amount}}** recorded on **{{event_date}}**! 🙏✨\n\nYour stewardship sustains our Marriage Encounter weekends and helps bring sacramental renewal to more couples and priests. God bless your marriage abundantly! 💍✝️',
  },
];

export const SEED_SAFEGUARDING_AUDITS: SafeguardingAuditItem[] = [
  {
    id: 'sg-1',
    weekendId: 'wknd-feb-27',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Private couple rooms verified with functional interior locks and unobstructed exits',
    standardRef: 'Vatican Dicastery',
    isCompliant: false
  },
  {
    id: 'sg-2',
    weekendId: 'wknd-feb-27',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Clear sightlines and glass-panel doors in counseling/reconciliation rooms for pastoral safety',
    standardRef: 'Vatican Dicastery',
    isCompliant: false
  },
  {
    id: 'sg-3',
    weekendId: 'wknd-feb-27',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Emergency medical kit, nearest hospital route (Tagaytay Medical Center), and 24/7 duty contact posted',
    standardRef: 'Asian Secretariat',
    isCompliant: false
  },
  {
    id: 'sg-4',
    weekendId: 'wknd-feb-27',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'All Presenting & Service Team couples signed annual WWME Safe Environment Code of Conduct',
    standardRef: 'Asian Secretariat',
    isCompliant: false,
  },
  {
    id: 'sg-5',
    weekendId: 'wknd-feb-27',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Confidentiality & Data Privacy notice briefed to Secretariat and Bell Ringer support staff',
    standardRef: 'Vatican Dicastery',
    isCompliant: false
  },
];

export const SEED_SAFEGUARDING_INCIDENTS: SafeguardingIncident[] = [];
