'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarDays,
  Camera,
  ClipboardCheck,
  Compass,
  Crown,
  Eye,
  Globe,
  HeartHandshake,
  History,
  Home,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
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
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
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

function getNavGroupsForRole(
  role: UserRole,
  isClergyReligious = false,
  stagingWeekendId = 'wknd-feb-27'
): NavGroup[] {
  const tier = getAccessTier(role);
  const profileLabel = isClergyReligious ? 'My Profile' : 'Our Profile';
  const stagingHref = `/weekend/${stagingWeekendId}/staging`;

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
          { key: 'weekend_cockpit', href: stagingHref, label: 'Weekend Preparation', shortLabel: 'Prep', icon: Compass },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'weekend', href: '/weekend', label: 'Pillar 1: Weekend', shortLabel: 'Weekend', icon: CalendarClock },
          { key: 'teams', href: '/teams', label: 'Pillar 2: Teams', shortLabel: 'Teams', icon: Users },
          { key: 'community', href: '/community', label: 'Pillar 3: Community', shortLabel: 'Community', icon: HeartHandshake },
          { key: 'structure', href: '/structure', label: 'Pillar 4: Structure', shortLabel: 'Structure', icon: Building2 },
          { key: 'finance_collation', href: '/structure/finance/weekends', label: 'Finance Stewardship', shortLabel: 'Finance', icon: Landmark },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'library', href: '/library', label: 'Library', shortLabel: 'Library', icon: BookOpen },
          { key: 'audit_log', href: '/audit-log', label: 'Change History', shortLabel: 'History', icon: History },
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
          { key: 'weekend', href: '/weekend', label: 'The Weekend', shortLabel: 'Weekend', icon: CalendarClock },
          { key: 'weekend_cockpit', href: stagingHref, label: 'Weekend Preparation', shortLabel: 'Prep', icon: Compass },
          { key: 'weekend_scheduler', href: '/weekend-scheduler', label: 'Weekend Scheduler', shortLabel: 'Scheduler', icon: CalendarDays },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Ministry', shortLabel: 'Ministry', icon: Briefcase },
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
          { key: 'teams', href: '/teams', label: 'Presenting Teams', shortLabel: 'Teams', icon: Users },
          { key: 'teams_deeper', href: '/teams/deeper', label: 'Deeper Weekend', shortLabel: 'Deeper', icon: Award },
          { key: 'teams_pre_teams', href: '/teams/pre-teams', label: 'Pre-Team Discernment', shortLabel: 'Pre-Teams', icon: ClipboardCheck },
          { key: 'library', href: '/library', label: 'Talk Outlines Library', shortLabel: 'Outlines', icon: BookOpen },
          { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Ministry', shortLabel: 'Ministry', icon: Briefcase },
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
          { key: 'community', href: '/community', label: 'Community Life', shortLabel: 'Community', icon: HeartHandshake },
          { key: 'scheduler', href: '/scheduler', label: 'Events & Calendar', shortLabel: 'Calendar', icon: CalendarDays },
          { key: 'library', href: '/library', label: 'Enrichment Library', shortLabel: 'Enrichments', icon: BookOpen },
          { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
          { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Ministry', shortLabel: 'Ministry', icon: Briefcase },
        ],
      },
      {
        id: 'personal-views',
        heading: 'Personal Views',
        items: getPersonalViewItems(isClergyReligious),
      },
    ];
  }

  if (
    role === 'pillar_structure' ||
    role === 'pillar_structure_secretariat' ||
    role === 'pillar_structure_finance' ||
    role === 'pillar_structure_governance'
  ) {
    const canSeeFinanceRoute =
      role === 'pillar_structure' || role === 'pillar_structure_finance';
    const structureNavItems: NavItem[] = [
      { key: 'structure', href: '/structure', label: 'Pillar 4 Home', shortLabel: 'Structure', icon: Building2 },
      ...(canSeeFinanceRoute
        ? [
            {
              key: 'finance_collation',
              href: '/structure/finance/weekends',
              label: 'Finance Collation',
              shortLabel: 'Finance',
              icon: Landmark,
            },
          ]
        : []),
      { key: 'hall_of_servants', href: '/leadership/hall-of-servants', label: 'Hall of Servants', shortLabel: 'Servants', icon: Award },
      { key: 'library', href: '/library', label: 'Outlines & Archives', shortLabel: 'Archives', icon: BookOpen },
      { key: 'audit_log', href: '/audit-log', label: 'Change History', shortLabel: 'History', icon: History },
      { key: 'roster', href: '/roster', label: 'Community Roster', shortLabel: 'Roster', icon: Users },
      { key: 'scheduler', href: '/scheduler', label: 'Master Calendar', shortLabel: 'Calendar', icon: CalendarDays },
      { key: 'pillar_workspace', href: '/pillar-workspace', label: 'Pillar Ministry', shortLabel: 'Ministry', icon: Briefcase },
    ];
    return [
      {
        id: 'pillar-structure-ops',
        heading:
          role === 'pillar_structure_secretariat'
            ? 'Pillar 4: Secretariat'
            : role === 'pillar_structure_finance'
              ? 'Pillar 4: Finance'
              : role === 'pillar_structure_governance'
                ? 'Pillar 4: Governance & Care'
                : 'Pillar 4: Structure',
        items: structureNavItems,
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
          { key: 'weekend_cockpit', href: stagingHref, label: 'Weekend Preparation', shortLabel: 'Prep', icon: Compass },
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

const SIDEBAR_OPEN_STORAGE_KEY = 'wwme_desktop_sidebar_open';
const SIDEBAR_CHANGE_EVENT = 'wwme-desktop-sidebar-change';
let memorySidebarPreference: boolean | null = null;

function readSavedSidebarPreference(): boolean | null {
  if (memorySidebarPreference !== null) return memorySidebarPreference;
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(SIDEBAR_OPEN_STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function getDesktopSidebarSnapshot(): boolean {
  if (typeof window === 'undefined') return true;
  const saved = readSavedSidebarPreference();
  if (saved !== null) return saved;
  return window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)').matches;
}

function getDesktopSidebarServerSnapshot(): boolean {
  return true;
}

function subscribeDesktopSidebar(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const mq = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
  const onMediaChange = () => {
    // Never overwrite the user's explicit collapse/expand choice on viewport resize
    if (readSavedSidebarPreference() !== null) return;
    callback();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === SIDEBAR_OPEN_STORAGE_KEY) {
      memorySidebarPreference = null;
      callback();
    }
  };
  window.addEventListener(SIDEBAR_CHANGE_EVENT, callback);
  window.addEventListener('storage', onStorage);
  mq.addEventListener('change', onMediaChange);
  return () => {
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, callback);
    window.removeEventListener('storage', onStorage);
    mq.removeEventListener('change', onMediaChange);
  };
}

function setDesktopSidebarOpen(next: boolean) {
  memorySidebarPreference = next;
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SIDEBAR_OPEN_STORAGE_KEY, String(next));
  } catch {
    // Ignore storage access errors
  }
  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
}

