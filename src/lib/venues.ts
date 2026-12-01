import type { WeekendMode } from '@/types/communio';

export interface WeekendVenueOption {
  id: string;
  name: string;
  category: 'Retreat House (Live-In)' | 'Parish Hall (Live-Out / 3RE)' | 'Virtual / Online';
  address: string;
  cityProvince: string;
  supportedModes: WeekendMode[];
  defaultRoomCount?: number;
  notes?: string;
}

export const WWME_DOP_VENUES: WeekendVenueOption[] = [
  {
    id: 'ven-oasis',
    name: 'Oasis of Prayer - Retreat House',
    category: 'Retreat House (Live-In)',
    address: 'Km 51.8 Aguinaldo Highway, Silang, 4118 Cavite',
    cityProvince: 'Silang, Cavite',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    defaultRoomCount: 25,
    notes: "Hosted WWME DOP FEB '26",
  },
  {
    id: 'ven-st-joseph',
    name: 'St. Joseph Friary / Retreat and Spirituality Center',
    category: 'Retreat House (Live-In)',
    address: 'Mag-Asawang Ilat, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    defaultRoomCount: 24,
    notes: "Hosted WWME DOP APR, JUN & AUG '26",
  },
  {
    id: 'ven-villa-silvina',
    name: 'Villa Silvina Retreat House',
    category: 'Retreat House (Live-In)',
    address: 'Aguinaldo Hwy, Maitim 2nd East, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    defaultRoomCount: 24,
    notes: 'Primary Tagaytay retreat house',
  },
  {
    id: 'ven-san-carlos',
    name: 'San Carlos Pastoral Formation Complex',
    category: 'Retreat House (Live-In)',
    address: 'EDSA, Guadalupe Viejo, Makati City',
    cityProvince: 'Makati City, NCR',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday', 'live_out'],
    defaultRoomCount: 30,
    notes: 'Archdiocesan pastoral formation center',
  },
  {
    id: 'ven-betania',
    name: 'Betania Retreat House',
    category: 'Retreat House (Live-In)',
    address: 'Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    defaultRoomCount: 22,
    notes: 'RVM Sisters retreat facility',
  },
  {
    id: 'ven-st-scholastica',
    name: "St. Scholastica's Center of Spirituality",
    category: 'Retreat House (Live-In)',
    address: 'Kabangaan Rd., Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    defaultRoomCount: 26,
    notes: "Hosted WWME DOP FEB '25 & NOV '25",
  },
  {
    id: 'ven-mariapolis',
    name: 'Mariapolis Peace Retreat Center',
    category: 'Retreat House (Live-In)',
    address: 'Ligaya Drive, Tagaytay City, Cavite',
    cityProvince: 'Tagaytay City, Cavite',
    supportedModes: ['live_in_3day', 'live_in_2day', 'live_in_weekday'],
    defaultRoomCount: 24,
    notes: "Hosted WWME DOP AUG '25 & SEP '25",
  },
  {
    id: 'ven-st-andrew',
    name: "St. Andrew's Cathedral Parish Hall",
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Quirino Ave., La Huerta, Parañaque City',
    cityProvince: 'Parañaque City, NCR',
    supportedModes: ['live_out', 'format_3re'],
    notes: 'Diocesan cathedral parish hall',
  },
  {
    id: 'ven-pcj',
    name: 'Presentation of the Child Jesus Parish Hall',
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Aguirre Ave., BF Homes, Parañaque City',
    cityProvince: 'Parañaque City, NCR',
    supportedModes: ['live_out', 'format_3re'],
    notes: 'BF Homes parish hall & Rookie Reunion venue',
  },
  {
    id: 'ven-st-james',
    name: 'St. James the Great Parish Hall',
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Cuenca St., Ayala Alabang Village, Muntinlupa City',
    cityProvince: 'Muntinlupa City, NCR',
    supportedModes: ['live_out', 'format_3re'],
    notes: 'Ayala Alabang parish center',
  },
  {
    id: 'ven-mip',
    name: "Mary Immaculate Parish (Nature's Church) Hall",
    category: 'Parish Hall (Live-Out / 3RE)',
    address: 'Apollo III, Moonwalk Village, Talon V, Las Piñas City',
    cityProvince: 'Las Piñas City, NCR',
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
