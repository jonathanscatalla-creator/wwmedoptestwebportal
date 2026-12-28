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
import { DEFAULT_WEEKEND_VENUE_NAME } from '@/lib/venues';

export const SEED_WEEKENDS: WeekendBatch[] = [];

export const SEED_WEEKEND_TEAMS: WeekendTeamAssignment[] = [];

export const SEED_CANDIDATES: CandidateCouple[] = [];

export const SEED_LITURGY_CHECKLIST: LiturgyChecklistItem[] = [];

export const SEED_SALUBONG_TASKS: SalubongTask[] = [];

export const SEED_SCHEDULE: ScheduleItem[] = [];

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
    body: '✨💍 Dearest {{nickname_husband}}❤️{{nickname_wife}},\n\nWe are so excited to welcome you to our upcoming **WWME Marriage Encounter Weekend** on **{{event_date}}** at **{{venue}}**! 🌿⛰️\n\n📋 Quick Reminders:\n• Check-in starts at 6:30 PM (light dinner will be served)\n• Bring a cozy jacket for cool evening weather 🧥\n• Personal medications & comfortable casual attire\n\nOur whole community from {{parish}} and across the diocese is already praying for a grace-filled weekend for both of you! See you soon! 💙💛',
  },
  {
    id: 'tpl-board',
    name: 'Monthly ZET & Pillar Gathering Notice',
    category: 'Board Meetings',
    body: '📋🙏 Warm WWME Greetings, {{nickname_husband}}❤️{{nickname_wife}}!\n\nThis is a reminder for our **Monthly ZET & Pillar Gathering** on **{{event_date}}** at **{{venue}}**.\n\nPlease review your Pillar updates and shared commitments on the **WWME Philippines Web Portal** before we gather. Looking forward to praying and discerning together! 💙💛',
  },
  {
    id: 'tpl-vigil',
    name: '24-Hour Prayer Vigil Call to Intercessors',
    category: 'Prayer Vigil',
    body: '🕯️🙏 Dear {{nickname_husband}}❤️{{nickname_wife}},\n\nOur upcoming **WWME Marriage Encounter Weekend** is happening on **{{event_date}}** at **{{venue}}**! We still have open slots in our **24-Hour Prayer Vigil** to lift up our candidate couples, presenting teams, and priests in continuous prayer. ✝️\n\nCan we count on your Love Circle to cover an hour of intercession? Reply here or claim your slot on the WWME Philippines Web Portal! 💛💙',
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
    weekendId: '',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Private couple rooms verified with functional interior locks and unobstructed exits',
    standardRef: 'Vatican Dicastery',
    isCompliant: false,
  },
  {
    id: 'sg-2',
    weekendId: '',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Clear sightlines and glass-panel doors in counseling/reconciliation rooms for pastoral safety',
    standardRef: 'Vatican Dicastery',
    isCompliant: false,
  },
  {
    id: 'sg-3',
    weekendId: '',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Emergency medical kit, nearest hospital route (Tagaytay Medical Center), and 24/7 duty contact posted',
    standardRef: 'Asian Secretariat',
    isCompliant: false,
  },
  {
    id: 'sg-4',
    weekendId: '',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'All Presenting & Service Team couples signed annual WWME Safe Environment Code of Conduct',
    standardRef: 'Asian Secretariat',
    isCompliant: false,
  },
  {
    id: 'sg-5',
    weekendId: '',
    venueName: DEFAULT_WEEKEND_VENUE_NAME,
    checklistItem: 'Confidentiality & Data Privacy notice briefed to Secretariat and Bell Ringer support staff',
    standardRef: 'Vatican Dicastery',
    isCompliant: false,
  },
];

export const SEED_SAFEGUARDING_INCIDENTS: SafeguardingIncident[] = [];
