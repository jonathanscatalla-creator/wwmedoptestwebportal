import type { BoardProfile, ModuleKey, UserRole } from '@/types/communio';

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
    description: 'Full read/write across all operational modules, approvals, financial summaries, and board agendas.',
    accentClass: 'bg-[#CB333B] text-white',
  },
  zet_priest: {
    role: 'zet_priest',
    label: 'ZET Priest / Spiritual Director',
    shortLabel: 'ZET Priest',
    pillar: 'Zone Ecclesial Team',
    description: 'Pastoral oversight, liturgy planner, board agendas, and exclusive access to the confidential safeguarding care vault.',
    accentClass: 'bg-[#53565A] text-[#F0B323]',
  },
  pillar_weekend: {
    role: 'pillar_weekend',
    label: 'Pre-Weekend / Weekend Pillar',
    shortLabel: 'Weekend',
    pillar: 'Weekend Journey',
    description: 'Full access to Candidate Couples, Presenting Team Rosters, Bell Ringer schedules, Rooming lists, and 24-Hour Prayer Vigil.',
    accentClass: 'bg-blue-700 text-white',
  },
  pillar_continuity: {
    role: 'pillar_continuity',
    label: 'Post-Weekend / Continuity Pillar',
    shortLabel: 'Continuity',
    pillar: 'Community & Formation',
    description: 'Full access to Encountered Couples directory, Love Circles/Spirals, LCDJ modules, and Presenting Team Discernment.',
    accentClass: 'bg-emerald-700 text-white',
  },
  pillar_finance: {
    role: 'pillar_finance',
    label: 'Finance Pillar',
    shortLabel: 'Finance',
    pillar: 'Financial Stewardship',
    description: 'Full access to Weekend Stewardship summaries, Love Offering ledgers, and financial stewardship reports.',
    accentClass: 'bg-amber-700 text-white',
  },
  pillar_secretariat: {
    role: 'pillar_secretariat',
    label: 'Secretariat Pillar',
    shortLabel: 'Secretariat',
    pillar: 'Board Administration',
    description: 'Full access to Board Calendar, Meeting Minutes, Attendance, Action Items, and Google Drive archive synchronization.',
    accentClass: 'bg-slate-700 text-white',
  },
  safeguarding: {
    role: 'safeguarding',
    label: 'Safeguarding Officer',
    shortLabel: 'Safeguarding',
    pillar: 'Safe Environment & Vault',
    description: 'Access to venue safe-environment checklists and strictly confidential incident logs (canonical/legal privacy).',
    accentClass: 'bg-rose-800 text-white',
  },
};

export const DEMO_BOARD_PROFILES: BoardProfile[] = [
  {
    id: 'prof-zet-couple',
    husbandName: 'Jonathan Mendoza',
    wifeName: 'Eden Mendoza',
    coupleNickname: 'Jonathan❤️Eden',
    role: 'zet_couple',
    phone: '+63 917 512 8841',
    email: 'zet.couple@wwmedop.org',
    homeParish: "St. Andrew's Cathedral, Parañaque",
  },
  {
    id: 'prof-zet-priest',
    coupleNickname: 'Msgr. Rolly Agustin',
    priestTitle: 'Msgr. Rolly',
    role: 'zet_priest',
    phone: '+63 917 801 2219',
    email: 'zet.priest@wwmedop.org',
    homeParish: 'Presentation of the Child Jesus, BF Homes',
  },
  {
    id: 'prof-weekend',
    husbandName: 'Dado Villanueva',
    wifeName: 'Cory Villanueva',
    coupleNickname: 'Dado❤️Cory',
    role: 'pillar_weekend',
    phone: '+63 918 441 9023',
    email: 'weekend@wwmedop.org',
    homeParish: 'Our Lady of Peace, San Dionisio',
  },
  {
    id: 'prof-continuity',
    husbandName: 'Manny Bautista',
    wifeName: 'Tessie Bautista',
    coupleNickname: 'Manny❤️Tessie',
    role: 'pillar_continuity',
    phone: '+63 917 302 5541',
    email: 'continuity@wwmedop.org',
    homeParish: 'St. Joseph Parish, Las Piñas',
  },
  {
    id: 'prof-finance',
    husbandName: 'Rico Santos',
    wifeName: 'Liza Santos',
    coupleNickname: 'Rico❤️Liza',
    role: 'pillar_finance',
    phone: '+63 917 654 3310',
    email: 'finance@wwmedop.org',
    homeParish: 'San Antonio de Padua, Better Living',
  },
  {
    id: 'prof-secretariat',
    husbandName: 'Bong Reyes',
    wifeName: 'Marites Reyes',
    coupleNickname: 'Bong❤️Marites',
    role: 'pillar_secretariat',
    phone: '+63 917 992 1408',
    email: 'secretariat@wwmedop.org',
    homeParish: 'Resurrection of Our Lord, BF Homes',
  },
  {
    id: 'prof-safeguarding',
    husbandName: 'Atty. Noel Cruz',
    wifeName: 'Dra. Grace Cruz',
    coupleNickname: 'Noel❤️Grace',
    role: 'safeguarding',
    phone: '+63 917 770 4092',
    email: 'safeguarding@wwmedop.org',
    homeParish: 'Mary Queen of Apostles, San Antonio',
  },
];

export function canAccessConfidentialVault(role: UserRole): boolean {
  return role === 'zet_priest' || role === 'safeguarding';
}

export function canEditModule(role: UserRole, module: ModuleKey): boolean {
  if (module === 'safeguarding') {
    return role === 'zet_priest' || role === 'safeguarding';
  }
  if (role === 'zet_couple') return true;
  switch (module) {
    case 'weekend':
      return role === 'pillar_weekend' || role === 'zet_priest';
    case 'continuity':
      return role === 'pillar_continuity' || role === 'zet_priest';
    case 'finance':
      return role === 'pillar_finance';
    case 'secretariat':
      return role === 'pillar_secretariat' || role === 'zet_priest';
    case 'scheduler':
      return (
        role === 'zet_priest' ||
        role === 'pillar_secretariat' ||
        role === 'pillar_weekend' ||
        role === 'pillar_continuity'
      );
    case 'profiles':
      return role === 'pillar_weekend' || role === 'pillar_continuity' || role === 'zet_priest';
    case 'messenger':
      return true;
    case 'library':
      return true;
    case 'overview':
      return true;
    default:
      return false;
  }
}
