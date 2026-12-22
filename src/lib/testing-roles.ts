import type { MemberPortalTier } from '@/lib/member-portal-tier';
import type { CommunityProfile, UserRole } from '@/types/communio';

export type TestRoleVocation = 'couple' | 'priest';

export type TestRolePresetId =
  | 'zet_couple'
  | 'zet_priest'
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure_secretariat'
  | 'pillar_structure_finance'
  | 'pillar_structure_governance'
  | 'presenting_team_couple'
  | 'presenting_team_priest_talks'
  | 'presenting_team_priest_no_talks'
  | 'discerned_pre_team_couple'
  | 'encountered_couple';

export interface TestRolePreset {
  id: TestRolePresetId;
  label: string;
  shortLabel: string;
  group: 'Zone Ecclesial Team' | 'The Four Pillars' | 'Presenting Teams (Tier A)' | 'Encountered Couples (Tiers B & C)';
  role: UserRole;
  vocation: TestRoleVocation;
  hasWrittenTalks: boolean;
  memberTierOverride: MemberPortalTier | null;
  personaName: string;
  subtitle: string;
  parish: string;
  originalWeekendLabel: string;
}

export const TEST_ROLE_PRESETS: TestRolePreset[] = [
  {
    id: 'zet_couple',
    label: 'ZET Couple',
    shortLabel: 'ZET Couple',
    group: 'Zone Ecclesial Team',
    role: 'zet_couple',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Jonathan & Eden Catalla',
    subtitle: 'Zone Ecclesial Team · Diocese of Parañaque',
    parish: 'St. Joseph Parish, Las Piñas',
    originalWeekendLabel: "WWME DOP Mar '19",
  },
  {
    id: 'zet_priest',
    label: 'ZET Priest',
    shortLabel: 'ZET Priest',
    group: 'Zone Ecclesial Team',
    role: 'zet_priest',
    vocation: 'priest',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Fr. Edgar Moron',
    subtitle: 'Zone Ecclesial Team Priest · Diocese of Parañaque',
    parish: 'Diocese of Parañaque Chancery',
    originalWeekendLabel: "WWME DOP Nov '17",
  },
  {
    id: 'pillar_weekend',
    label: 'Pillar 1 — Weekend',
    shortLabel: 'Pillar 1 · Weekend',
    group: 'The Four Pillars',
    role: 'pillar_weekend',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Jay & Ana Mendoza',
    subtitle: 'Pillar 1 Coordinators · The Weekend Experience',
    parish: 'Resurrection of Our Lord Parish, BF Homes',
    originalWeekendLabel: "WWME DOP Aug '18",
  },
  {
    id: 'pillar_teams',
    label: 'Pillar 2 — Teams & Formation',
    shortLabel: 'Pillar 2 · Teams',
    group: 'The Four Pillars',
    role: 'pillar_teams',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Rico & Grace Villanueva',
    subtitle: 'Pillar 2 Coordinators · Teams & Formation',
    parish: 'Presentation of the Child Jesus Parish',
    originalWeekendLabel: "WWME DOP May '16",
  },
  {
    id: 'pillar_community',
    label: 'Pillar 3 — Community',
    shortLabel: 'Pillar 3 · Community',
    group: 'The Four Pillars',
    role: 'pillar_community',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Manny & Tess Bautista',
    subtitle: 'Pillar 3 Coordinators · Community & Love Circles',
    parish: 'San Antonio de Padua Parish, Parañaque',
    originalWeekendLabel: "WWME DOP Oct '15",
  },
  {
    id: 'pillar_structure_secretariat',
    label: 'Pillar 4 — Structure (Secretariat)',
    shortLabel: 'Pillar 4 · Secretariat',
    group: 'The Four Pillars',
    role: 'pillar_structure_secretariat',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Jun & Liza Soriano',
    subtitle: 'Pillar 4 Secretariat Couple · Organizing Our Love',
    parish: 'Mary Immaculate Parish, Las Piñas',
    originalWeekendLabel: "WWME DOP Feb '17",
  },
  {
    id: 'pillar_structure_finance',
    label: 'Pillar 4 — Structure (Finance)',
    shortLabel: 'Pillar 4 · Finance',
    group: 'The Four Pillars',
    role: 'pillar_structure_finance',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Bong & Maricel Navarro',
    subtitle: 'Pillar 4 Finance Couple · Diocesan Treasury Stewardship',
    parish: 'St. Jerome Emiliani & Sta. Susana Parish',
    originalWeekendLabel: "WWME DOP Nov '14",
  },
  {
    id: 'pillar_structure_governance',
    label: 'Pillar 4 — Structure (Governance & Care)',
    shortLabel: 'Pillar 4 · Governance',
    group: 'The Four Pillars',
    role: 'pillar_structure_governance',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Mon & Joy Evangelista',
    subtitle: 'Pillar 4 Governance & Safeguarding Couple',
    parish: 'Our Lady of the Abandoned Parish, Muntinlupa',
    originalWeekendLabel: "WWME DOP Jul '16",
  },
  {
    id: 'presenting_team_couple',
    label: 'Presenting Team — Couple',
    shortLabel: 'Presenting Couple',
    group: 'Presenting Teams (Tier A)',
    role: 'presenting_team',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: 'presenting_team',
    personaName: 'Paolo & Bianca Cruz',
    subtitle: 'Commissioned Presenting Team Couple · Tier A',
    parish: 'St. James the Great Parish, Alabang',
    originalWeekendLabel: "WWME DOP Sep '21",
  },
  {
    id: 'presenting_team_priest_talks',
    label: 'Presenting Team — Priest (Has Talks)',
    shortLabel: 'Priest · Has Talks',
    group: 'Presenting Teams (Tier A)',
    role: 'presenting_team',
    vocation: 'priest',
    hasWrittenTalks: true,
    memberTierOverride: 'presenting_team',
    personaName: 'Fr. Lorenz Talangan, CM',
    subtitle: 'Presenting Team Priest · AO2019 Talks Ready',
    parish: 'St. Vincent de Paul Parish',
    originalWeekendLabel: "WWME DOP Nov '20",
  },
  {
    id: 'presenting_team_priest_no_talks',
    label: 'Presenting Team — Priest (No Talks Yet)',
    shortLabel: 'Priest · No Talks Yet',
    group: 'Presenting Teams (Tier A)',
    role: 'presenting_team',
    vocation: 'priest',
    hasWrittenTalks: false,
    memberTierOverride: 'presenting_team',
    personaName: 'Fr. Marco Reyes',
    subtitle: 'Presenting Team Priest · Starting Talk Writing',
    parish: 'Cathedral Parish of St. Andrew, Parañaque',
    originalWeekendLabel: "WWME DOP Feb '25",
  },
  {
    id: 'discerned_pre_team_couple',
    label: 'Discerned Encountered Couple',
    shortLabel: 'Discerned Pre-Team',
    group: 'Encountered Couples (Tiers B & C)',
    role: 'encountered_member',
    vocation: 'couple',
    hasWrittenTalks: false,
    memberTierOverride: 'discerned_pre_team',
    personaName: 'Carlo & Bea Aquino',
    subtitle: 'Discerned Pre-Team Couple · Formation Journey (Tier B)',
    parish: 'Holy Family Parish, BF Almanza',
    originalWeekendLabel: "WWME DOP Aug '24",
  },
  {
    id: 'encountered_couple',
    label: 'Non-Discerned Encountered Couple',
    shortLabel: 'Encountered Couple',
    group: 'Encountered Couples (Tiers B & C)',
    role: 'encountered_member',
    vocation: 'couple',
    hasWrittenTalks: false,
    memberTierOverride: 'encountered_member',
    personaName: 'Miguel & Sofia Santos',
    subtitle: 'Encountered Couple · Love Circle & Community (Tier C)',
    parish: 'Our Lady of Grace Parish, Parañaque',
    originalWeekendLabel: "WWME DOP Nov '24",
  },
];

