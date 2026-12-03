import type {
  CandidatePrayerMatch,
  PostWeekendBridgingRecord,
  RookieWeekendRecord,
  SatelliteUnit,
} from '@/types/communio';

// Kept clean (zero fictional placeholder dates) so inactivity/recency alerts
// reflect only genuine recorded Weekends and actual user entries.
export const SEED_ROOKIE_WEEKEND_RECORDS: RookieWeekendRecord[] = [];

export const SEED_CANDIDATE_PRAYER_MATCHES: CandidatePrayerMatch[] = [];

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
