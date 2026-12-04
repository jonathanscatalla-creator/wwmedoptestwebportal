import type {
  EcclesialLevel,
  EcclesialMandate,
  EcclesialPositionType,
} from '@/types/communio';

export const PHILIPPINE_WWME_ZONES: string[] = [
  'Diocese of Parañaque',
  'National Secretariat (Philippines)',
  'Manila North',
  'Manila South',
  'Antipolo',
  'Batangas / Lipa',
  'Cebu',
  'Bacolod',
  'Iloilo',
  'Dumaguete',
  'Cagayan de Oro',
  'Davao',
  'Pangasinan',
  'Pampanga / San Fernando',
  'Cavite / Imus',
  'Laguna / San Pablo',
];

export const ECCLESIAL_POSITION_META: Record<
  EcclesialPositionType,
  {
    label: string;
    shortLabel: string;
    level: EcclesialLevel;
    icon: string;
    badgeBg: string;
    badgeText: string;
  }
> = {
  net_couple: {
    label: 'National Coordinating Couple (NET Couple)',
    shortLabel: 'NET Couple',
    level: 'NET',
    icon: '🇵🇭',
    badgeBg: 'bg-[#CB333B]/15 border-[#CB333B]/35',
    badgeText: 'text-[#a82830]',
  },
  net_priest: {
    label: 'National Ecclesial Priest (NET Priest)',
    shortLabel: 'NET Priest',
    level: 'NET',
    icon: '🇵🇭',
    badgeBg: 'bg-[#CB333B]/15 border-[#CB333B]/35',
    badgeText: 'text-[#a82830]',
  },
  zet_couple: {
    label: 'Zone Coordinating Couple (ZET Couple)',
    shortLabel: 'ZET Couple',
    level: 'ZET',
    icon: '👑',
    badgeBg: 'bg-[#F0B323]/25 border-[#F0B323]/50',
    badgeText: 'text-amber-950',
  },
  zet_priest: {
    label: 'Zone Ecclesial Priest (ZET Priest)',
    shortLabel: 'ZET Priest',
    level: 'ZET',
    icon: '⛪',
    badgeBg: 'bg-[#F0B323]/25 border-[#F0B323]/50',
    badgeText: 'text-amber-950',
  },
  pillar_weekend: {
    label: 'Pillar 1 Coordinator (The Weekend)',
    shortLabel: 'Pillar 1: Weekend',
    level: 'PILLAR',
    icon: '🏛️',
    badgeBg: 'bg-red-50 border-red-200',
    badgeText: 'text-[#CB333B]',
  },
  pillar_teams: {
    label: 'Pillar 2 Coordinator (Teams & Formation)',
    shortLabel: 'Pillar 2: Teams',
    level: 'PILLAR',
    icon: '🏛️',
    badgeBg: 'bg-[#00A3AD]/15 border-[#00A3AD]/35',
    badgeText: 'text-[#007a82]',
  },
  pillar_community: {
    label: 'Pillar 3 Coordinator (Community)',
    shortLabel: 'Pillar 3: Community',
    level: 'PILLAR',
    icon: '🏛️',
    badgeBg: 'bg-emerald-50 border-emerald-200',
    badgeText: 'text-emerald-800',
  },
  pillar_structure: {
    label: 'Pillar 4 Coordinator (Structure & Secretariat)',
    shortLabel: 'Pillar 4: Structure',
    level: 'PILLAR',
    icon: '🏛️',
    badgeBg: 'bg-amber-50 border-amber-200',
    badgeText: 'text-amber-900',
  },
};

export function isMandateCurrentlyActive(mandate: Pick<EcclesialMandate, 'endDate' | 'isInMemoriam'>): boolean {
  if (mandate.isInMemoriam) return false;
  if (!mandate.endDate) return true;
  const today = new Date().toISOString().slice(0, 10);
  return mandate.endDate >= today;
}

