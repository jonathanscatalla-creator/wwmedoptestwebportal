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
    historicalNotes: 'Zone Ecclesial Team Couple — Diocese of Parañaque.',
    recordedBy: 'ZET',
    createdAt: '2024-06-01T08:00:00+08:00',
    updatedAt: '2026-12-23T08:00:00+08:00',
  },
];
