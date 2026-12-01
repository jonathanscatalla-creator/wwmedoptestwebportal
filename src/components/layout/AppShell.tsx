'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Crown,
  Eye,
  HeartHandshake,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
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
  canAccessConfidentialVault,
  DEMO_BOARD_PROFILES,
  getAccessTier,
  getDefaultRouteForRole,
  getSwitchableRolesForAuthenticatedRole,
  ROLE_METADATA,
} from '@/lib/rbac';
import { InviteCoupleReligiousButton } from '@/components/weekend/InviteCoupleReligiousButton';
import type { ModuleKey, UserRole } from '@/types/communio';

interface NavItem {
  key: ModuleKey;
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ALL_NAV_ITEMS: NavItem[] = [
  { key: 'overview', href: '/', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { key: 'zet_approvals', href: '/zet-approvals', label: 'ZET Approvals', shortLabel: 'Approvals', icon: ClipboardCheck },
  { key: 'weekend_scheduler', href: '/weekend-scheduler', label: 'Weekend Scheduler', shortLabel: 'Wknd Sched', icon: CalendarClock },
  { key: 'admin_report', href: '/weekend-admin-report', label: 'Admin Reports', shortLabel: 'Reports', icon: ClipboardCheck },
  { key: 'weekend', href: '/weekend', label: 'Pillar 1: Weekend', shortLabel: 'Weekend', icon: CalendarClock },
  { key: 'teams', href: '/teams', label: 'Pillar 2: Teams', shortLabel: 'Teams', icon: Users },
  { key: 'community', href: '/community', label: 'Pillar 3: Community', shortLabel: 'Community', icon: HeartHandshake },
  { key: 'structure', href: '/structure', label: 'Pillar 4: Structure', shortLabel: 'Structure', icon: Building2 },
  { key: 'library', href: '/library', label: 'Library', shortLabel: 'Library', icon: BookOpen },
  { key: 'audit_log', href: '/audit-log', label: 'Audit Log', shortLabel: 'Audit', icon: History },
  { key: 'scheduler', href: '/scheduler', label: 'Calendar', shortLabel: 'Calendar', icon: CalendarDays },
  { key: 'team_portal', href: '/team-portal', label: 'Team Portal', shortLabel: 'Team', icon: HeartHandshake },
  { key: 'member_portal', href: '/member-portal', label: 'Member Portal', shortLabel: 'Schedules', icon: CalendarDays },
  { key: 'my_profile', href: '/my-profile', label: 'Our Profile', shortLabel: 'Our Profile', icon: UserCog },
];

function getNavItemsForRole(role: UserRole, isClergyReligious = false): NavItem[] {
  const tier = getAccessTier(role);
  const adaptProfileItem = (item: NavItem): NavItem =>
    item.key === 'my_profile' && isClergyReligious
      ? { ...item, label: 'My Profile', shortLabel: 'My Profile' }
      : item;

  if (tier === 'zet') {
    const keys: ModuleKey[] = [
      'overview',
      'zet_approvals',
      'weekend_scheduler',
      'admin_report',
      'weekend',
      'teams',
      'community',
      'structure',
      'library',
      'audit_log',
      'scheduler',
    ];
    return keys.map((k) => adaptProfileItem(ALL_NAV_ITEMS.find((i) => i.key === k)!));
  }
  if (tier === 'pillar') {
    const keys: ModuleKey[] = [
      'overview',
      ...(role === 'pillar_weekend' ? (['weekend_scheduler'] as ModuleKey[]) : []),
      'weekend',
      'teams',
      'community',
      'structure',
      'library',
      ...(role === 'pillar_structure' ? (['audit_log'] as ModuleKey[]) : []),
      'scheduler',
    ];
    return keys.map((k) => adaptProfileItem(ALL_NAV_ITEMS.find((i) => i.key === k)!));
  }
  if (tier === 'presenting_team') {
    const keys: ModuleKey[] = ['team_portal', 'admin_report', 'weekend', 'my_profile'];
    return keys.map((k) => adaptProfileItem(ALL_NAV_ITEMS.find((i) => i.key === k)!));
  }
  const keys: ModuleKey[] = ['member_portal', 'my_profile'];
  return keys.map((k) => adaptProfileItem(ALL_NAV_ITEMS.find((i) => i.key === k)!));
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOnline, setIsOnline] = useState(true);
  const [hasHydrated, setHasHydrated] = useState(false);

  const authenticatedRole = useCommunioStore((s) => s.authenticatedRole);
  const activeRole = useCommunioStore((s) => s.activeRole);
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

  useEffect(() => {
    if (!hasHydrated || typeof window === 'undefined') return;
    const currentBuildId = process.env.NEXT_PUBLIC_BUILD_ID || '';
    if (!currentBuildId) return;
    try {
      const lastSeenBuild = window.localStorage.getItem('wwme_dop_last_seen_build');
      if (lastSeenBuild !== currentBuildId) {
        window.localStorage.setItem('wwme_dop_last_seen_build', currentBuildId);
        if (isAuthenticated) {
          logout();
        }
        if (pathname !== '/') {
          router.replace('/');
        }
        return;
      }
    } catch {
      // Storage unavailable
    }

    if (!isAuthenticated && !isPublicAuthRoute) {
      router.replace('/');
    }
  }, [hasHydrated, isAuthenticated, isPublicAuthRoute, logout, pathname, router]);

  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const accessTier = getAccessTier(activeRole);
  const authenticatedTier = getAccessTier(authenticatedRole);
  const switchableRoles = getSwitchableRolesForAuthenticatedRole(authenticatedRole);
  const canSwitchViews = switchableRoles.length > 1;
  const isPreviewingOtherView = activeRole !== authenticatedRole;
  const currentClaimedProfile = communityProfiles.find((p) => p.id === claimedProfileId);
  const isClergyReligious =
    activeRole === 'zet_priest' || currentClaimedProfile?.entityType === 'clergy_religious';
  const visibleNavItems = getNavItemsForRole(activeRole, isClergyReligious);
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

  const urgentAlertsCount = preWeekendTasks.filter(
    (t) =>
      t.weekendId === activeWeekend?.id &&
      t.status !== 'completed' &&
      (t.urgency === 'critical' || t.urgency === 'overdue' || t.urgency === 'warning')
  ).length;
  const activeProfile = DEMO_BOARD_PROFILES.find((p) => p.role === activeRole) ?? DEMO_BOARD_PROFILES[0];
  const roleMeta = ROLE_METADATA[activeRole];

  const handleLogout = () => {
    logout();
    router.replace('/');
  };

  const showPortalChrome = hasHydrated && isAuthenticated && !isPublicAuthRoute;

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#FAFAF8] text-[#53565A]">
      {/* Top Upcoming Weekend Countdown Strip */}
      {upcomingWeekend && countdownTitle && showPortalChrome && (
        <div className="bg-[#CB333B] text-white">
          <div className="mx-auto flex min-h-[38px] max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:flex-nowrap sm:px-6">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <Link
                href={accessTier === 'encountered' ? '/member-portal' : accessTier === 'presenting_team' ? '/team-portal' : '/weekend'}
                onClick={() => setActiveWeekendId(upcomingWeekend.id)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#F0B323] px-3 py-0.5 text-xs font-semibold text-slate-900 shadow-xs transition-colors hover:bg-[#D89E1A]"
              >
                <CalendarClock className="h-3.5 w-3.5" />
                {countdownTitle}
              </Link>
              <span className="hidden sm:inline truncate font-normal text-white/95">
                {upcomingWeekend.venueName} • {upcomingWeekend.startDate}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2.5">
              <InviteCoupleReligiousButton weekend={upcomingWeekend} variant="strip" />
              <span className="hidden md:inline-flex w-[74px] shrink-0 items-center justify-end gap-1 text-[11px] text-white/85 whitespace-nowrap">
                {isOnline ? <Wifi className="h-3 w-3 text-[#F0B323]" /> : <WifiOff className="h-3 w-3 text-amber-200" />}
                {isOnline ? 'synced' : 'offline pwa'}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:inline-flex w-[86px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-white transition-colors hover:bg-white/25 whitespace-nowrap"
              >
                <LogOut className="h-3 w-3 text-[#F0B323]" />
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Official www.wwme.ph Inspired Clean Two-Tier Sticky Header */}
      {!isSplashScreen && (
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur-md">
        {/* Row 1: Fixed Identity & Right-Edge Controls Bar (never competes with nav tabs for horizontal space) */}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:h-[68px] sm:gap-3 sm:px-6">
          {/* Left: Official WWME Horizontal Logo (Fixed Left Anchor) */}
          <Link
            href={showPortalChrome ? getDefaultRouteForRole(activeRole) : '/login'}
            className="flex items-center gap-2.5 shrink-0 group min-w-0"
          >
            <img
              src="/logos/WWME_Horizontal_Logo_RGB_1.png"
              alt="Worldwide Marriage Encounter"
              width={184}
              height={50}
              className="h-7 w-auto object-contain transition-transform group-hover:scale-[1.02] sm:h-9 md:h-10"
            />
            <span className="hidden md:inline-flex shrink-0 items-center rounded-full border border-[#CB333B]/20 bg-[#CB333B]/6 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-[#CB333B] lowercase whitespace-nowrap">
              philippines web portal
            </span>
          </Link>

          {/* Right: Authenticated Controls OR Sign In Link */}
          {showPortalChrome ? (
            <div className="flex items-center justify-end gap-2 shrink-0">
              {/* Role-Specific Alerts Slot (positioned left of fixed anchor controls so appearing/disappearing never shifts them) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {accessTier === 'zet' && pendingRegistrationsCount > 0 && (
                  <Link
                    href="/roster?tab=pending"
                    title="Pending Registrations Awaiting Pillar Verification"
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#F0B323] bg-[#F0B323]/20 px-2.5 sm:px-3 text-xs font-semibold text-[#7A5800] transition-colors hover:bg-[#F0B323]/30 whitespace-nowrap"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-[#CB333B]" />
                    <span className="hidden md:inline">Pending</span>
                    <span className="rounded-full bg-[#CB333B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {pendingRegistrationsCount}
                    </span>
                  </Link>
                )}
                {activeWeekend && (accessTier === 'zet' || accessTier === 'pillar') && (
                  <Link
                    href={`/weekends/${activeWeekend.id}/pre-weekend`}
                    title="Pre-Weekend Urgent Alerts & T-Minus Reminders"
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-[#FAFAF8] text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:text-[#CB333B]"
                  >
                    <Bell className="h-4 w-4" />
                    {urgentAlertsCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-[10px] font-bold text-white shadow-xs">
                        {urgentAlertsCount}
                      </span>
                    )}
                  </Link>
                )}
              </div>

              {/* Fixed Right-Edge Anchor Group: Avatar + Fixed-Width View Switcher + Fixed-Width Log Out */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div
                  className={cn(
                    'hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1',
                    activeRole === 'zet_couple'
                      ? 'bg-[#F0B323]/25 text-[#7A5800] ring-[#F0B323]'
                      : 'bg-[#F0B323]/15 text-[#7A5800] ring-[#F0B323]/50'
                  )}
                >
                  {activeRole === 'zet_couple' ? (
                    <Crown className="h-4 w-4 text-[#CB333B]" />
                  ) : (
                    activeProfile.coupleNickname.slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="flex w-[140px] sm:w-[225px] shrink-0 flex-col">
                  {canSwitchViews ? (
                    <>
                      <label htmlFor="header-role-switcher" className="sr-only">
                        Switch User Interface View
                      </label>
                      <select
                        id="header-role-switcher"
                        value={
                          accessTier === 'zet' &&
                          ['/roster', '/weekend-scheduler', '/zet-approvals', '/safeguarding', '/audit-log'].some(
                            (r) => pathname.startsWith(r)
                          )
                            ? `route:${
                                ['/roster', '/weekend-scheduler', '/zet-approvals', '/safeguarding', '/audit-log'].find(
                                  (r) => pathname.startsWith(r)
                                )
                              }`
                            : activeRole
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val.startsWith('route:')) {
                            const targetRoute = val.slice('route:'.length);
                            if (activeRole !== authenticatedRole) {
                              setActiveRole(authenticatedRole);
                            }
                            router.push(targetRoute);
                            return;
                          }
                          const nextRole = val as UserRole;
                          if (!switchableRoles.includes(nextRole)) return;
                          setActiveRole(nextRole);
                          router.push(getDefaultRouteForRole(nextRole));
                        }}
                        className={cn(
                          'h-9 w-full truncate cursor-pointer rounded-full border px-2.5 sm:px-3 text-xs font-medium text-[#53565A] transition-colors focus:border-[#CB333B] focus:outline-none',
                          isPreviewingOtherView
                            ? 'border-[#F0B323] bg-[#F0B323]/20 font-semibold text-[#7A5800] ring-1 ring-[#F0B323]'
                            : activeRole === 'zet_couple'
                            ? 'border-[#F0B323] bg-[#F0B323]/10 font-semibold text-[#53565A] ring-1 ring-[#F0B323]/40'
                            : 'border-gray-200 bg-[#FAFAF8] hover:border-[#CB333B]/50'
                        )}
                      >
                        {authenticatedTier === 'zet' && (
                          <optgroup label="ZET Super-Admin Interface">
                            {(['zet_couple', 'zet_priest'] as UserRole[])
                              .filter((r) => switchableRoles.includes(r))
                              .map((r) => (
                                <option key={r} value={r}>
                                  {r === 'zet_couple' ? '👑 ' : ''}View: {ROLE_METADATA[r].label}
                                </option>
                              ))}
                          </optgroup>
                        )}
                        {authenticatedTier === 'zet' && (
                          <optgroup label="ZET Modules & Directory">
                            <option value="route:/roster">Community Roster &amp; Directory</option>
                            <option value="route:/weekend-scheduler">Weekend Scheduler</option>
                            <option value="route:/zet-approvals">
                              ZET Approvals{pendingZetApprovalsCount > 0 ? ` (${pendingZetApprovalsCount})` : ''}
                            </option>
                            <option value="route:/safeguarding">Safeguarding Vault</option>
                            <option value="route:/audit-log">Audit Log</option>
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
                                View: {ROLE_METADATA[r].label}
                              </option>
                            ))}
                        </optgroup>
                        <optgroup label="Member Interfaces">
                          {(['presenting_team', 'encountered_member'] as UserRole[])
                            .filter((r) => switchableRoles.includes(r))
                            .map((r) => (
                              <option key={r} value={r}>
                                View: {ROLE_METADATA[r].label}
                              </option>
                            ))}
                        </optgroup>
                      </select>
                      <span className="hidden sm:block h-[15px] leading-[15px] pl-3 pt-0.5 text-[10px] font-normal text-[#53565A]/70 truncate">
                        {isPreviewingOtherView
                          ? `Previewing • Signed in as ${ROLE_METADATA[authenticatedRole].shortLabel}`
                          : `Switch View • ${roleMeta.pillar}`}
                      </span>
                    </>
                  ) : (
                    <div className="flex h-9 w-full items-center truncate rounded-full border border-gray-200 bg-[#FAFAF8] px-3 text-xs font-semibold text-[#53565A]">
                      <span className="truncate">{roleMeta.label}</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Log Out"
                  aria-label="Log Out"
                  className="inline-flex h-9 w-9 sm:w-[92px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#CB333B]/30 bg-red-50/70 sm:px-3 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#CB333B] hover:text-white whitespace-nowrap"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#CB333B]/30 bg-red-50/60 px-4 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#CB333B] hover:text-white"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Row 2: Dedicated Full-Width Navigation Tab Bar (hidden for ZET view — ZET switches via dropdown only) */}
        {showPortalChrome && accessTier !== 'zet' && (
          <div
            className={cn(
              visibleNavItems.length <= 5 && 'hidden sm:block',
              'border-t border-gray-100 bg-[#FAFAF8]/95'
            )}
          >
            <nav
              aria-label="Main Portal Navigation"
              className="mx-auto flex h-[46px] max-w-7xl items-center gap-1.5 overflow-x-auto no-scrollbar px-4 sm:px-6"
            >
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                const isVaultLocked = item.key === 'safeguarding' && !canAccessConfidentialVault(activeRole);
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
                      active
                        ? 'bg-[#CB333B] text-white shadow-xs'
                        : 'border border-gray-200/80 bg-white text-[#53565A] hover:border-[#CB333B]/40 hover:text-[#CB333B]'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                    {item.key === 'zet_approvals' && pendingZetApprovalsCount > 0 && (
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                          active ? 'bg-[#F0B323] text-slate-900' : 'bg-[#CB333B] text-white'
                        )}
                      >
                        {pendingZetApprovalsCount}
                      </span>
                    )}
                    {isVaultLocked && <Lock className="h-3 w-3 opacity-60" aria-label="Confidential vault restricted" />}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}

        {/* Row 3: Active View-Switch Preview Banner (placed below nav bar so Row 1 & Row 2 never shift vertically) */}
        {showPortalChrome && isPreviewingOtherView && (
          <div className="border-t border-[#F0B323]/40 bg-[#F0B323]/15">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-[#7A5800] sm:px-6">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Eye className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                <span>
                  Viewing <strong>{roleMeta.label}</strong> interface (signed in as{' '}
                  <strong>{ROLE_METADATA[authenticatedRole].label}</strong>)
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
      )}

      {/* Main Content Area (full-bleed on splash screen; padded container inside portal) */}
      <main
        className={
          isSplashScreen
            ? 'flex-1 w-full'
            : 'flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 sm:pb-10'
        }
      >
        <div className={isSplashScreen ? 'w-full' : 'mx-auto max-w-7xl min-w-0'}>
          {(!hasHydrated || !isAuthenticated) && !isPublicAuthRoute ? (
            <div className="flex min-h-[40vh] items-center justify-center text-xs text-[#53565A]/70">
              Redirecting to Sign In...
            </div>
          ) : (
            children
          )}
        </div>
      </main>

      {/* Persistent Global Footer (All Public & Authenticated Routes) */}
      <footer
        className={`border-t border-gray-100 bg-white py-4 safe-pb ${
          showPortalChrome ? 'pb-20 sm:pb-4' : ''
        }`}
      >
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
            {showPortalChrome && (
              <>
                <span className="hidden md:inline text-gray-300">|</span>
                <p className="hidden md:inline">Offline-Ready PWA • Role: {roleMeta.label}</p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cursor-pointer font-semibold text-[#CB333B] hover:underline"
                >
                  Log Out
                </button>
              </>
            )}
          </div>
        </div>
      </footer>

      {/* Narrow Phone / Cover-Screen Sticky Bottom Navigation (< sm) */}
      {showPortalChrome && accessTier !== 'zet' && (
        <nav
          aria-label="Mobile Bottom Navigation"
          className="fixed inset-x-0 bottom-0 z-40 flex items-stretch justify-around border-t border-gray-100 bg-white/95 shadow-[0_-2px_10px_rgba(0,0,0,0.04)] backdrop-blur-md safe-pb sm:hidden"
        >
          {visibleNavItems.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  'relative flex flex-1 min-h-[56px] flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium transition-colors',
                  active ? 'text-[#CB333B] font-semibold' : 'text-[#53565A]/70'
                )}
              >
                {active && <span className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-[#F0B323]" />}
                <Icon className={cn('h-5 w-5', active ? 'text-[#CB333B]' : 'text-[#53565A]/60')} />
                <span className="truncate">{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