function isDesktopSidebarModeActive(): boolean {
  if (typeof window === 'undefined') return true;
  const device = document.documentElement.dataset.device;
  const orientation = document.documentElement.dataset.orientation;
  const usesDrawerByDevice =
    device === 'foldable-cover' ||
    device === 'bar-phone' ||
    device === 'bar-phone-landscape' ||
    device === 'foldable-unfolded' ||
    (device === 'tablet' && orientation === 'portrait');
  if (usesDrawerByDevice) return false;
  return window.innerWidth >= 768;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [hasHydrated, setHasHydrated] = useState(false);
  const sidebarOpen = useSyncExternalStore(
    subscribeDesktopSidebar,
    getDesktopSidebarSnapshot,
    getDesktopSidebarServerSnapshot
  );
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

  const { authReady } = useFirebaseAuth();

  const isSplashScreen =
    (pathname === '/' && (!hasHydrated || !isAuthenticated)) ||
    pathname === '/welcome';

  const isDistractionFreeRoute =
    pathname === '/dialogue' || pathname === '/choose-view';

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
      if (isDistractionFreeRoute && !authReady) {
        return;
      }
      if (pathname === '/dialogue') {
        router.replace('/login?next=%2Fdialogue');
      } else if (pathname === '/choose-view') {
        router.replace('/login');
      } else {
        router.replace('/');
      }
    }
  }, [
    authReady,
    hasHydrated,
    isAuthenticated,
    isDistractionFreeRoute,
    isPublicAuthRoute,
    logout,
    pathname,
    router,
  ]);

  // Keep mobile drawer synchronized on Escape, browser back/forward, body scroll lock, and resize into desktop mode
  useEffect(() => {
    if (!mobileDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    const onPopState = () => setMobileDrawerOpen(false);
    const onResize = () => {
      if (isDesktopSidebarModeActive()) {
        setMobileDrawerOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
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
  const stagingWeekendId = activeWeekendId || 'wknd-feb-27';
  const navGroups = getNavGroupsForRole(activeRole, isClergyReligious, stagingWeekendId);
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
    setMobileDrawerOpen(false);
    logout();
    router.replace('/');
  };

  const toggleDesktopSidebar = () => {
    setDesktopSidebarOpen(!sidebarOpen);
  };

  const showPortalChrome = hasHydrated && isAuthenticated && !isPublicAuthRoute;

  const renderSidebarContent = (mode: 'desktop' | 'mobile') => {
    const isMobile = mode === 'mobile';
    const expanded = isMobile ? true : sidebarOpen;
    const closeIfMobile = () => {
      if (isMobile) setMobileDrawerOpen(false);
    };

    return (
      <div className="flex h-full min-h-0 flex-col justify-between pb-3">
        {/* Top: Toggle + WWME Brand + Scrollable Grouped Nav */}
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div
            className={cn(
              'flex h-14 shrink-0 items-center border-b border-gray-200/60 px-3',
              expanded ? 'justify-between gap-2' : 'justify-center'
            )}
          >
            {isMobile ? (
              <>
                <Link
                  href={getDefaultRouteForRole(activeRole)}
                  onClick={closeIfMobile}
                  className="flex items-center gap-2 pl-1"
                >
                  <img
                    src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                    alt="Worldwide Marriage Encounter"
                    width={136}
                    height={36}
                    className="h-7 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  title="Close menu"
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-black/[0.06] transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={toggleDesktopSidebar}
                  title={expanded ? 'Collapse menu' : 'Expand menu'}
                  aria-label={expanded ? 'Collapse menu' : 'Expand menu'}
                  aria-expanded={expanded}
                  aria-controls="wwme-desktop-sidebar"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-black/[0.06] transition-colors"
                >
                  {expanded ? (
                    <PanelLeftClose className="h-5 w-5" />
                  ) : (
                    <PanelLeftOpen className="h-5 w-5" />
                  )}
                </button>
                {expanded && (
                  <Link
                    href={getDefaultRouteForRole(activeRole)}
                    className="flex items-center gap-2 pr-1 overflow-hidden"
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
              </>
            )}
          </div>

          {/* Navigation Links (clean pill rail, grouped by workflow + Personal Views) */}
          <nav
            aria-label={isMobile ? 'Mobile Navigation' : 'Sidebar Navigation'}
            className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-2 space-y-3"
          >
            {navGroups.map((group, groupIdx) => (
              <div key={group.id} className={cn(groupIdx > 0 && 'border-t border-gray-200/75 pt-2.5')}>
                {expanded && group.heading && (
                  <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/60 whitespace-nowrap">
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
                    const hasApprovalBadge =
                      item.key === 'zet_approvals' && pendingZetApprovalsCount > 0;
                    const hasRosterBadge =
                      item.key === 'roster' &&
                      accessTier === 'zet' &&
                      pendingRegistrationsCount > 0;

                    return (
                      <Link
                        key={item.key}
                        href={item.href}
                        onClick={closeIfMobile}
                        title={item.label}
                        aria-label={item.label}
                        className={cn(
                          'group relative flex items-center rounded-full text-xs font-medium transition-colors',
                          expanded
                            ? 'gap-3 px-3 py-2'
                            : 'mx-auto h-10 w-10 justify-center px-0',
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
                          <span className="truncate flex-1 whitespace-nowrap">{item.label}</span>
                        )}
                        {expanded && hasApprovalBadge && (
                          <span className="rounded-full bg-[#CB333B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {pendingZetApprovalsCount}
                          </span>
                        )}
                        {expanded && hasRosterBadge && (
                          <span className="rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-bold text-slate-900">
                            {pendingRegistrationsCount}
                          </span>
                        )}
                        {!expanded && (hasApprovalBadge || hasRosterBadge) && (
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute right-2 top-2 h-2 w-2 rounded-full ring-2 ring-[#F4F5F7]',
                              hasApprovalBadge ? 'bg-[#CB333B]' : 'bg-[#F0B323]'
                            )}
                          />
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
                htmlFor={`sidebar-role-switcher-${mode}`}
                className="block px-1 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65"
              >
                Switch View
              </label>
              <select
                id={`sidebar-role-switcher-${mode}`}
                value={activeRole}
                onChange={(e) => {
                  const nextRole = e.target.value as UserRole;
                  if (!switchableRoles.includes(nextRole)) return;
                  setActiveRole(nextRole);
                  closeIfMobile();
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
                  <optgroup label="Zone Ecclesial Team (ZET)">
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
                      'pillar_structure_secretariat',
                      'pillar_structure_finance',
                      'pillar_structure_governance',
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
              'flex cursor-pointer items-center rounded-full text-xs font-semibold text-[#CB333B] hover:bg-red-50 transition-colors',
              expanded ? 'w-full gap-2.5 px-3 py-2' : 'mx-auto h-10 w-10 justify-center px-0'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {expanded && <span className="whitespace-nowrap">Log Out</span>}
          </button>
        </div>
      </div>
    );
  };

  // Distraction-free Sacred Space (/dialogue) and Post-Login Choice (/choose-view)
  // render without portal sidebar, top bar badges, notification bells, or operational banners.
  if (isDistractionFreeRoute) {
    return (
      <div className="min-h-dvh overflow-x-clip bg-[#FAFAF8] text-[#53565A]">
        {!hasHydrated || !isAuthenticated ? (
          <div className="flex min-h-dvh items-center justify-center px-4 text-xs font-montserrat-light text-[#53565A]/70">
            Preparing your calm space...
          </div>
        ) : (
          children
        )}
      </div>
    );
  }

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
      {/* Desktop Collapsible Left Sidebar */}
      <aside
        id="wwme-desktop-sidebar"
        className={cn(
          'app-desktop-sidebar hidden md:flex self-start shrink-0 flex-col sticky top-0 z-40 h-dvh overflow-hidden border-r border-gray-200/80 bg-[#F4F5F7] transition-[width] duration-200 ease-in-out',
          sidebarOpen ? 'w-64' : 'w-[68px]'
        )}
      >
        {renderSidebarContent('desktop')}
      </aside>

      {/* Mobile / Tablet Slide-Over Left Drawer */}
      {mobileDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="app-mobile-drawer fixed inset-0 z-50 flex md:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-[1px]"
          />
          <aside
            className="relative z-10 flex h-dvh w-[min(19rem,88vw)] flex-col overflow-hidden bg-[#F4F5F7] shadow-2xl safe-pt safe-pb"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent('mobile')}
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
                aria-expanded={mobileDrawerOpen}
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
