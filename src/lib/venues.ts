import type { WeekendMode } from '@/types/communio';

export interface WeekendVenueOption {
  id: string;
  name: string;
  category: 'Retreat House (Live-In)' | 'Parish Hall (Live-Out / 3RE)' | 'Virtual / Online';
  address: string;
  cityProvince: string;
  phone?: string;
  mapsUrl?: string;
  supportedModes: WeekendMode[];
  completedWeekendsCount?: number;
  isPrimaryDefault?: boolean;
  historicalOnly?: boolean;
  defaultRoomCount?: number;
  notes?: string;
}

export const DEFAULT_WEEKEND_VENUE_NAME =
  'St. Joseph Friary / Retreat and Spirituality Center';
export const DEFAULT_WEEKEND_VENUE_ADDRESS =
  '4XJ8+G35, Mag-Asawang Ilat, Tagaytay City, Cavite';
export const DEFAULT_WEEKEND_VENUE_MAPS_URL =
  'https://www.google.com/maps/search/?api=1&query=St.+Joseph+Friary+Retreat+and+Spirituality+Center&query_place_id=ChIJcepJsyN5vTMRBByfbMe5Fnk';
export const DEFAULT_WEEKEND_VENUE_LABEL = `${DEFAULT_WEEKEND_VENUE_NAME} (${DEFAULT_WEEKEND_VENUE_ADDRESS})`;

/**
 * Official WWME DOP Master Directory `Weekend_Venues` retreat houses
 * ordered by primary usage and historical frequency.
 */
export const WWME_DOP_RETREAT_VENUES: WeekendVenueOption[] = [
  {
    id: 'ven-st-joseph',
    name: 'St. Joseph Friary / Retreat and Spirituality Center',
    category: 'Retreat House (Live-In)',
    address: '4XJ8+G35, Mag-Asawang Ilat, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=St.+Joseph+Friary+Retreat+and+Spirituality+Center&query_place_id=ChIJcepJsyN5vTMRBByfbMe5Fnk',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 7,
    isPrimaryDefault: true,
    defaultRoomCount: 24,
    notes: 'Primary / default venue (7 completed Weekends)',
  },
  {
    id: 'ven-st-scholastica',
    name: "St. Scholastica's Center of Spirituality",
    category: 'Retreat House (Live-In)',
    address: '42M3+J4H, Kabangaan Road, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    phone: '(046) 483 1535',
    mapsUrl:
      "https://www.google.com/maps/search/?api=1&query=St.+Scholastica's+Center+of+Spirituality&query_place_id=ChIJpzBDuz16vTMRNRWiksvEDWE",
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 2,
    defaultRoomCount: 26,
    notes: '2 completed Weekends',
  },
  {
    id: 'ven-oasis',
    name: 'Oasis of Prayer - Retreat House',
    category: 'Retreat House (Live-In)',
    address: 'Km 51.8 Emilio Aguinaldo Hwy, Silang, 4118 Cavite',
    cityProvince: 'Silang, Cavite',
    phone: '0956 487 5501',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Oasis+of+Prayer+Retreat+House&query_place_id=ChIJXVBEWqR5vTMRdN_NrqxX5GU',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 1,
    defaultRoomCount: 25,
    notes: '1 completed Weekend',
  },
  {
    id: 'ven-dlsud',
    name: 'DLSU-D Retreat and Conference Center',
    category: 'Retreat House (Live-In)',
    address: 'Near Magdiwang (Gate 3), De La Salle University, Oval Road, Dasmariñas, Cavite',
    cityProvince: 'Dasmariñas City, Cavite',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=DLSU-D+Retreat+and+Conference+Center&query_place_id=ChIJn4bQVkzUlzMRokv_ZkppnUo',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 2,
    defaultRoomCount: 24,
    notes: '2 completed Weekends',
  },
  {
    id: 'ven-mariapolis',
    name: 'Mariapolis Peace Retreat Center',
    category: 'Retreat House (Live-In)',
    address: '4X9P+FQ9, 4120 Ligaya Dr, Talisay, Batangas',
    cityProvince: 'Talisay, Batangas',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=Mariapolis+Peace&query_place_id=ChIJD3Ln6wF6vTMRNXZJehpLsFI',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 2,
    defaultRoomCount: 24,
    notes: '2 completed Weekends',
  },
  {
    id: 'ven-san-damiano',
    name: 'San Damiano Spirituality Center',
    category: 'Retreat House (Live-In)',
    address: '2350 Tagaytay - Calamba Rd, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    mapsUrl:
      'https://www.google.com/maps/search/?api=1&query=San+Damiano+Spirituality+Center&query_place_id=ChIJV-STBeB5vTMRDCFm5Yi59S4',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 1,
    defaultRoomCount: 24,
    notes: '1 completed Weekend',
  },
  {
    id: 'ven-villa-silvina',
    name: 'Villa Silvina Retreat House',
    category: 'Retreat House (Live-In)',
    address: 'Aguinaldo Hwy, Maitim 2nd East, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    mapsUrl: '',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    completedWeekendsCount: 1,
    historicalOnly: true,
    defaultRoomCount: 24,
    notes: '1 historical Weekend — Mar 2019 (archived only)',
  },
];

