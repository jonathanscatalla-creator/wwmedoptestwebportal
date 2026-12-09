import type {
  CandidatePrayerMatch,
  PostWeekendBridgingRecord,
  RookieWeekendRecord,
  SatelliteUnit,
} from '@/types/communio';

// Kept clean (zero fictional placeholder dates) so inactivity/recency alerts
// reflect only genuine recorded Weekends and actual user entries.
export const SEED_ROOKIE_WEEKEND_RECORDS: RookieWeekendRecord[] = [];

export const SEED_CANDIDATE_PRAYER_MATCHES: CandidatePrayerMatch[] = [
  {
    id: 'cpm-feb27-1',
    weekendId: 'wknd-feb-27',
    candidateId: 'cand-feb27-1',
    prayerCoupleDisplayName: 'Noy❤️Rona Tobias',
    palancaLetterReceived: true,
    confirmedAttendingSalubong: true,
    createdAt: '2026-12-09T00:00:00Z',
  },
  {
    id: 'cpm-feb27-2',
    weekendId: 'wknd-feb-27',
    candidateId: 'cand-feb27-2',
    prayerCoupleDisplayName: 'Benjie❤️Chita Datoc',
    palancaLetterReceived: true,
    confirmedAttendingSalubong: true,
    createdAt: '2026-12-09T00:00:00Z',
  },
  {
    id: 'cpm-feb27-3',
    weekendId: 'wknd-feb-27',
    candidateId: 'cand-feb27-3',
    prayerCoupleDisplayName: 'Eric❤️Judy Saclamitao',
    palancaLetterReceived: true,
    confirmedAttendingSalubong: true,
    createdAt: '2026-12-09T00:00:00Z',
  },
  {
    id: 'cpm-feb27-4',
    weekendId: 'wknd-feb-27',
    candidateId: 'cand-feb27-4',
    prayerCoupleDisplayName: 'Rolly❤️Joyce Delos Reyes',
    palancaLetterReceived: false,
    confirmedAttendingSalubong: true,
    createdAt: '2026-12-09T00:00:00Z',
  },
];

export const SEED_POST_WEEKEND_BRIDGING: PostWeekendBridgingRecord[] = [];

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
