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
    personaName: 'ZET Ecclesial Priest',
    subtitle: 'Zone Ecclesial Team Priest · Diocese of Parañaque',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
  },
  {
    id: 'pillar_weekend',
    label: 'Pillar 1 — The Encounter',
    shortLabel: 'Pillar 1 · Encounter',
    group: 'The Four Pillars',
    role: 'pillar_weekend',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Pillar 1 Coordinator Couple',
    subtitle: 'Pillar 1 Coordinators · The Encounter',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
  },
  {
    id: 'pillar_teams',
    label: 'Pillar 2 — Commissioning',
    shortLabel: 'Pillar 2 · Commissioning',
    group: 'The Four Pillars',
    role: 'pillar_teams',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Pillar 2 Coordinator Couple',
    subtitle: 'Pillar 2 Coordinators · Commissioning',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
  },
  {
    id: 'pillar_community',
    label: 'Pillar 3 — Hearts Burning',
    shortLabel: 'Pillar 3 · Hearts Burning',
    group: 'The Four Pillars',
    role: 'pillar_community',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Pillar 3 Coordinator Couple',
    subtitle: 'Pillar 3 Coordinators · Hearts Burning',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
  },
  {
    id: 'pillar_structure_secretariat',
    label: 'Pillar 4 — Faithful Stewardship (Secretariat)',
    shortLabel: 'Pillar 4 · Secretariat',
    group: 'The Four Pillars',
    role: 'pillar_structure_secretariat',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Pillar 4 Secretariat Couple',
    subtitle: 'Pillar 4 Secretariat Couple · Faithful Stewardship',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
  },
  {
    id: 'pillar_structure_finance',
    label: 'Pillar 4 — Faithful Stewardship (Finance)',
    shortLabel: 'Pillar 4 · Finance',
    group: 'The Four Pillars',
    role: 'pillar_structure_finance',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Pillar 4 Finance Couple',
    subtitle: 'Pillar 4 Finance Couple · Diocesan Treasury Stewardship',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
  },
  {
    id: 'pillar_structure_governance',
    label: 'Pillar 4 — Faithful Stewardship (Governance & Care)',
    shortLabel: 'Pillar 4 · Governance',
    group: 'The Four Pillars',
    role: 'pillar_structure_governance',
    vocation: 'couple',
    hasWrittenTalks: true,
    memberTierOverride: null,
    personaName: 'Pillar 4 Governance Couple',
    subtitle: 'Pillar 4 Governance & Safeguarding Couple',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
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
    personaName: 'Presenting Team Couple',
    subtitle: 'Commissioned Presenting Team Couple · Tier A',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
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
    personaName: 'Presenting Team Priest',
    subtitle: 'Presenting Team Priest · AO2019 Talks Ready',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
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
    personaName: 'New Presenting Priest',
    subtitle: 'Presenting Team Priest · Starting Talk Writing',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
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
    personaName: 'Discerned Pre-Team Couple',
    subtitle: 'Discerned Pre-Team Couple · Formation Journey (Tier B)',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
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
    personaName: 'Encountered Couple',
    subtitle: 'Encountered Couple · Love Circle & Community (Tier C)',
    parish: 'Diocese of Parañaque',
    originalWeekendLabel: 'WWME Diocese of Parañaque',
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
