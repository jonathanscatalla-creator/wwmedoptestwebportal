import type {
  BoardProfile,
  CanonicalPillar,
  ModuleKey,
  StructurePortfolio,
  UserRole,
} from '@/types/communio';

export interface RoleMeta {
  role: UserRole;
  label: string;
  shortLabel: string;
  pillar: string;
  description: string;
  accentClass: string;
}

export function isStructureRole(role: UserRole): boolean {
  return (
    role === 'pillar_structure' ||
    role === 'pillar_structure_secretariat' ||
    role === 'pillar_structure_finance' ||
    role === 'pillar_structure_governance'
  );
}

export function getStructurePortfolioForRole(
  role: UserRole
): StructurePortfolio | 'all' | null {
  if (role === 'pillar_structure_secretariat') return 'secretariat';
  if (role === 'pillar_structure_finance') return 'finance';
  if (role === 'pillar_structure_governance') return 'governance';
  if (role === 'pillar_structure' || role === 'zet_couple' || role === 'zet_priest') {
    return 'all';
  }
  return null;
}

export const ROLE_METADATA: Record<UserRole, RoleMeta> = {
  zet_couple: {
    role: 'zet_couple',
    label: 'ZET Couple',
    shortLabel: 'ZET Couple',
    pillar: 'Zone Ecclesial Team',
    description:
      'Full stewardship across all Four Pillars, Board approvals, financial summaries, and spiritual direction.',
    accentClass: 'bg-[#CB333B] text-white',
  },
  zet_priest: {
    role: 'zet_priest',
    label: 'ZET Priest / Spiritual Director',
    shortLabel: 'ZET Priest',
    pillar: 'Zone Ecclesial Team',
    description:
      'Pastoral accompaniment, liturgy planner, board agendas, and exclusive care for the confidential safeguarding file.',
    accentClass: 'bg-[#53565A] text-[#F0B323]',
  },
  pillar_weekend: {
    role: 'pillar_weekend',
    label: 'Pillar 1: The Encounter',
    shortLabel: 'P1 • Encounter',
    pillar: 'Pillar 1: The Encounter (Weekend Experience & Registration)',
    description:
      'Candidate inviting & registration, Weekend preparations & venue arrangements, rooming, nametags, auxiliary service teams, and Sunday Salubong.',
    accentClass: 'bg-[#CB333B] text-white',
  },
  pillar_teams: {
    role: 'pillar_teams',
    label: 'Pillar 2: Commissioning',
    shortLabel: 'P2 • Mission',
    pillar: 'Pillar 2: Commissioning (Presenting Teams & Formation)',
    description:
      'Pre-team discernment journey, Deeper Weekend coordination, talk workshopping & mentoring guide (Sets 1–3), and rookie weekend tracking.',
    accentClass: 'bg-[#00A3AD] text-white',
  },
  pillar_community: {
    role: 'pillar_community',
    label: 'Pillar 3: Hearts Burning',
    shortLabel: 'P3 • Community',
    pillar: 'Pillar 3: Hearts Burning (Daily 10/10, Love Circles & Renewal)',
    description:
      'Daily 10/10 Dialogue, Love Circles / Living Cells, 4th-Night reunions, community gatherings, and pastoral prayer & support.',
    accentClass: 'bg-emerald-700 text-white',
  },
  pillar_structure: {
    role: 'pillar_structure',
    label: 'Pillar 4: Faithful Stewardship (All Portfolios)',
    shortLabel: 'P4 • Stewardship',
    pillar: 'Pillar 4: Faithful Stewardship (Governance, Finance, Safety & Archives)',
    description:
      'Combined Pillar 4 stewardship across Entrusted Resources, Safe & Sound, Living Record, and Accountable Leadership.',
    accentClass: 'bg-amber-700 text-white',
  },
  pillar_structure_secretariat: {
    role: 'pillar_structure_secretariat',
    label: 'Pillar 4: Faithful Stewardship — Accountable Leadership',
    shortLabel: 'P4 • Leadership',
    pillar: 'Pillar 4: Faithful Stewardship — Secretariat & Leadership',
    description:
      'Stewards Zone Board agendas & minutes, Semiannual Zone Reports to NET, Master Roster & 7-day Claim Links, and Outlines/Archives.',
    accentClass: 'bg-amber-700 text-white',
  },
  pillar_structure_finance: {
    role: 'pillar_structure_finance',
    label: 'Pillar 4: Faithful Stewardship — Entrusted Resources',
    shortLabel: 'P4 • Resources',
    pillar: 'Pillar 4: Faithful Stewardship — Finance & Resources',
    description:
      'Stewards the Diocesan Treasury Ledger, Annual Budget, Weekend Financial Report audits & collation, and civil/canonical filings.',
    accentClass: 'bg-emerald-800 text-white',
  },
  pillar_structure_governance: {
    role: 'pillar_structure_governance',
    label: 'Pillar 4: Faithful Stewardship — Safe & Sound',
    shortLabel: 'P4 • Safe & Sound',
    pillar: 'Pillar 4: Faithful Stewardship — Governance & Safety',
    description:
      'Stewards Board & Ad Hoc Committees, Safeguarding / Good Treatment & Care vault, RA 10173 Data Privacy checks, Bishop liaison, and Leadership Transmission.',
    accentClass: 'bg-[#53565A] text-white',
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
    phone: '',
    email: 'jonathan.s.catalla@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-zet-priest',
    coupleNickname: 'ZET Ecclesial Priest',
    priestTitle: 'ZET Priest',
    role: 'zet_priest',
    phone: '',
    email: '',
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
    phone: '',
    email: 'jonathan.s.catalla@gmail.com',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-community',
    husbandName: 'Jonathan Catalla',
    wifeName: 'Eden Marie Catalla',
    coupleNickname: 'Jonathan❤️Eden (Interim)',
    role: 'pillar_community',
    phone: '',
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
    id: 'prof-pillar-structure-secretariat',
    husbandName: 'Enjie Vargas',
    wifeName: 'Edna Vargas',
    coupleNickname: 'Enjie❤️Edna',
    role: 'pillar_structure_secretariat',
    phone: '',
    email: 'secretariat@wwmedop.org',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-structure-finance',
    husbandName: 'Rico Mendoza',
    wifeName: 'Tess Mendoza',
    coupleNickname: 'Rico❤️Tess',
    role: 'pillar_structure_finance',
    phone: '',
    email: 'finance@wwmedop.org',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-pillar-structure-governance',
    husbandName: 'Allan Santos',
    wifeName: 'Bettina Santos',
    coupleNickname: 'Allan❤️Bettina',
    role: 'pillar_structure_governance',
    phone: '',
    email: 'governance@wwmedop.org',
    homeParish: 'Diocese of Parañaque',
  },
  {
    id: 'prof-presenting-team',
    husbandName: 'Dado Hipolito',
    wifeName: 'Cory Hipolito',
    coupleNickname: 'Dado❤️Cory',
    role: 'presenting_team',
    phone: '',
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
      return '/zet';
    case 'pillar_weekend':
      return '/weekend';
    case 'pillar_teams':
      return '/teams';
    case 'pillar_community':
      return '/community';
    case 'pillar_structure':
    case 'pillar_structure_secretariat':
    case 'pillar_structure_finance':
    case 'pillar_structure_governance':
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
      return 'Pillar 1: The Encounter';
    case 'pillar_teams':
      return 'Pillar 2: Commissioning';
    case 'pillar_community':
      return 'Pillar 3: Hearts Burning';
    case 'pillar_structure':
      return 'Pillar 4: Faithful Stewardship';
    case 'pillar_structure_secretariat':
      return 'Pillar 4: Faithful Stewardship (Secretariat)';
    case 'pillar_structure_finance':
      return 'Pillar 4: Faithful Stewardship (Finance)';
    case 'pillar_structure_governance':
      return 'Pillar 4: Faithful Stewardship (Governance & Care)';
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
 * - ZET: All user interfaces (ZET, the Four Pillars including the 3 Pillar 4 couples, Presenting Team, Encountered Member).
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
      'pillar_structure_secretariat',
      'pillar_structure_finance',
      'pillar_structure_governance',
      'pillar_structure',
      'presenting_team',
      'encountered_member',
    ];
  }
  if (tier === 'pillar') {
    return [authenticatedRole, 'presenting_team', 'encountered_member'];
  }
  return [authenticatedRole];
}

