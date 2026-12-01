import type { BoardProfile, CanonicalPillar, ModuleKey, UserRole } from '@/types/communio';

export interface RoleMeta {
  role: UserRole;
  label: string;
  shortLabel: string;
  pillar: string;
  description: string;
  accentClass: string;
}

export const ROLE_METADATA: Record<UserRole, RoleMeta> = {
  zet_couple: {
    role: 'zet_couple',
    label: 'ZET Couple',
    shortLabel: 'ZET Couple',
    pillar: 'Zone Ecclesial Team',
    description:
      'Super-admin master credentials across all Four Pillars, Board approvals, financial summaries, and spiritual direction.',
    accentClass: 'bg-[#CB333B] text-white',
  },
  zet_priest: {
    role: 'zet_priest',
    label: 'ZET Priest / Spiritual Director',
    shortLabel: 'ZET Priest',
    pillar: 'Zone Ecclesial Team',
    description:
      'Pastoral oversight, liturgy planner, board agendas, and exclusive access to the confidential safeguarding care vault.',
    accentClass: 'bg-[#53565A] text-[#F0B323]',
  },
  pillar_weekend: {
    role: 'pillar_weekend',
    label: 'Pillar 1: The Weekend',
    shortLabel: 'Pillar 1 (Weekend)',
    pillar: 'Pillar 1: The Weekend',
    description:
      'Candidate recruitment & inviting, Weekend staging & logistics, rooming, nametags, auxiliary service teams, and Sunday Salubong.',
    accentClass: 'bg-[#CB333B] text-white',
  },
  pillar_teams: {
    role: 'pillar_teams',
    label: 'Pillar 2: Teams',
    shortLabel: 'Pillar 2 (Teams)',
    pillar: 'Pillar 2: Weekend Presenting Teams',
    description:
      'Pre-team discernment pipeline, Deeper Weekend coordination, talk workshopping & mentoring matrix (Sets 1–3), and rookie weekend tracking.',
    accentClass: 'bg-[#00A3AD] text-white',
  },
  pillar_community: {
    role: 'pillar_community',
    label: 'Pillar 3: Community',
    shortLabel: 'Pillar 3 (Community)',
    pillar: 'Pillar 3: Community (Sunday Night)',
    description:
      'Post-Weekend 4th-Night reunions, Love Circles / Living Cells, 90-day Dialogue Journey, LCDJ enrichments, and major diocesan gatherings.',
    accentClass: 'bg-emerald-700 text-white',
  },
  pillar_structure: {
    role: 'pillar_structure',
    label: 'Pillar 4: Structure',
    shortLabel: 'Pillar 4 (Structure)',
    pillar: 'Pillar 4: Structure ("Organize Our Love")',
    description:
      'Zone Board governance & potluck table, Financial stewardship & P&L ledgers, Secretariat & Outline Library, and Safe Environment compliance.',
    accentClass: 'bg-amber-700 text-white',
  },
  presenting_team: {
    role: 'presenting_team',
    label: 'Member (Presenting Team)',
    shortLabel: 'Team Member',
    pillar: 'Assigned Weekend Team',
    description:
      'Check the status of your assigned Weekend and make minor updates to that Weekend, including participating couple details.',
    accentClass: 'bg-[#00A3AD] text-white',
  },
  encountered_member: {
    role: 'encountered_member',
    label: 'Encountered (Non-Team)',
    shortLabel: 'Member',
    pillar: 'WWME Community Member',
    description:
      'View WWME DOP Weekend schedules and update your own conjugal or individual profile.',
    accentClass: 'bg-stone-600 text-white',
  },
};

export const DEMO_BOARD_PROFILES: BoardProfile[] = [
  {
    id: 'prof-zet-couple',
    husbandName: 'Jonathan Catalla',
    wifeName: 'Eden Marie Catalla',
    coupleNickname: 'Jonathan❤️Eden',
    role: 'zet_couple',
    phone: '0998-5876173',
    email: 'jonathan.s.catalla@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-zet-priest',
    coupleNickname: 'Fr. Edgar Moron',
    priestTitle: 'Fr. Edgar',
    role: 'zet_priest',
    phone: '0920-6722029',
    email: 'fathereguys@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-weekend',
    husbandName: 'Johann Kristian T. Mangussad',
    wifeName: 'Analyn P. Mangussad',
    coupleNickname: 'Jay❤️Ana',
    role: 'pillar_weekend',
    phone: '',
    email: 'johannmangussad@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-teams',
    husbandName: 'Jonathan Catalla',
    wifeName: 'Eden Marie Catalla',
    coupleNickname: 'Jonathan❤️Eden (Interim)',
    role: 'pillar_teams',
    phone: '0998-5876173',
    email: 'jonathan.s.catalla@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-community',
    husbandName: 'Jonathan Catalla',
    wifeName: 'Eden Marie Catalla',
    coupleNickname: 'Jonathan❤️Eden (Interim)',
    role: 'pillar_community',
    phone: '0998-5876173',
    email: 'jonathan.s.catalla@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-structure',
    husbandName: 'Enjie Vargas',
    wifeName: 'Edna Vargas',
    coupleNickname: 'Enjie❤️Edna',
    role: 'pillar_structure',
    phone: '',
    email: 'structure@wwmedop.org',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-presenting-team',
    husbandName: 'Dado Hipolito',
    wifeName: 'Cory Hipolito',
    coupleNickname: 'Dado❤️Cory',
    role: 'presenting_team',
    phone: '0917-3183083',
    email: 'dadohipolito@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-encountered-member',
    husbandName: 'Eric Saclamitao',
    wifeName: 'Judy Saclamitao',
    coupleNickname: 'Eric❤️Judy',
    role: 'encountered_member',
    phone: '',
    email: 'member@wwmedop.org',
    homeParish: 'Diocese of Parañaque',
  },
];

