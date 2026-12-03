import type {
  CandidatePrayerMatch,
  PostWeekendBridgingRecord,
  RookieWeekendRecord,
  SatelliteUnit,
} from '@/types/communio';

export const SEED_ROOKIE_WEEKEND_RECORDS: RookieWeekendRecord[] = [
  {
    id: 'rookie-1',
    presentingProfileId: 'cp-master-zet',
    presentingCoupleName: 'Jonathan❤️Eden Catalla',
    weekendId: 'wknd-mar-19',
    weekendLabel: "WWME DOP Mar '19",
    venueName: 'Villa Silvina Retreat House, Tagaytay',
    talkSet: 'set_1',
    presentationOrder: 1,
    observingAdminCouple: 'Dado❤️Cory Hipolito',
    workshopperCouple: 'Enjie❤️Edna Vargas',
    evaluationStatus: 'completed_passed',
    evaluatorFeedback:
      'Authentic, heartfelt witness grounded in the AO2019 outline. Strong spousal connection and clear feelings sharing.',
    affirmationNotes:
      'Dearest Jonathan & Eden, your openness and joyful vulnerability touched every couple in the room. Thank you for saying YES to gifting your sacrament!',
    presentingPriestNote:
      'Your warmth and reverence for the Sacrament of Matrimony radiated through every talk. God bless your ministry! — Fr. Edgar',
    zetNote:
      'Deeply grateful for your faithful preparation and servant hearts. Welcome to full Set 1 presenting!',
    presentedAt: '2024-08-18',
    updatedAt: '2024-08-20T09:00:00Z',
  },
  {
    id: 'rookie-2',
    presentingProfileId: 'cp-master-zet',
    presentingCoupleName: 'Jonathan❤️Eden Catalla',
    weekendId: 'wknd-feb-26',
    weekendLabel: "WWME DOP Feb '26",
    venueName: 'San Damiano Spirituality Center, Tagaytay',
    talkSet: 'set_2',
    presentationOrder: 1,
    observingAdminCouple: 'Enjie❤️Edna Vargas',
    workshopperCouple: 'Dado❤️Cory Hipolito',
    evaluationStatus: 'completed_passed',
    evaluatorFeedback:
      'Excellent pacing on Talk 6 and Dialogue Mechanics. Smooth hand-offs with the Presenting Priest.',
    affirmationNotes:
      'You brought such clarity and tenderness to Set 2! The couples visibly leaned in during your sharing on daily dialogue.',
    presentingPriestNote:
      'A truly grace-filled Set 2 presentation. Thank you for letting the Holy Spirit speak through your marriage! — Fr. Edgar',
    presentedAt: '2026-02-22',
    updatedAt: '2026-02-24T10:00:00Z',
  },
  {
    id: 'rookie-3',
    presentingCoupleName: 'Jay❤️Ana Mangussad',
    weekendId: 'wknd-aug-25',
    weekendLabel: "WWME DOP Aug '25",
    venueName: 'Villa Silvina Retreat House, Tagaytay',
    talkSet: 'set_1',
    presentationOrder: 1,
    observingAdminCouple: 'Jonathan❤️Eden Catalla',
    workshopperCouple: 'Dado❤️Cory Hipolito',
    evaluationStatus: 'completed_passed',
    evaluatorFeedback:
      'Inspiring Rookie Set 1! Natural, relatable examples and faithful adherence to the outline timings.',
    affirmationNotes:
      'Dearest Jay & Ana, what a gift to watch your love shine on your Rookie Set 1! So proud of you both.',
    presentingPriestNote:
      'Your joy is contagious and drew the participating couples straight into honest dialogue. — Fr. Edgar',
    presentedAt: '2025-08-24',
    updatedAt: '2025-08-26T08:30:00Z',
  },
  {
    id: 'rookie-4',
    presentingCoupleName: 'Dado❤️Cory Hipolito',
    weekendId: 'wknd-nov-24',
    weekendLabel: "WWME DOP Nov '24",
    venueName: 'DLSU-D Retreat and Conference Center, Cavite',
    talkSet: 'set_3',
    presentationOrder: 2,
    observingAdminCouple: 'Enjie❤️Edna Vargas',
    workshopperCouple: 'Jonathan❤️Eden Catalla',
    evaluationStatus: 'completed_passed',
    evaluatorFeedback:
      'Mature, deeply spiritual Set 3 witness. Ready to serve as Observing Admin Couple for future Weekends.',
    affirmationNotes:
      'Dearest Dado & Cory, your steadfast love and gentle mentoring anchor every team you serve with. Thank you for your generous YES!',
    presentedAt: '2024-11-17',
    updatedAt: '2024-11-19T14:00:00Z',
  },
];

export const SEED_CANDIDATE_PRAYER_MATCHES: CandidatePrayerMatch[] = [];

export const SEED_POST_WEEKEND_BRIDGING: PostWeekendBridgingRecord[] = [
  {
    id: 'bridge-1',
    coupleDisplayName: 'Eric❤️Judy Saclamitao',
    weekendId: 'wknd-feb-26',
    weekendLabel: "WWME DOP Feb '26",
    homeParish: 'St. Andrew’s Cathedral, La Huerta, Parañaque',
    currentStage: 'reunion_attended',
    reunionDate: '2026-03-08',
    reunionAttended: true,
    dialogueJourneyBatch: 'DJ-2026-Q1',
    isBabyDj: true,
    notes: 'Attended 4th-Night Reunion with great enthusiasm; ready for Parañaque Love Circle placement.',
    updatedAt: '2026-03-10T09:00:00Z',
  },
  {
    id: 'bridge-2',
    coupleDisplayName: 'Rhy❤️Cla',
    weekendId: 'wknd-aug-25',
    weekendLabel: "WWME DOP Aug '25",
    homeParish: 'Resurrection of Our Lord Parish, BF Homes, Parañaque',
    currentStage: 'love_circle_assigned',
    reunionDate: '2025-09-07',
    reunionAttended: true,
    assignedLoveCircleId: 'lc-bf-homes',
    dialogueJourneyBatch: 'DJ-2025-Q3',
    isBabyDj: false,
    notes: 'Actively dialoguing and serving as DOP Board Finance Couple.',
    updatedAt: '2025-10-01T09:00:00Z',
  },
];

export const SEED_SATELLITE_UNITS: SatelliteUnit[] = [
  {
    id: 'sat-las-pinas',
    unitName: 'Las Piñas Vicariate Outreach',
    motherZone: 'Diocese of Parañaque',
    coordinatingCoupleName: 'Jay❤️Ana Mangussad',
    coordinatingPriestName: 'Fr. Edgar Moron',
    status: 'active_satellite',
    candidateYieldCount: 14,
    activeTeamsCount: 3,
    notes: 'Growing parish network across BF Resort, Pilar, and Zapote parishes.',
    createdAt: '2025-06-01T00:00:00Z',
  },
  {
    id: 'sat-muntinlupa',
    unitName: 'Muntinlupa Parish Outreach',
    motherZone: 'Diocese of Parañaque',
    coordinatingCoupleName: 'Enjie❤️Edna Vargas',
    coordinatingPriestName: 'Fr. Edgar Moron',
    status: 'incubating',
    candidateYieldCount: 8,
    activeTeamsCount: 2,
    notes: 'Building parish inviting teams in Alabang, Ayala Alabang, and Tunasan.',
    createdAt: '2026-01-15T00:00:00Z',
  },
];