export function canAccessConfidentialVault(role: UserRole): boolean {
  return (
    role === 'zet_priest' ||
    role === 'zet_couple' ||
    role === 'pillar_structure_governance' ||
    role === 'pillar_structure'
  );
}

/**
 * Strict Financial Isolation Guard:
 * Treasury balances, Weekend financial handoffs, Scholarship Care Fund amounts,
 * and Expense Claim peso figures are strictly restricted to Finance Couple and ZET.
 */
export function canAccessFinanceStewardship(role: UserRole): boolean {
  return (
    role === 'zet_couple' ||
    role === 'zet_priest' ||
    role === 'pillar_structure_finance'
  );
}

/**
 * Role guard for Pillar 4 Governance, Safe Environment, Data Privacy, and Living Record.
 */
export function canAccessStructureStewardship(role: UserRole): boolean {
  return (
    role === 'zet_couple' ||
    role === 'zet_priest' ||
    role === 'pillar_structure' ||
    role === 'pillar_structure_secretariat' ||
    role === 'pillar_structure_finance' ||
    role === 'pillar_structure_governance'
  );
}

export function canEditModule(role: UserRole, module: ModuleKey): boolean {
  if (module === 'safeguarding') {
    return canAccessConfidentialVault(role);
  }
  if (module === 'zet_approvals') {
    return role === 'zet_couple' || role === 'zet_priest';
  }
  if (module === 'my_profile' || module === 'member_portal') {
    return true;
  }
  if (module === 'team_portal') {
    return (
      role === 'zet_couple' ||
      role === 'zet_priest' ||
      role === 'pillar_weekend' ||
      role === 'pillar_teams' ||
      role === 'presenting_team'
    );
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
      return isStructureRole(role);
    case 'finance':
      return role === 'pillar_structure_finance' || role === 'pillar_structure';
    case 'secretariat':
      return role === 'pillar_structure_secretariat' || role === 'pillar_structure';
    case 'scheduler':
      return (
        isStructureRole(role) ||
        role === 'pillar_weekend' ||
        role === 'pillar_teams' ||
        role === 'pillar_community'
      );
    case 'profiles':
      return (
        role === 'pillar_weekend' ||
        role === 'pillar_community' ||
        role === 'pillar_structure_secretariat' ||
        role === 'pillar_structure'
      );
    case 'messenger':
    case 'library':
    case 'overview':
      return getAccessTier(role) === 'pillar';
    default:
      return false;
  }
}