export type AccessTier = 'zet' | 'pillar' | 'presenting_team' | 'encountered';

export function getAccessTier(role: UserRole): AccessTier {
  if (role === 'zet_couple' || role === 'zet_priest') return 'zet';
  if (role === 'presenting_team') return 'presenting_team';
  if (role === 'encountered_member') return 'encountered';
  return 'pillar';
}

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'zet_couple':
    case 'zet_priest':
      return '/';
    case 'pillar_weekend':
      return '/weekend';
    case 'pillar_teams':
      return '/teams';
    case 'pillar_community':
      return '/community';
    case 'pillar_structure':
      return '/structure';
    case 'presenting_team':
      return '/team-portal';
    case 'encountered_member':
      return '/member-portal';
  }
}

export function getCanonicalPillarLabel(pillarRole?: string): string {
  switch (pillarRole) {
    case 'pillar_weekend':
      return 'Pillar 1: The Weekend';
    case 'pillar_teams':
      return 'Pillar 2: Teams';
    case 'pillar_community':
      return 'Pillar 3: Community';
    case 'pillar_structure':
      return 'Pillar 4: Structure';
    case 'zet_couple':
      return 'Zone Ecclesial Team (Couple)';
    case 'zet_priest':
      return 'Zone Ecclesial Team (Priest)';
    case 'presenting_team':
      return 'Member (Presenting Team)';
    default:
      return 'Community Member';
  }
}

export const CANONICAL_PILLARS: CanonicalPillar[] = [
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
];

/**
 * Returns the list of user-interface views an authenticated user is permitted to switch into:
 * - ZET: All user interfaces (ZET, the Four Pillars, Presenting Team, Encountered Member).
 * - Pillars: All non-ZET interfaces (Four Pillars, Presenting Team, Encountered Member) — never ZET.
 * - Presenting Team / Encountered Member: Only their own interface.
 */
export function getSwitchableRolesForAuthenticatedRole(authenticatedRole: UserRole): UserRole[] {
  const tier = getAccessTier(authenticatedRole);
  if (tier === 'zet') {
    return [
      'zet_couple',
      'zet_priest',
      'pillar_weekend',
      'pillar_teams',
      'pillar_community',
      'pillar_structure',
      'presenting_team',
      'encountered_member',
    ];
  }
  if (tier === 'pillar') {
    return [
      'pillar_weekend',
      'pillar_teams',
      'pillar_community',
      'pillar_structure',
      'presenting_team',
      'encountered_member',
    ];
  }
  return [authenticatedRole];
}

export function canAccessConfidentialVault(role: UserRole): boolean {
  return role === 'zet_priest' || role === 'pillar_structure';
}

export function canEditModule(role: UserRole, module: ModuleKey): boolean {
  if (module === 'safeguarding') {
    return role === 'zet_priest' || role === 'pillar_structure';
  }
  if (module === 'zet_approvals') {
    return role === 'zet_couple' || role === 'zet_priest';
  }
  if (module === 'my_profile' || module === 'member_portal') {
    return true;
  }
  if (module === 'team_portal') {
    return role === 'zet_couple' || role === 'zet_priest' || role === 'pillar_weekend' || role === 'pillar_teams' || role === 'presenting_team';
  }
  if (module === 'pillar_workspace') {
    return getAccessTier(role) === 'zet' || getAccessTier(role) === 'pillar';
  }
  if (role === 'zet_couple' || role === 'zet_priest') return true;
  switch (module) {
    case 'weekend':
      return role === 'pillar_weekend' || role === 'presenting_team';
    case 'teams':
      return role === 'pillar_teams';
    case 'community':
    case 'continuity':
      return role === 'pillar_community';
    case 'structure':
    case 'finance':
    case 'secretariat':
      return role === 'pillar_structure';
    case 'scheduler':
      return role === 'pillar_structure' || role === 'pillar_weekend' || role === 'pillar_teams' || role === 'pillar_community';
    case 'profiles':
      return role === 'pillar_weekend' || role === 'pillar_community' || role === 'pillar_structure';
    case 'messenger':
    case 'library':
    case 'overview':
      return getAccessTier(role) === 'pillar';
    default:
      return false;
  }
}