export const WWME_DOP_VENUES: WeekendVenueOption[] = [
  ...WWME_DOP_RETREAT_VENUES,
  {
    id: 'ven-st-andrew',
    name: "St. Andrew's Cathedral Parish Hall",
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Quirino Ave., La Huerta, Parañaque City',
    cityProvince: 'Parañaque City, NCR',
    mapsUrl: '', // Pending verified Google Maps Place ID
    supportedModes: ['live_out', 'format_3re'],
    notes: 'Diocesan cathedral parish hall',
  },
  {
    id: 'ven-pcj',
    name: 'Presentation of the Child Jesus Parish Hall',
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Aguirre Ave., BF Homes, Parañaque City',
    cityProvince: 'Parañaque City, NCR',
    mapsUrl: '', // Pending verified Google Maps Place ID
    supportedModes: ['live_out', 'format_3re'],
    notes: 'BF Homes parish hall & Rookie Reunion venue',
  },
  {
    id: 'ven-st-james',
    name: 'St. James the Great Parish Hall',
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Cuenca St., Ayala Alabang Village, Muntinlupa City',
    cityProvince: 'Muntinlupa City, NCR',
    mapsUrl: '', // Pending verified Google Maps Place ID
    supportedModes: ['live_out', 'format_3re'],
    notes: 'Ayala Alabang parish center',
  },
  {
    id: 'ven-mip',
    name: "Mary Immaculate Parish (Nature's Church) Hall",
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Apollo III, Moonwalk Village, Talon V, Las Piñas City',
    cityProvince: 'Las Piñas City, NCR',
    mapsUrl: '', // Pending verified Google Maps Place ID
    supportedModes: ['live_out', 'format_3re'],
    notes: 'Las Piñas parish hall',
  },
  {
    id: 'ven-virtual',
    name: 'Virtual Online Room (Zoom / Google Meet)',
    category: 'Virtual / Online',
    address: 'Online Video Conference',
    cityProvince: 'Online',
    supportedModes: ['virtual_online'],
    notes: 'Off-camera spousal dialogue + digital palanca',
  },
];

export function findWeekendVenueOption(
  venueName?: string | null
): WeekendVenueOption | null {
  const normalized = (venueName ?? '').trim().toLowerCase();
  if (!normalized) return null;
  const exact = WWME_DOP_VENUES.find(
    (v) => v.name.toLowerCase() === normalized
  );
  if (exact) return exact;
  return (
    WWME_DOP_VENUES.find(
      (v) =>
        normalized.startsWith(v.name.toLowerCase()) ||
        v.name.toLowerCase().startsWith(normalized) ||
        normalized.includes(v.name.toLowerCase())
    ) ?? null
  );
}

/**
 * Validates that a Google Maps URL uses HTTPS and points exclusively to an official
 * Google Maps domain so untrusted/phishing links are never rendered or emailed.
 */
export function sanitizeGoogleMapsUrl(rawUrl?: string | null): string {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const isAllowed =
      host === 'maps.google.com' ||
      host === 'maps.app.goo.gl' ||
      ((host === 'www.google.com' || host === 'google.com') && path.startsWith('/maps')) ||
      (host === 'goo.gl' && path.startsWith('/maps'));
    return isAllowed ? parsed.toString() : '';
  } catch {
    return '';
  }
}

/**
 * Resolves the verified Google Maps URL for a Weekend or venue name.
 * Prefers a validated explicit `mapsUrl` if saved on the record, otherwise
 * looks up the canonical `Weekend_Venues` entry. Returns `""` when unavailable
 * (e.g. Villa Silvina historical record or virtual sessions).
 */
export function resolveWeekendVenueMapsUrl(
  venueName?: string | null,
  explicitMapsUrl?: string | null
): string {
  const safeExplicit = sanitizeGoogleMapsUrl(explicitMapsUrl);
  if (safeExplicit) return safeExplicit;
  const matched = findWeekendVenueOption(venueName);
  return sanitizeGoogleMapsUrl(matched?.mapsUrl);
}

/**
 * Formats an active Weekend's venue name + address cleanly for confirmation screens and emails.
 * Always prioritizes the Weekend document's dynamic `venueName`/`venueAddress`, falling back
 * to the canonical WWME DOP primary venue only when unset.
 */
export function resolveWeekendVenueWithLocation(
  venueName?: string | null,
  venueAddress?: string | null
): string {
  const cleanName = (venueName ?? '').trim();
  if (!cleanName) {
    return DEFAULT_WEEKEND_VENUE_LABEL;
  }
  const matched = findWeekendVenueOption(cleanName);
  const cleanAddress = (venueAddress ?? '').trim() || matched?.address || '';
  if (!cleanAddress) return cleanName;
  if (cleanName.toLowerCase().includes(cleanAddress.toLowerCase())) {
    return cleanName;
  }
  return `${cleanName} (${cleanAddress})`;
}
