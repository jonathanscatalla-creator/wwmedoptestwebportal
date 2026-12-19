import type { UserRole } from '@/types/communio';

export type SidebarIconKey =
  | 'home'
  | 'dialogue'
  | 'crown'
  | 'approvals'
  | 'history'
  | 'weekend'
  | 'weekend_scheduler'
  | 'admin_report'
  | 'teams'
  | 'pre_teams'
  | 'deeper'
  | 'library'
  | 'community'
  | 'structure'
  | 'team_portal'
  | 'roster'
  | 'scheduler'
  | 'photos'
  | 'notifications'
  | 'profile';

export interface SidebarNavItem {
  id: string;
  label: string;
  href: string;
  icon: SidebarIconKey;
  badgeType?: 'unread_notifications';
}

export interface SidebarNavGroup {
  id: string;
  label: string;
  items: SidebarNavItem[];
}

/**
 * Returns strictly role-scoped Hub & Spoke navigation groups for the collapsible
 * left sidebar and mobile slide-over drawer. Mirrors RBAC across all 11 WWME roles.
 */
export function getSidebarNavGroups(
  role: UserRole,
  isClergyOrReligious = false
): SidebarNavGroup[] {
  const homeGroup: SidebarNavGroup = {
    id: 'home',
    label: 'Home',
    items: [
      { id: 'hub', label: 'Community Hub', href: '/member-portal', icon: 'home' },
      { id: 'dialogue', label: '10/10 Dialogue', href: '/dialogue', icon: 'dialogue' },
    ],
  };

  const stewardshipItems: SidebarNavItem[] = [];

  if (role === 'zet_couple' || role === 'zet_priest') {
    stewardshipItems.push(
      { id: 'zet', label: 'ZET Governance', href: '/zet', icon: 'crown' },
      { id: 'zet_approvals', label: 'ZET Approvals', href: '/zet-approvals', icon: 'approvals' },
      { id: 'weekend', label: 'P1 · The Encounter', href: '/weekend', icon: 'weekend' },
      { id: 'weekend_scheduler', label: 'Weekend Scheduler', href: '/weekend-scheduler', icon: 'weekend_scheduler' },
      { id: 'admin_report', label: 'Admin Reports', href: '/weekend-admin-report', icon: 'admin_report' },
      { id: 'teams', label: 'P2 · Commissioning', href: '/teams', icon: 'teams' },
      { id: 'community', label: 'P3 · Hearts Burning', href: '/community', icon: 'community' },
      { id: 'structure', label: 'P4 · Faithful Stewardship', href: '/structure', icon: 'structure' },
      { id: 'library', label: 'Outlines & Library', href: '/library', icon: 'library' },
      { id: 'audit_log', label: 'Cross-Pillar Audit Trail', href: '/audit-log', icon: 'history' }
    );
  } else if (role === 'pillar_weekend') {
    stewardshipItems.push(
      { id: 'weekend', label: 'P1 · The Encounter', href: '/weekend', icon: 'weekend' },
      { id: 'weekend_scheduler', label: 'Weekend Scheduler', href: '/weekend-scheduler', icon: 'weekend_scheduler' },
      { id: 'admin_report', label: 'Admin Reports', href: '/weekend-admin-report', icon: 'admin_report' }
    );
  } else if (role === 'pillar_teams') {
    stewardshipItems.push(
      { id: 'teams', label: 'P2 · Commissioning', href: '/teams', icon: 'teams' },
      { id: 'pre_teams', label: 'Discerning the Call', href: '/teams/pre-teams', icon: 'pre_teams' },
      { id: 'deeper', label: 'Deeper Weekend', href: '/teams/deeper', icon: 'deeper' },
      { id: 'library', label: 'Outlines & Library', href: '/library', icon: 'library' }
    );
  } else if (role === 'pillar_community') {
    stewardshipItems.push({
      id: 'community',
      label: 'P3 · Hearts Burning',
      href: '/community',
      icon: 'community',
    });
  } else if (
    role === 'pillar_structure' ||
    role === 'pillar_structure_secretariat' ||
    role === 'pillar_structure_finance' ||
    role === 'pillar_structure_governance'
  ) {
    stewardshipItems.push(
      { id: 'structure', label: 'P4 · Faithful Stewardship', href: '/structure', icon: 'structure' },
      { id: 'audit_log', label: 'Cross-Pillar Audit Trail', href: '/audit-log', icon: 'history' }
    );
  } else if (role === 'presenting_team') {
    stewardshipItems.push(
      { id: 'team_portal', label: 'Presenting Team Home', href: '/team-portal', icon: 'team_portal' },
      { id: 'weekend', label: 'Weekend Program', href: '/weekend', icon: 'weekend' },
      { id: 'library', label: 'Outlines & Library', href: '/library', icon: 'library' }
    );
  }

  const alreadyHasCommunity = stewardshipItems.some((item) => item.href === '/community');

  const communityItems: SidebarNavItem[] = [
    { id: 'roster', label: 'Community Roster', href: '/roster', icon: 'roster' },
    ...(!alreadyHasCommunity
      ? [{ id: 'love_circles', label: 'Love Circles', href: '/community', icon: 'community' as const }]
      : []),
    { id: 'scheduler', label: 'Diocesan Scheduler', href: '/scheduler', icon: 'scheduler' },
    { id: 'photos', label: 'Photo Gallery', href: '/photos', icon: 'photos' },
    {
      id: 'notifications',
      label: 'Notifications',
      href: '/notifications',
      icon: 'notifications',
      badgeType: 'unread_notifications',
    },
    {
      id: 'my_profile',
      label: isClergyOrReligious ? 'My Profile' : 'Our Profile',
      href: '/my-profile',
      icon: 'profile',
    },
  ];

  const groups: SidebarNavGroup[] = [homeGroup];
  if (stewardshipItems.length > 0) {
    groups.push({
      id: 'stewardship',
      label: 'Stewardship',
      items: stewardshipItems,
    });
  }
  groups.push({
    id: 'community',
    label: 'Community',
    items: communityItems,
  });

  return groups;
}

export function isSidebarItemActive(pathname: string, href: string): boolean {
  if (href === '/member-portal') {
    return pathname === '/' || pathname === '/member-portal';
  }
  if (href === '/teams') {
    return pathname === '/teams';
  }
  if (href === '/weekend') {
    return pathname === '/weekend' || pathname.startsWith('/weekend/') || pathname.startsWith('/weekends/');
  }
  if (href === '/zet') {
    return pathname === '/zet';
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}
