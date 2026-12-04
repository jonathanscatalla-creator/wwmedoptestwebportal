'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  Camera,
  ClipboardCheck,
  Crown,
  Eye,
  Globe,
  HeartHandshake,
  History,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  cn,
  formatWeekendTitleName,
  getDaysUntilWeekend,
  getNextUpcomingWeekend,
} from '@/lib/utils';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import {
  DEMO_BOARD_PROFILES,
  getAccessTier,
  getDefaultRouteForRole,
  getSwitchableRolesForAuthenticatedRole,
  ROLE_METADATA,
} from '@/lib/rbac';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import { BoardInvitationModal } from '@/components/zet/BoardInvitationModal';
import { BoardNotificationsBell } from '@/components/layout/BoardNotificationsBell';
import { SUPPORTED_DIALECTS } from '@/lib/i18n/dialects';
import {
  TEXT_SCALE_STORAGE_KEY,
  type TextScalePreference,
} from '@/components/providers/ScreenAdaptationProvider';
import type { SupportedDialect, UserRole } from '@/types/communio';

interface NavItem {
  key: string;
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroup {
  id: string;
  heading?: string;
  items: NavItem[];
}

function getPersonalViewItems(isClergyReligious = false): NavItem[] {
  return [
    {
      key: 'team_portal',
      href: '/team-portal',
      label: 'Presenting Team',
      shortLabel: 'Presenting Team',
      icon: HeartHandshake,
    },
    {
      key: 'member_portal',
      href: '/member-portal',
      label: 'Community Home',
      shortLabel: 'Community Home',
      icon: Home,
    },
    {
      key: 'photos',
      href: '/photos',
      label: 'Photo Gallery',
      shortLabel: 'Photos',
      icon: Camera,
    },
    {
      key: 'my_profile',
      href: '/my-profile',
      label: isClergyReligious ? 'My Profile' : 'Our Profile',
      shortLabel: isClergyReligious ? 'My Profile' : 'Our Profile',
      icon: UserCog,
    },
  ];
}

function getNavGroupsForRole(role: UserRole, isClergyReligious = false): NavGroup[] {
  const tier = getAccessTier(role);
  const profileLabel = isClergyReligious ? 'My Profile' : 'Our Profile';

  if (tier === 'zet') {
    return [
      {
        id: 'zet-ops',
        heading: 'Zone Ecclesial Team',
        items: [
          { key: 'overview', href: '/', label: 'Overview', shortLabel: 'Overview', icon: LayoutDashboard },
          { key: 'zet_board', href: '/zet/board', label: 'Zone Board', shortLabel: 'Board', icon: Crown },
          { key: 'zet_approvals', href: '/zet-approvals', label: 'ZET Approvals', shortLabel: 'Approvals', icon: ClipboardCheck },
          { key: 'weekend_scheduler', href: '/weekend-scheduler', label: 'Weekend Scheduler', shortLabel: 'Scheduler', icon: CalendarClock },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'weekend', href: '/weekend', label: 'Pillar 1: Weekend', shortLabel: 'Weekend', icon: CalendarClock },
          { key: 'teams', href: '/teams', label: 'Pillar 2: Teams', shortLabel: 'Teams', icon: Users },
          { key: 'community', href: '/community', label: 'Pillar 3: Community', shortLabel: 'Community', icon: HeartHandshake },
          { key: 'structure', href: '/structure', label: 'Pillar 4: Structure', shortLabel: 'Structure', icon: Building2 },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'library', href: '/library', label: 'Library', shortLabel: 'Library', icon: BookOpen },
          { key: 'audit_log', href: '/audit-log', label: 'Audit Log', shortLabel: 'Audit', icon: History },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
        ],
      },
      {
        id: 'personal-views',
        heading: 'Personal Views',
        items: getPersonalViewItems(isClergyReligious),
      },
    ];
  }

  if (role === 'pillar_weekend') {
    return [
      {
        id: 'pillar-weekend-ops',
        heading: 'Pillar 1: The Weekend',
        items: [
          { key: 'weekend', href: '/weekend', label: 'Weekend Dashboard', shortLabel: 'Weekend', icon: CalendarClock },
          { key: 'weekend_scheduler', href: '/weekend-scheduler', label: 'Weekend Scheduler', shortLabel: 'Scheduler', icon: CalendarDays },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Workspace', shortLabel: 'Workspace', icon: Briefcase },
        ],
      },
      {
        id: 'personal-views',
        heading: 'Personal Views',
        items: getPersonalViewItems(isClergyReligious),
      },
    ];
  }

  if (role === 'pillar_teams') {
    return [
      {
        id: 'pillar-teams-ops',
        heading: 'Pillar 2: Teams',
        items: [
          { key: 'teams', href: '/teams', label: 'Teams Dashboard', shortLabel: 'Teams', icon: Users },
          { key: 'teams_deeper', href: '/teams/deeper', label: 'National Deeper Hub', shortLabel: 'Deeper', icon: Award },
          { key: 'teams_pre_teams', href: '/teams/pre-teams', label: 'Pre-Team Gatekeeper', shortLabel: 'Pre-Teams', icon: ClipboardCheck },
          { key: 'library', href: '/library', label: 'Talk Outlines Library', shortLabel: 'Outlines', icon: BookOpen },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Workspace', shortLabel: 'Workspace', icon: Briefcase },
        ],
      },
      {
        id: 'personal-views',
        heading: 'Personal Views',
        items: getPersonalViewItems(isClergyReligious),
      },
    ];
  }

  if (role === 'pillar_community') {
    return [
      {
        id: 'pillar-community-ops',
        heading: 'Pillar 3: Community',
        items: [
          { key: 'community', href: '/community', label: 'Community Dashboard', shortLabel: 'Community', icon: HeartHandshake },
          { key: 'scheduler', href: '/scheduler', label: 'Events & Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'library', href: '/library', label: 'Enrichment Library', shortLabel: 'Enrichments', icon: BookOpen },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Workspace', shortLabel: 'Workspace', icon: Briefcase },
        ],
      },
      {
        id: 'personal-views',
        heading: 'Personal Views',
        items: getPersonalViewItems(isClergyReligious),
      },
    ];
  }

  if (role === 'pillar_structure') {
    return [
      {
        id: 'pillar-structure-ops',
        heading: 'Pillar 4: Structure',
        items: [
          { key: 'structure', href: '/structure', label: 'Structure & Finance', shortLabel: 'Structure', icon: Building2 },
          { key: 'hall_of_servants', href: '/leadership/hall-of-servants', label: 'Hall of Servants', shortLabel: 'Servants', icon: Award },
          { key: 'library', href: '/library', label: 'Secretariat Library', shortLabel: 'Library', icon: BookOpen },
          { key: 'audit_log', href: '/audit-log', label: 'Audit Log', shortLabel: 'Audit', icon: History },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Workspace', shortLabel: 'Workspace', icon: Briefcase },
        ],
      },
      {
        id: 'personal-views',
        heading: 'Personal Views',
        items: getPersonalViewItems(isClergyReligious),
      },
    ];
  }

  if (tier === 'presenting_team') {
    return [
      {
        id: 'presenting-team-nav',
        items: [
          { key: 'team_portal', href: '/team-portal', label: 'Presenting Team', shortLabel: 'Presenting Team', icon: HeartHandshake },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'photos', href: '/photos', label: 'Photo Gallery', shortLabel: 'Photos', icon: Camera },
          { key: 'my_profile', href: '/my-profile', label: profileLabel, shortLabel: profileLabel, icon: UserCog },
        ],
      },
    ];
  }

  return [
    {
      id: 'community-home-nav',
      items: [
        { key: 'member_portal', href: '/member-portal', label: 'Home', shortLabel: 'Home', icon: Home },
        { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
        { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
        { key: 'photos', href: '/photos', label: 'Photo Gallery', shortLabel: 'Photos', icon: Camera },
        { key: 'my_profile', href: '/my-profile', label: profileLabel, shortLabel: profileLabel, icon: UserCog },
      ],
    },
  ];
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [hasHydrated, setHasHydrated] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [textScale, setTextScale] = useState<TextScalePreference>('normal');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
      if (saved === 'lg' || saved === 'xl') {
        setTextScale(saved);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const cycleTextScale = () => {
    const next: TextScalePreference =
      textScale === 'normal' ? 'lg' : textScale === 'lg' ? 'xl' : 'normal';
    setTextScale(next);
    if (next === 'normal') {
      delete document.documentElement.dataset.textScale;
    } else {
      document.documentElement.dataset.textScale = next;
    }
    try {
      window.localStorage.setItem(TEXT_SCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  };

  const authenticatedRole = useCommunioStore((s) => s.authenticatedRole);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const setActiveDialect = useCommunioStore((s) => s.setActiveDialect);
  const setActiveRole = useCommunioStore((s) => s.setActiveRole);
  const resetActiveRoleToAuthenticated = useCommunioStore((s) => s.resetActiveRoleToAuthenticated);
  const isAuthenticated = useCommunioStore((s) => s.isAuthenticated);
  const logout = useCommunioStore((s) => s.logout);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const pillarSubmissions = useCommunioStore((s) => s.pillarSubmissions);
  const weekends = useCommunioStore((s) => s.weekends);
  const activeWeekendId = useCommunioStore((s) => s.activeWeekendId);
  const setActiveWeekendId = useCommunioStore((s) => s.setActiveWeekendId);
  const preWeekendTasks = useCommunioStore((s) => s.preWeekendTasks);

  const isSplashScreen =
    (pathname === '/' && (!hasHydrated || !isAuthenticated)) ||
    pathname === '/welcome';

  const isPublicAuthRoute =
    isSplashScreen ||
    pathname === '/login' ||
    pathname === '/register' ||
    pathname === '/apply' ||
    pathname === '/claim' ||
    pathname === '/setup-profile' ||
    pathname.startsWith('/invite');

  useEffect(() => {
    const unsub = useCommunioStore.persist.onFinishHydration(() => {
      setHasHydrated(true);
    });
    if (useCommunioStore.persist.hasHydrated()) {
      setHasHydrated(true);
    }
    return () => {
      unsub();
    };
  }, []);

  // On every new commit/deploy, default back to the splash page
  useEffect(() => {
    if (!hasHydrated) return;

    const currentBuildId = process.env.NEXT_PUBLIC_BUILD_ID || '';
    if (currentBuildId && typeof window !== 'undefined') {
      const lastSeenBuildId = window.localStorage.getItem('wwme_last_seen_build_id');
      if (lastSeenBuildId !== currentBuildId) {
        window.localStorage.setItem('wwme_last_seen_build_id', currentBuildId);
        if (isAuthenticated) {
          logout();
        }
        if (pathname !== '/') {
          router.replace('/');
        }
        return;
      }
    }

    if (!isAuthenticated && !isPublicAuthRoute) {
      router.replace('/');
    }
  }, [hasHydrated, isAuthenticated, isPublicAuthRoute, logout, pathname, router]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [pathname]);

  // Adapt sidebar to device form factor:
  // - True Desktop (>=1024px with mouse/trackpad): expanded by default
  // - Unfolded foldable (e.g. Galaxy Z Fold landscape/portrait) & touch tablet: collapsed 68px icon rail by default for maximum reading width
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const syncSidebar = (matches: boolean) => setSidebarOpen(matches);
    syncSidebar(mq.matches);
    const onChange = (e: MediaQueryListEvent) => syncSidebar(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Close mobile drawer on Escape key
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen]);

  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const accessTier = getAccessTier(activeRole);
  const authenticatedTier = getAccessTier(authenticatedRole);
  const isAdminTier = accessTier === 'zet' || accessTier === 'pillar';
  const switchableRoles = getSwitchableRolesForAuthenticatedRole(authenticatedRole);
  const canSwitchViews = switchableRoles.length > 1;
  const isPreviewingOtherView = activeRole !== authenticatedRole;
  const currentClaimedProfile = communityProfiles.find((p) => p.id === claimedProfileId);
  const isClergyReligious =
    activeRole === 'zet_priest' || currentClaimedProfile?.entityType === 'clergy_religious';
  const navGroups = getNavGroupsForRole(activeRole, isClergyReligious);
  const pendingZetApprovalsCount =
    boardAccountClaims.filter((c) => c.status === 'pending').length +
    pillarSubmissions.filter((s) => s.status === 'pending').length;

  const pendingRegistrationsCount = communityProfiles.filter(
    (p) => p.approvalStatus === 'pending_review'
  ).length;

  useEffect(() => {
    const syncOnline = () => setIsOnline(navigator.onLine);
    syncOnline();
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const activeWeekend = weekends.find((w) => w.id === activeWeekendId) ?? weekends[0];
  const upcomingWeekend = getNextUpcomingWeekend(weekends);
  const daysUntilUpcoming = upcomingWeekend ? getDaysUntilWeekend(upcomingWeekend.startDate) : null;
  const countdownTitle = upcomingWeekend
    ? `${daysUntilUpcoming} ${daysUntilUpcoming === 1 ? 'day' : 'days'} to ${formatWeekendTitleName(upcomingWeekend.startDate)} Weekend`
    : null;
  const compactCountdownTitle = upcomingWeekend
    ? `${daysUntilUpcoming}d to ${formatWeekendTitleName(upcomingWeekend.startDate)}`
    : null;

  const urgentAlertsCount = preWeekendTasks.filter(
    (t) =>
      t.weekendId === activeWeekend?.id &&
      t.status !== 'completed' &&
      (t.urgency === 'critical' || t.urgency === 'overdue' || t.urgency === 'warning')
  ).length;
  const activeProfile = DEMO_BOARD_PROFILES.find((p) => p.role === activeRole) ?? DEMO_BOARD_PROFILES[0];
  const roleMeta = ROLE_METADATA[activeRole];

  // Friendly, non-jargon display label (never uses "Member" or "Encountered" in non-admin views)
  const displayViewLabel =
    accessTier === 'encountered'
      ? currentClaimedProfile?.displayName || 'WWME Community'
      : accessTier === 'presenting_team'
      ? 'Presenting Team'
      : roleMeta.label;

  const handleLogout = () => {
    logout();
    router.replace('/');
  };

  const showPortalChrome = hasHydrated && isAuthenticated && !isPublicAuthRoute;

  const renderSidebarContent = (expanded: boolean) => (
    <div className="flex h-full flex-col justify-between py-3">
      {/* Top: Gemini-style Hamburger Toggle + WWME Brand + Scrollable Grouped Nav */}
      <div className="flex min-h-0 flex-1 flex-col gap-3">
        <div className={cn('flex shrink-0 items-center px-3', expanded ? 'justify-between' : 'justify-center')}>
          <button
            type="button"
            onClick={() => {
              if (mobileDrawerOpen) {
                setMobileDrawerOpen(false);
              } else {
                setSidebarOpen((v) => !v);
              }
            }}
            title={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-black/[0.06] transition-colors"
          >
            {mobileDrawerOpen ? (
              <X className="h-5 w-5" />
            ) : expanded ? (
              <PanelLeftClose className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
          {expanded && (
            <Link
              href={getDefaultRouteForRole(activeRole)}
              className="flex items-center gap-2 pr-1"
            >
              <img
                src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                alt="Worldwide Marriage Encounter"
                width={136}
                height={36}
                className="h-7 w-auto object-contain"
              />
            </Link>
          )}
        </div>

        {/* Navigation Links (Gemini-style clean pill rail, grouped by workflow + Personal Views) */}
        <nav aria-label="Sidebar Navigation" className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2 space-y-3">
          {navGroups.map((group, groupIdx) => (
            <div key={group.id} className={cn(groupIdx > 0 && 'border-t border-gray-200/75 pt-2.5')}>
              {expanded && group.heading && (
                <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60">
                  {group.heading}
                </p>
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === '/'
                      ? pathname === '/'
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.key}
                      href={item.href}
                      title={item.label}
                      className={cn(
                        'group flex items-center gap-3 rounded-full px-3 py-2 text-xs font-medium transition-colors',
                        !expanded && 'justify-center px-0',
                        active
                          ? 'bg-[#CB333B]/12 text-[#CB333B] font-semibold'
                          : 'text-[#53565A] hover:bg-black/[0.05] hover:text-slate-900'
                      )}
                    >
                      <Icon
                        className={cn(
                          'h-[18px] w-[18px] shrink-0',
                          active ? 'text-[#CB333B]' : 'text-[#53565A]/75 group-hover:text-slate-900'
                        )}
                      />
                      {expanded && (
                        <span className="truncate flex-1">{item.label}</span>
                      )}
                      {expanded && item.key === 'zet_approvals' && pendingZetApprovalsCount > 0 && (
                        <span className="rounded-full bg-[#CB333B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {pendingZetApprovalsCount}
                        </span>
                      )}
                      {expanded &&
                        item.key === 'roster' &&
                        accessTier === 'zet' &&
                        pendingRegistrationsCount > 0 && (
                          <span className="rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                            {pendingRegistrationsCount}
                          </span>
                        )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom: Single View Switcher Dropdown (for authorized admins) + User Identity & Log Out */}
      <div className="shrink-0 space-y-2.5 border-t border-gray-200/80 px-3 pt-3">
        {canSwitchViews && expanded && (
          <div className="space-y-1">
            <label
              htmlFor="header-role-switcher"
              className="block px-1 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65"
            >
              Switch View
            </label>
            <select
              id="header-role-switcher"
              value={activeRole}
              onChange={(e) => {
                const nextRole = e.target.value as UserRole;
                if (!switchableRoles.includes(nextRole)) return;
                setActiveRole(nextRole);
                router.push(getDefaultRouteForRole(nextRole));
              }}
              className={cn(
                'h-9 w-full truncate cursor-pointer rounded-xl border px-2.5 text-xs font-medium text-[#53565A] transition-colors focus:border-[#CB333B] focus:outline-none',
                isPreviewingOtherView
                  ? 'border-[#F0B323] bg-[#F0B323]/20 font-semibold text-[#7A5800]'
                  : 'border-gray-200 bg-white hover:border-[#CB333B]/40'
              )}
            >
              {authenticatedTier === 'zet' && (
                <optgroup label="ZET Super-Admin">
                  {(['zet_couple', 'zet_priest'] as UserRole[])
                    .filter((r) => switchableRoles.includes(r))
                    .map((r) => (
                      <option key={r} value={r}>
                        {r === 'zet_couple' ? '👑 ' : ''}
                        {ROLE_METADATA[r].label}
                      </option>
                    ))}
                </optgroup>
              )}
              <optgroup label="The Four Pillars">
                {(
                  [
                    'pillar_weekend',
                    'pillar_teams',
                    'pillar_community',
                    'pillar_structure',
                  ] as UserRole[]
                )
                  .filter((r) => switchableRoles.includes(r))
                  .map((r) => (
                    <option key={r} value={r}>
                      {ROLE_METADATA[r].label}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Community Views">
                {(['presenting_team', 'encountered_member'] as UserRole[])
                  .filter((r) => switchableRoles.includes(r))
                  .map((r) => (
                    <option key={r} value={r}>
                      {r === 'presenting_team' ? 'Presenting Team' : 'WWME Community Home'}
                    </option>
                  ))}
              </optgroup>
            </select>
          </div>
        )}

        {/* User Identity Row */}
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-xl px-1.5 py-1.5',
            !expanded && 'justify-center px-0'
          )}
        >
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ring-1',
              activeRole === 'zet_couple'
                ? 'bg-[#F0B323]/25 text-[#7A5800] ring-[#F0B323]'
                : 'bg-[#CB333B]/10 text-[#CB333B] ring-[#CB333B]/25'
            )}
          >
            {activeRole === 'zet_couple' ? (
              <Crown className="h-3.5 w-3.5 text-[#CB333B]" />
            ) : (
              (currentClaimedProfile?.displayName || activeProfile.coupleNickname)
                .slice(0, 2)
                .toUpperCase()
            )}
          </div>
          {expanded && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#53565A]">
                {currentClaimedProfile?.displayName || activeProfile.coupleNickname}
              </p>
              <p className="truncate text-[10px] text-[#53565A]/65">{displayViewLabel}</p>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Log Out"
          aria-label="Log Out"
          className={cn(
            'flex w-full cursor-pointer items-center gap-2.5 rounded-full px-3 py-2 text-xs font-semibold text-[#CB333B] hover:bg-red-50 transition-colors',
            !expanded && 'justify-center px-0'
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {expanded && <span>Log Out</span>}
        </button>
      </div>
    </div>
  );

  // Public / Splash routes render without the portal sidebar
  if (!showPortalChrome) {
    return (
      <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#FAFAF8] text-[#53565A]">
        {!isSplashScreen && (
          <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 shadow-2xs backdrop-blur-md">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
              <Link href="/" className="flex items-center gap-2.5 shrink-0">
                <img
                  src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                  alt="Worldwide Marriage Encounter"
                  width={168}
                  height={44}
                  className="h-8 w-auto object-contain"
                />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#CB333B]/30 bg-red-50/60 px-4 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#CB333B] hover:text-white"
              >
                Sign In
              </Link>
            </div>
          </header>
        )}

        <main
          className={
            isSplashScreen ? 'flex-1 w-full' : 'flex-1 px-4 py-5 sm:px-6 sm:py-6'
          }
        >
          <div className={isSplashScreen ? 'w-full' : 'mx-auto max-w-7xl min-w-0'}>
            {(!hasHydrated || !isAuthenticated) && !isPublicAuthRoute ? (
              <div className="flex min-h-[40vh] items-center justify-center text-xs text-[#53565A]/70">
                Redirecting...
              </div>
            ) : (
              children
            )}
          </div>
        </main>

        <footer className="border-t border-gray-100 bg-white py-4 safe-pb">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 text-xs text-[#53565A]/75">
            <div className="flex flex-wrap items-center gap-3">
              <img
                src="/logos/WWME_Primary_Logo_BW_English.png"
                alt="WWME Official Monochrome Mark"
                width={48}
                height={24}
                className="h-5 w-auto opacity-70 object-contain"
              />
              <p className="text-[11px] sm:text-xs">
                © 2026 WWME Philippines – Diocese of Parañaque. All rights reserved.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openPrivacyModal}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#53565A] hover:text-[#CB333B] underline underline-offset-2 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#CB333B]" />
                Data Privacy Notice
              </button>
              <span className="text-gray-300">•</span>
              <a
                href="https://privacy.gov.ph/data-privacy-act/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#53565A] hover:text-[#00A3AD] underline underline-offset-2 transition-colors"
              >
                Data Privacy Act (RA 10173) ↗
              </a>
            </div>
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-[#FAFAF8] text-[#53565A]">
      {/* Desktop Gemini-Style Collapsible Left Sidebar */}
      <aside
        className={cn(
          'app-desktop-sidebar hidden md:flex shrink-0 flex-col sticky top-0 h-dvh border-r border-gray-200/80 bg-[#F4F5F7] transition-all duration-200',
          sidebarOpen ? 'w-64' : 'w-[68px]'
        )}
      >
        {renderSidebarContent(sidebarOpen)}
      </aside>

      {/* Mobile Slide-Over Gemini-Style Left Drawer */}
      {mobileDrawerOpen && (
        <div
          className="app-mobile-drawer fixed inset-0 z-50 flex md:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div className="fixed inset-0 bg-slate-900/45 backdrop-blur-[1px]" />
          <aside
            className="relative z-10 flex h-dvh w-[min(19rem,88vw)] flex-col overflow-y-auto bg-[#F4F5F7] shadow-2xl safe-pt safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Minimalist Top Bar (no cluttered tabs) */}
        <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 backdrop-blur-md">
          <div className="flex min-h-14 flex-wrap items-center justify-between gap-2 px-3 py-1.5 sm:px-5 lg:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="app-mobile-menu-btn inline-flex md:hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-gray-100"
              >
                <Menu className="h-5 w-5" />
              </button>
              {!sidebarOpen && (
                <Link
                  href={getDefaultRouteForRole(activeRole)}
                  className="app-desktop-collapsed-logo hidden md:flex items-center shrink-0"
                >
                  <img
                    src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                    alt="Worldwide Marriage Encounter"
                    width={132}
                    height={36}
                    className="h-7 w-auto object-contain"
                  />
                </Link>
              )}
              {upcomingWeekend && countdownTitle && (
                <Link
                  href={
                    accessTier === 'encountered'
                      ? '/member-portal'
                      : accessTier === 'presenting_team'
                      ? '/team-portal'
                      : '/weekend'
                  }
                  onClick={() => setActiveWeekendId(upcomingWeekend.id)}
                  className="inline-flex min-w-0 max-w-full items-center gap-1.5 rounded-full bg-[#F0B323]/25 px-2.5 sm:px-3 py-1 text-[11px] font-semibold text-amber-950 hover:bg-[#F0B323]/40 transition-colors"
                >
                  <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                  <span className="truncate sm:hidden">{compactCountdownTitle}</span>
                  <span className="hidden truncate sm:inline">{countdownTitle}</span>
                </Link>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={cycleTextScale}
                title={
                  textScale === 'normal'
                    ? 'Increase text size (Large)'
                    : textScale === 'lg'
                    ? 'Increase text size (Extra Large)'
                    : 'Reset text size (Normal)'
                }
                aria-label={`Text size: ${
                  textScale === 'normal'
                    ? 'Normal'
                    : textScale === 'lg'
                    ? 'Large'
                    : 'Extra Large'
                }. Tap to change.`}
                className={cn(
                  'inline-flex h-8 min-w-[2.25rem] cursor-pointer items-center justify-center rounded-full border px-2 text-xs font-bold transition-colors',
                  textScale === 'normal'
                    ? 'border-slate-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#CB333B]/50'
                    : 'border-[#CB333B]/40 bg-[#CB333B]/10 text-[#CB333B]'
                )}
              >
                {textScale === 'normal' ? 'A' : textScale === 'lg' ? 'A+' : 'A++'}
              </button>
              <label className="inline-flex h-8 items-center gap-1 rounded-full border border-slate-200 bg-[#FAFAF8] px-2 text-[11px] font-montserrat-light text-[#53565A] hover:border-[#00A3AD]/50">
                <Globe className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                <select
                  aria-label="Select portal dialect"
                  value={activeDialect}
                  onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                  className="bg-transparent pr-1 text-[11px] font-montserrat-light text-[#53565A] focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_DIALECTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>
              {upcomingWeekend && (
                <InviteCoupleReligiousButton weekend={upcomingWeekend} variant="compact" />
              )}
              {isAdminTier && (
                <BoardNotificationsBell urgentTasksCount={urgentAlertsCount} />
              )}
              {accessTier === 'zet' && pendingRegistrationsCount > 0 && (
                <Link
                  href="/roster?tab=pending"
                  className="hidden sm:inline-flex h-8 items-center gap-1 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-2.5 text-[11px] font-semibold text-[#7A5800] hover:bg-[#F0B323]/30"
                >
                  <UserPlus className="h-3 w-3 text-[#CB333B]" />
                  {pendingRegistrationsCount}
                </Link>
              )}
              <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-[#53565A]/65">
                {isOnline ? (
                  <Wifi className="h-3 w-3 text-[#00A3AD]" />
                ) : (
                  <WifiOff className="h-3 w-3 text-amber-600" />
                )}
                {isOnline ? 'synced' : 'offline'}
              </span>
            </div>
          </div>

          {/* Preview Banner when ZET/Pillar is previewing another view */}
          {isPreviewingOtherView && (
            <div className="border-t border-[#F0B323]/40 bg-[#F0B323]/15">
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs text-[#7A5800] sm:px-5 lg:px-6">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Eye className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                  <span>
                    Previewing <strong>{displayViewLabel}</strong>
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetActiveRoleToAuthenticated();
                    router.push(getDefaultRouteForRole(authenticatedRole));
                  }}
                  className="shrink-0 cursor-pointer rounded-full bg-[#CB333B] px-3 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#B02A31]"
                >
                  Return to {ROLE_METADATA[authenticatedRole].shortLabel} View
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 px-3 py-4 sm:px-5 sm:py-5 lg:px-6 lg:py-6">
          <div className="mx-auto max-w-7xl 2xl:max-w-[1440px] min-w-0">{children}</div>
        </main>

        {/* Footer */}
        <footer className="border-t border-gray-100 bg-white py-4 safe-pb">
          <div className="mx-auto flex max-w-7xl 2xl:max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-3 sm:px-5 lg:px-6 text-xs text-[#53565A]/75">
            <div className="flex flex-wrap items-center gap-3">
              <img
                src="/logos/WWME_Primary_Logo_BW_English.png"
                alt="WWME Official Monochrome Mark"
                width={48}
                height={24}
                className="h-5 w-auto opacity-70 object-contain"
              />
              <p className="text-[11px] sm:text-xs">
                © 2026 WWME Philippines – Diocese of Parañaque. All rights reserved.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={openPrivacyModal}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#53565A] hover:text-[#CB333B] underline underline-offset-2 transition-colors"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#CB333B]" />
                Data Privacy Notice
              </button>
              <span className="text-gray-300">•</span>
              <a
                href="https://privacy.gov.ph/data-privacy-act/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#53565A] hover:text-[#00A3AD] underline underline-offset-2 transition-colors"
              >
                Data Privacy Act (RA 10173) ↗
              </a>
              {isAdminTier && (
                <>
                  <span className="hidden md:inline text-gray-300">|</span>
                  <p className="hidden md:inline">Role: {roleMeta.label}</p>
                </>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* Global Login Interceptor for Pending Zone Board Invitations */}
      <BoardInvitationModal />
    </div>
  );
}