export function getTestRolePreset(id?: TestRolePresetId | null): TestRolePreset | null {
  if (!id) return null;
  return TEST_ROLE_PRESETS.find((p) => p.id === id) ?? null;
}

/**
 * Auth Bypass Flag for optional local testing only.
 * Defaults to `false` so visitors see the simulated WWME website splash (`WwmeSplashPage`)
 * with BOOK A WEEKEND & WWME WEB PORTAL buttons and must sign in to enter the portal.
 */
export function isAuthBypassEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_BYPASS_AUTH_FOR_TESTING;
  if (!raw) return false;
  return raw.toLowerCase() === 'true' || raw === '1';
}

/**
 * MASTER TOGGLE — Floating ZET Role-Switcher Dropdown (Testing Tool)
 * ------------------------------------------------------------------
 * Quick disable after testing:
 *   - Flip `ENABLE_FLOATING_ZET_ROLE_SWITCHER` to `false` below, OR
 *   - Set `NEXT_PUBLIC_ENABLE_ZET_ROLE_SWITCHER=false` in your environment.
 *
 * Full permanent removal after testing:
 *   1. Delete `<TestRoleSwitcher />` (and its import) in `src/components/layout/AppShell.tsx`
 *   2. Delete `src/components/layout/TestRoleSwitcher.tsx`
 */
export const ENABLE_FLOATING_ZET_ROLE_SWITCHER =
  process.env.NODE_ENV !== 'production';

export function isFloatingZetRoleSwitcherEnabled(): boolean {
  const raw = process.env.NEXT_PUBLIC_ENABLE_ZET_ROLE_SWITCHER;
  if (raw !== undefined && raw !== '') {
    return raw.toLowerCase() === 'true';
  }
  return ENABLE_FLOATING_ZET_ROLE_SWITCHER;
}

/**
 * Automatic vocation detection combining the active Testing Role preset, activeRole,
 * and signed-in CommunityProfile.
 */
export function resolveActiveVocation(params: {
  testRolePresetId?: TestRolePresetId | null;
  activeRole?: UserRole | null;
  profile?: CommunityProfile | null;
}): 'couple' | 'religious' {
  const preset = getTestRolePreset(params.testRolePresetId);
  if (preset) {
    return preset.vocation === 'priest' ? 'religious' : 'couple';
  }
  if (params.activeRole === 'zet_priest') return 'religious';
  if (params.profile?.entityType === 'clergy_religious') return 'religious';
  if (params.profile?.religiousTitle || params.profile?.religiousVocation) return 'religious';
  return 'couple';
}

/**
 * Determines whether the current active persona has written Priest/Team talks yet.
 */
export function resolveHasWrittenTalks(params: {
  testRolePresetId?: TestRolePresetId | null;
  profile?: CommunityProfile | null;
}): boolean {
  const preset = getTestRolePreset(params.testRolePresetId);
  if (preset) return preset.hasWrittenTalks;
  if (params.profile?.qualifiedTalkSets && params.profile.qualifiedTalkSets.length > 0) {
    return true;
  }
  if (params.profile?.ao2019UpdatedSets && params.profile.ao2019UpdatedSets.length > 0) {
    return true;
  }
  if (params.profile?.memberStatus === 'presenter') return true;
  return false;
}