export const SEED_ECCLESIAL_MANDATES: EcclesialMandate[] = [
  // Current Active ZET (Diocese of Parañaque)
  {
    id: 'mand-zet-current-couple',
    profileId: 'cp-master-zet',
    leaderDisplayName: 'Jonathan❤️Eden Catalla',
    entityType: 'couple',
    level: 'ZET',
    position: 'zet_couple',
    zoneName: 'Diocese of Parañaque',
    termLabel: '2024–2027 Current Mandate',
    startDate: '2024-06-01',
    endDate: '2027-05-31',
    isPioneer: false,
    isInMemoriam: false,
    historicalNotes:
      'Leading the Diocese of Parañaque Zone digital transformation, 2-day live-in Original Weekend launch, and inter-pillar community renewal.',
    recordedBy: 'Zone Secretariat',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },

  // Active DOP Board Pillar Assignments (Diocese of Parañaque)
  {
    id: 'mand-p1-active',
    profileId: 'cp-dop-jay-ana',
    leaderDisplayName: 'Jay❤️Ana Mangussad',
    entityType: 'couple',
    level: 'PILLAR',
    position: 'pillar_weekend',
    zoneName: 'Diocese of Parañaque',
    termLabel: '2024–2027 DOP Board Weekend Pillar',
    startDate: '2024-06-01',
    endDate: '2027-05-31',
    isPioneer: false,
    isInMemoriam: false,
    historicalNotes:
      'DOP Board Weekend Pillar (Pillar 1) — coordinating Original Weekends, candidate invitations, venue arrangements, and Grand Salubong hospitality.',
    recordedBy: 'ZET',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },
  {
    id: 'mand-p2-active',
    profileId: 'cp-master-zet',
    leaderDisplayName: 'Jonathan❤️Eden Catalla',
    entityType: 'couple',
    level: 'PILLAR',
    position: 'pillar_teams',
    zoneName: 'Diocese of Parañaque',
    termLabel: 'Interim DOP Board Teams Pillar',
    startDate: '2024-06-01',
    endDate: '2027-05-31',
    isPioneer: false,
    isInMemoriam: false,
    historicalNotes:
      'Interim DOP Board Teams Pillar (Pillar 2) — shepherding presenting team discernment, Deeper Weekends, and talk outline workshopping.',
    recordedBy: 'ZET',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },
  {
    id: 'mand-p3-active',
    profileId: 'cp-master-zet',
    leaderDisplayName: 'Jonathan❤️Eden Catalla',
    entityType: 'couple',
    level: 'PILLAR',
    position: 'pillar_community',
    zoneName: 'Diocese of Parañaque',
    termLabel: 'Interim DOP Board Community Pillar',
    startDate: '2024-06-01',
    endDate: '2027-05-31',
    isPioneer: false,
    isInMemoriam: false,
    historicalNotes:
      'Interim DOP Board Community Pillar (Pillar 3) — leading Sunday Pre-Salubong Community Enrichments, Love Circles, and 4th-Night accompaniment.',
    recordedBy: 'ZET',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },
  {
    id: 'mand-p4-active',
    profileId: 'cp-dop-002',
    leaderDisplayName: 'Enjie❤️Edna Vargas',
    entityType: 'couple',
    level: 'PILLAR',
    position: 'pillar_structure',
    zoneName: 'Diocese of Parañaque',
    termLabel: '2024–2027 DOP Board Structure Pillar',
    startDate: '2024-06-01',
    endDate: '2027-05-31',
    isPioneer: false,
    isInMemoriam: false,
    historicalNotes:
      'DOP Board Structure Pillar (Pillar 4) — overseeing Zone Board stewardship, Secretariat records, financial stewardship, and historical leadership archiving.',
    recordedBy: 'ZET',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },
  {
    id: 'mand-p4-finance',
    profileId: 'cp-dop-rhy-cla',
    leaderDisplayName: 'Rhy❤️Cla',
    entityType: 'couple',
    level: 'PILLAR',
    position: 'pillar_structure',
    zoneName: 'Diocese of Parañaque',
    termLabel: 'DOP Board Finance Couple (Structure Pillar Member)',
    startDate: '2024-06-01',
    endDate: '2027-05-31',
    isPioneer: false,
    isInMemoriam: false,
    historicalNotes:
      'Member of the DOP Board Structure Pillar serving as DOP Board Finance Couple — managing Weekend financial ledgers, reservations, and treasury stewardship.',
    recordedBy: 'ZET',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },

  // Pioneer & Historical DOP Leaders (from WWME DOP Master Directory)
  {
    id: 'mand-pioneer-dop-1976',
    profileId: 'cp-dop-001',
    leaderDisplayName: 'Dado❤️Cory Hipolito',
    entityType: 'couple',
    level: 'ZET',
    position: 'zet_couple',
    zoneName: 'Diocese of Parañaque',
    termLabel: 'Nov 1976 Pioneer Couple',
    startDate: '1976-11-01',
    endDate: '1982-12-31',
    isPioneer: true,
    isInMemoriam: false,
    historicalNotes:
      'Pioneer Diocese of Parañaque couple (WWME DOP NOV \'76) who helped nurture the earliest communities and Weekend presenting teams.',
    recordedBy: 'Historical Secretariat Archive',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },
  {
    id: 'mand-pioneer-net-1979-priest',
    profileId: 'cp-pioneer-fr-ruben',
    leaderDisplayName: 'Rev. Fr. Ruben Tanseco, SJ',
    entityType: 'clergy_religious',
    level: 'NET',
    position: 'net_priest',
    zoneName: 'National Secretariat (Philippines)',
    termLabel: '1979–1982 Pioneer Mandate',
    startDate: '1979-01-01',
    endDate: '1982-12-31',
    isPioneer: true,
    isInMemoriam: true,
    historicalNotes:
      'Pioneer National Ecclesial Priest whose pastoral vision anchored WWME Philippines in Filipino family spirituality and the Sacrament of Matrimony.',
    recordedBy: 'Historical Secretariat Archive',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2024-06-01T08:00:00+08:00',
  },
  {
    id: 'mand-pioneer-dop-1982',
    profileId: 'cp-dop-010',
    leaderDisplayName: 'Bob❤️Amy Dela Cruz',
    entityType: 'couple',
    level: 'ZET',
    position: 'zet_couple',
    zoneName: 'Diocese of Parañaque',
    termLabel: 'May 1982 Pioneer Couple',
    startDate: '1982-05-01',
    endDate: '1987-05-31',
    isPioneer: true,
    isInMemoriam: false,
    historicalNotes:
      'Pioneer Diocese of Parañaque couple (WWME DOP MAY \'82) who spearheaded parish outreach and mentored presenting teams.',
    recordedBy: 'Historical Secretariat Archive',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-01T08:00:00+08:00',
  },
];
