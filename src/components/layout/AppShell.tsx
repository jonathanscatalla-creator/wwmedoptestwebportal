'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarClock,
  CalendarDays,
  CalendarHeart,
  Camera,
  ClipboardCheck,
  Compass,
  Crown,
  Eye,
  FileText,
  Flame,
  Globe,
  HeartHandshake,
  History,
  Home,
  LogOut,
  Menu,
  MessageCircleHeart,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import {
  getAccessTier,
  getSwitchableRolesForAuthenticatedRole,
  ROLE_METADATA,
} from '@/lib/rbac';
import {
  getSidebarNavGroups,
  isSidebarItemActive,
  type SidebarIconKey,
} from '@/lib/sidebar-nav';
import { SpokeHeader } from '@/components/SpokeHeader';
import { ViewModeSelector } from '@/components/layout/ViewModeSelector';
import { BoardInvitationModal } from '@/components/zet/BoardInvitationModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { SUPPORTED_DIALECTS } from '@/lib/i18n/dialects';
import {
  applyViewportPreference,
  resolveActiveViewportState,
  TEXT_SCALE_STORAGE_KEY,
  VIEWPORT_MODE_EVENT,
  type TextScalePreference,
  type ViewportModeChangeDetail,
  type ViewportViewMode,
  type ViewportViewPreference,
} from '@/components/providers/ScreenAdaptationProvider';
import type { BoardNotificationRoleKey, SupportedDialect, UserRole } from '@/types/communio';

const SIDEBAR_COLLAPSED_KEY = 'wwme_sidebar_collapsed';

function renderSidebarIcon(icon: SidebarIconKey, className = 'h-[18px] w-[18px] shrink-0') {
  switch (icon) {
    case 'home':
      return <Home className={className} />;
    case 'dialogue':
      return <MessageCircleHeart className={className} />;
    case 'crown':
      return <Crown className={className} />;
    case 'approvals':
      return <ClipboardCheck className={className} />;
    case 'history':
      return <History className={className} />;
    case 'weekend':
      return <CalendarHeart className={className} />;
    case 'weekend_scheduler':
      return <CalendarClock className={className} />;
    case 'admin_report':
      return <FileText className={className} />;
    case 'teams':
      return <Flame className={className} />;
    case 'pre_teams':
      return <Sparkles className={className} />;
    case 'deeper':
      return <Compass className={className} />;
    case 'library':
      return <BookOpen className={className} />;
    case 'community':
      return <HeartHandshake className={className} />;
    case 'structure':
      return <Building2 className={className} />;
    case 'team_portal':
      return <HeartHandshake className={className} />;
    case 'roster':
      return <Users className={className} />;
    case 'scheduler':
      return <CalendarDays className={className} />;
    case 'photos':
      return <Camera className={className} />;
    case 'notifications':
      return <Bell className={className} />;
    case 'profile':
      return <UserCog className={className} />;
  }
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [hasHydrated, setHasHydrated] = useState(false);
  const [serverSessionChecked, setServerSessionChecked] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [textScale, setTextScale] = useState<TextScalePreference>(() => {
    if (typeof window === 'undefined') return 'normal';
    try {
      const saved = window.localStorage.getItem(TEXT_SCALE_STORAGE_KEY);
      if (saved === 'lg' || saved === 'xl') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'normal';
  });

  const [viewPreference, setViewPreference] = useState<ViewportViewPreference>('auto');
  const [viewMode, setViewMode] = useState<ViewportViewMode>('desktop');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncMode = () => {
      const state = resolveActiveViewportState();
      setViewPreference(state.preference);
      setViewMode(state.resolved);
    };
    queueMicrotask(syncMode);
    const onModeChange = (event: Event) => {
      const custom = event as CustomEvent<ViewportModeChangeDetail>;
      if (custom.detail?.resolved) {
        setViewPreference(custom.detail.preference);
        setViewMode(custom.detail.resolved);
      }
    };
    window.addEventListener(VIEWPORT_MODE_EVENT, onModeChange);
    window.addEventListener('resize', syncMode, { passive: true });
    window.addEventListener('orientationchange', syncMode, { passive: true });
    return () => {
      window.removeEventListener(VIEWPORT_MODE_EVENT, onModeChange);
      window.removeEventListener('resize', syncMode);
      window.removeEventListener('orientationchange', syncMode);
    };
  }, []);

  const handleViewModeChange = (nextPref: ViewportViewPreference) => {
    const detail = applyViewportPreference(nextPref, true);
    setViewPreference(detail.preference);
    setViewMode(detail.resolved);
    setMobileDrawerOpen(false);
  };

  const toggleSidebarCollapsed = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  };

  const handleNavigationMenuTrigger = () => {
    const sidebarEl =
      typeof document !== 'undefined'
        ? document.querySelector<HTMLElement>('.app-desktop-sidebar')
        : null;
    const isDockedSidebarVisible =
      Boolean(sidebarEl) &&
      typeof window !== 'undefined' &&
      window.getComputedStyle(sidebarEl!).display !== 'none';

    if (isDockedSidebarVisible) {
      toggleSidebarCollapsed();
    } else {
      setMobileDrawerOpen((prev) => !prev);
    }
  };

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
  const setAuthenticatedSession = useCommunioStore((s) => s.setAuthenticatedSession);
  const logout = useCommunioStore((s) => s.logout);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);

  const { authReady, firebaseUser, signOutFirebase } = useFirebaseAuth();
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const effectivelyAuthenticated = isAuthenticated || Boolean(firebaseUser?.emailVerified);

  const isSplashScreen =
    (pathname === '/' && (!hasHydrated || !effectivelyAuthenticated)) ||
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

  const isHubRoute = pathname === '/' || pathname === '/member-portal';

  useEffect(() => {
    const unsub = useCommunioStore.persist.onFinishHydration(() => {
      setHasHydrated(true);
    });
    if (useCommunioStore.persist.hasHydrated()) {
      queueMicrotask(() => setHasHydrated(true));
    }
    return () => {
      unsub();
    };
  }, []);

  // Hydrate server-signed HttpOnly session cookie (supports iframe reloads when localStorage is restricted)
  useEffect(() => {
    let active = true;
    fetch('/api/auth/session', { cache: 'no-store', credentials: 'same-origin' })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            session?: { email: string; role: UserRole; profileId: string | null } | null;
          } | null
        ) => {
          if (!active) return;
          if (data?.authenticated && data.session?.email && !useCommunioStore.getState().isAuthenticated) {
            setAuthenticatedSession({
              email: data.session.email,
              role: data.session.role,
              profileId: data.session.profileId ?? null,
            });
          }
        }
      )
      .catch(() => {
        // Ignore transient network errors
      })
      .finally(() => {
        if (active) setServerSessionChecked(true);
      });
    return () => {
      active = false;
    };
  }, [setAuthenticatedSession]);

  // Dismiss mobile drawer on Escape
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileDrawerOpen]);

  // On every new production commit/deploy, default back to the splash page
  useEffect(() => {
    if (!hasHydrated) return;

    const currentBuildId = process.env.NEXT_PUBLIC_BUILD_ID || '';
    if (currentBuildId && typeof window !== 'undefined' && !isPublicAuthRoute) {
      try {
        const lastSeenBuildId = window.localStorage.getItem('wwme_last_seen_build_id');
        if (lastSeenBuildId !== currentBuildId) {
          window.localStorage.setItem('wwme_last_seen_build_id', currentBuildId);
          if (isAuthenticated && !firebaseUser) {
            logout();
          }
          if (pathname !== '/' && !firebaseUser) {
            router.replace('/');
            return;
          }
        }
      } catch {
        // Ignore storage SecurityError in cross-site preview iframes
      }
    }

    if (!effectivelyAuthenticated && !isPublicAuthRoute) {
      if (!authReady || !serverSessionChecked) {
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
    effectivelyAuthenticated,
    firebaseUser,
    hasHydrated,
    isAuthenticated,
    isPublicAuthRoute,
    logout,
    pathname,
    router,
    serverSessionChecked,
  ]);

  const accessTier = getAccessTier(activeRole);
  const authenticatedTier = getAccessTier(authenticatedRole);
  const isAdminTier = accessTier === 'zet' || accessTier === 'pillar';
  const switchableRoles = getSwitchableRolesForAuthenticatedRole(authenticatedRole);
  const canSwitchViews = switchableRoles.length > 1;
  const isPreviewingOtherView = activeRole !== authenticatedRole;
  const currentClaimedProfile = communityProfiles.find((p) => p.id === claimedProfileId);
  const isClergyReligious =
    activeRole === 'zet_priest' || currentClaimedProfile?.entityType === 'clergy_religious';
  const roleMeta = ROLE_METADATA[activeRole];

  const navGroups = useMemo(
    () => getSidebarNavGroups(activeRole, isClergyReligious),
    [activeRole, isClergyReligious]
  );

  const unreadCount = portalNotifications.filter(
    (n) =>
      n.recipientRoles.includes(activeRole as BoardNotificationRoleKey) &&
      !n.readByRoles.includes(activeRole)
  ).length;

  const handleLogout = async () => {
    setMobileDrawerOpen(false);
    await signOutFirebase();
    logout();
    router.replace('/');
  };

  const showPortalChrome = hasHydrated && effectivelyAuthenticated && !isPublicAuthRoute;

  const renderRoleSelectOptions = () => (
    <>
      {authenticatedTier === 'zet' && (
        <optgroup label="Zone Ecclesial Team (ZET)">
          {(['zet_couple', 'zet_priest'] as UserRole[])
            .filter((r) => switchableRoles.includes(r))
            .map((r) => (
              <option key={r} value={r}>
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
              {r === 'presenting_team' ? 'Presenting Team' : 'Encountered Member'}
            </option>
          ))}
      </optgroup>
    </>
  );

  // Distraction-free Sacred Space (/dialogue) and Post-Login Choice (/choose-view)
  if (isDistractionFreeRoute) {
    return (
      <div className="min-h-dvh overflow-x-clip bg-[#FAF9F6] text-[#53565A]">
        {!hasHydrated || !effectivelyAuthenticated ? (
          <div className="flex min-h-dvh items-center justify-center px-4 text-xs font-montserrat-light text-[#53565A]/70">
            Preparing your calm space...
          </div>
        ) : (
          children
        )}
      </div>
    );
  }

  // Public / Splash routes render without authenticated Hub/Spoke chrome
  if (!showPortalChrome) {
    return (
      <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#FAF9F6] text-[#53565A]">
        {!isSplashScreen && (
          <header className="sticky top-0 z-40 border-b border-gray-200/75 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
              <Link href="/" className="inline-flex shrink-0 items-center px-2 py-1">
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
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#CB333B]/35 bg-white px-4 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#CB333B] hover:text-white whitespace-nowrap"
              >
                Sign In
              </Link>
            </div>
          </header>
        )}

        <main
          className={
            isSplashScreen ? 'flex-1 w-full' : 'flex-1 min-w-0 overflow-x-clip px-4 py-5 sm:px-6 sm:py-6'
          }
        >
          <div className={isSplashScreen ? 'w-full' : 'mx-auto max-w-7xl min-w-0'}>
            {(!hasHydrated || !effectivelyAuthenticated) && !isPublicAuthRoute ? (
              <div className="flex min-h-[40vh] items-center justify-center text-xs text-[#53565A]/70">
                Redirecting...
              </div>
            ) : (
              children
            )}
          </div>
        </main>

        <footer className="border-t border-gray-200/75 bg-white py-4 safe-pb">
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
              <span className="text-gray-300">·</span>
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

  // Authenticated Hub-and-Spoke Portal Shell with Collapsible Left Navigation & Slide-Over Drawer
  return (
    <div
      className={cn(
        'flex min-h-dvh w-full overflow-x-clip bg-[#FAF9F6] text-[#53565A]',
        viewPreference !== 'auto' && viewMode !== 'desktop' && 'justify-center bg-[#F1F0EC]'
      )}
    >
      {/* ===================================================================== */}
      {/* DESKTOP COLLAPSIBLE LEFT SIDEBAR (w-64 expanded / w-[76px] collapsed) */}
      {/* ===================================================================== */}
      <aside
        aria-label="Portal Navigation Sidebar"
        className={cn(
          'app-desktop-sidebar hidden md:flex shrink-0 flex-col sticky top-0 h-dvh border-r border-gray-200/80 bg-white transition-[width] duration-200 ease-out z-30',
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        {/* Sidebar Top: Official WWME Logo + Collapse/Expand Toggle */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-gray-200/75',
            sidebarCollapsed ? 'justify-center px-2' : 'justify-between gap-2 px-3'
          )}
        >
          {!sidebarCollapsed && (
            <Link
              href="/member-portal"
              aria-label="WWME Philippines Community Hub"
              className="inline-flex min-w-0 items-center px-2 py-1"
            >
              <img
                src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                alt="Worldwide Marriage Encounter"
                width={156}
                height={40}
                className="h-8 w-auto object-contain"
              />
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={sidebarCollapsed ? 'Expand navigation menu' : 'Collapse navigation menu'}
            aria-label={sidebarCollapsed ? 'Expand navigation menu' : 'Collapse navigation menu'}
            aria-expanded={!sidebarCollapsed}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200/80 bg-[#FAF9F6] text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-white hover:text-[#CB333B]"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" />
            ) : (
              <PanelLeftClose className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>

        {/* Sidebar Navigation Groups (Role-Permitted Hub & Spoke Links) */}
        <nav
          aria-label="Hub and Spoke Links"
          className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
        >
          {navGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              {!sidebarCollapsed && (
                <p className="px-2.5 pb-1 text-[11px] font-medium lowercase text-[#53565A]/60">
                  {group.label}
                </p>
              )}
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const active = isSidebarItemActive(pathname, item.href);
                  const showBadge = item.badgeType === 'unread_notifications' && unreadCount > 0;
                  return (
                    <li key={item.id}>
                      <Link
                        href={item.href}
                        title={sidebarCollapsed ? item.label : undefined}
                        aria-label={item.label}
                        className={cn(
                          'relative flex min-h-[40px] items-center rounded-xl text-xs transition-colors',
                          sidebarCollapsed
                            ? 'justify-center px-2 py-2'
                            : 'justify-between gap-2.5 px-3 py-2',
                          active
                            ? 'bg-[#FFF5F5] font-semibold text-[#CB333B]'
                            : 'font-medium text-[#53565A] hover:bg-[#FAF9F6] hover:text-[#CB333B]'
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className={active ? 'text-[#CB333B]' : 'text-[#53565A]/75'}>
                            {renderSidebarIcon(item.icon)}
                          </span>
                          {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                        </span>

                        {showBadge &&
                          (sidebarCollapsed ? (
                            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-[9px] font-bold text-white tabular-nums">
                              {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                          ) : (
                            <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#CB333B] px-1.5 text-[10px] font-bold text-white tabular-nums">
                              {unreadCount > 99 ? '99+' : unreadCount}
                            </span>
                          ))}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Sidebar Footer: Role Context, Dialect, Text Size, Sign Out */}
        <div className="shrink-0 border-t border-gray-200/75 p-2.5 space-y-2">
          {!sidebarCollapsed && (
            <div className="px-2 py-1 text-[11px] text-[#53565A]/75">
              <p className="truncate font-semibold text-[#53565A]">{roleMeta.shortLabel}</p>
              {currentClaimedProfile?.displayName && (
                <p className="truncate font-montserrat-light">{currentClaimedProfile.displayName}</p>
              )}
            </div>
          )}

          {!sidebarCollapsed && canSwitchViews && (
            <select
              aria-label="Switch leadership view"
              value={activeRole}
              onChange={(e) => {
                const nextRole = e.target.value as UserRole;
                if (!switchableRoles.includes(nextRole)) return;
                setActiveRole(nextRole);
              }}
              className={cn(
                'h-9 w-full truncate cursor-pointer rounded-xl border px-2.5 text-xs font-medium text-[#53565A] transition-colors focus:border-[#CB333B] focus:outline-none',
                isPreviewingOtherView
                  ? 'border-[#F0B323] bg-[#FFFDF4] font-semibold text-[#7A5800]'
                  : 'border-gray-200 bg-[#FAF9F6] hover:border-[#CB333B]/45 hover:bg-white'
              )}
            >
              {renderRoleSelectOptions()}
            </select>
          )}

          {!sidebarCollapsed && (
            <div className="flex items-center gap-1.5">
              <label className="inline-flex h-9 min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-gray-200 bg-[#FAF9F6] px-2.5 text-xs font-montserrat-light text-[#53565A]">
                <Globe className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                <select
                  aria-label="Select portal dialect"
                  value={activeDialect}
                  onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                  className="min-w-0 flex-1 bg-transparent text-xs font-montserrat-light text-[#53565A] focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_DIALECTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={cycleTextScale}
                title="Adjust text size"
                aria-label={`Text size: ${textScale}. Tap to change.`}
                className={cn(
                  'inline-flex h-9 min-w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-xl border px-2 text-xs font-semibold transition-colors',
                  textScale === 'normal'
                    ? 'border-gray-200 bg-[#FAF9F6] text-[#53565A] hover:border-[#CB333B]/45 hover:bg-white'
                    : 'border-[#CB333B]/40 bg-[#FFF5F5] text-[#CB333B]'
                )}
              >
                {textScale === 'normal' ? 'A' : textScale === 'lg' ? 'A+' : 'A++'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleLogout()}
            title="Sign Out"
            aria-label="Sign Out"
            className={cn(
              'flex h-10 w-full cursor-pointer items-center rounded-xl border border-gray-200/85 bg-white text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-[#FFF5F5] hover:text-[#CB333B]',
              sidebarCollapsed ? 'justify-center px-2' : 'justify-center gap-2 px-3'
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* ===================================================================== */}
      {/* SLIDE-OVER LEFT NAVIGATION DRAWER (Phone, Tablet & Narrow Screens)    */}
      {/* ===================================================================== */}
      {mobileDrawerOpen && (
        <div
          className="app-mobile-drawer fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            aria-hidden="true"
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 z-0 bg-slate-900/45 backdrop-blur-xs"
          />
          <div className="relative z-10 flex h-dvh w-[288px] max-w-[86vw] flex-col bg-white shadow-2xl">
            {/* Drawer Header: Official WWME Logo + Top-Right X Close Button */}
            <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-200/80 px-4">
              <Link
                href="/member-portal"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="WWME Philippines Community Hub"
                className="inline-flex min-w-0 items-center py-1"
              >
                <img
                  src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                  alt="Worldwide Marriage Encounter"
                  width={156}
                  height={40}
                  className="h-8 w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] transition-colors hover:bg-gray-100 hover:text-[#CB333B]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Drawer Navigation Groups */}
            <nav
              aria-label="Mobile Hub and Spoke Links"
              className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
            >
              {navGroups.map((group) => (
                <div key={group.id} className="space-y-1">
                  <p className="px-3 pb-1 text-[11px] font-medium lowercase text-[#53565A]/60">
                    {group.label}
                  </p>
                  <ul className="space-y-1">
                    {group.items.map((item) => {
                      const active = isSidebarItemActive(pathname, item.href);
                      const showBadge =
                        item.badgeType === 'unread_notifications' && unreadCount > 0;
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={() => setMobileDrawerOpen(false)}
                            className={cn(
                              'flex min-h-[44px] items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-sm transition-colors',
                              active
                                ? 'bg-[#FFF5F5] font-semibold text-[#CB333B]'
                                : 'font-medium text-[#53565A] hover:bg-[#FAF9F6] hover:text-[#CB333B]'
                            )}
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <span className={active ? 'text-[#CB333B]' : 'text-[#53565A]/75'}>
                                {renderSidebarIcon(item.icon)}
                              </span>
                              <span className="truncate">{item.label}</span>
                            </span>
                            {showBadge && (
                              <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#CB333B] px-1.5 text-[10px] font-bold text-white tabular-nums">
                                {unreadCount > 99 ? '99+' : unreadCount}
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </nav>

            {/* Drawer Footer: View Switcher (authorized), Dialect, Text Size, Privacy & Sign Out */}
            <div className="shrink-0 border-t border-gray-200/80 bg-[#FAF9F6]/70 p-3.5 space-y-2.5 safe-pb">
              {canSwitchViews && (
                <div className="space-y-1">
                  <label
                    htmlFor="drawer-role-switcher"
                    className="block text-[11px] font-medium text-[#53565A]/75"
                  >
                    Stewardship View
                  </label>
                  <select
                    id="drawer-role-switcher"
                    value={activeRole}
                    onChange={(e) => {
                      const nextRole = e.target.value as UserRole;
                      if (!switchableRoles.includes(nextRole)) return;
                      setActiveRole(nextRole);
                      setMobileDrawerOpen(false);
                    }}
                    className="h-10 w-full truncate rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                  >
                    {renderRoleSelectOptions()}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2">
                <label className="inline-flex h-10 min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 text-xs text-[#53565A]">
                  <Globe className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                  <select
                    aria-label="Select portal dialect"
                    value={activeDialect}
                    onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                    className="min-w-0 flex-1 bg-transparent text-xs text-[#53565A] focus:outline-none"
                  >
                    {SUPPORTED_DIALECTS.map((d) => (
                      <option key={d.code} value={d.code}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={cycleTextScale}
                  aria-label={`Text size: ${textScale}. Tap to change.`}
                  className={cn(
                    'inline-flex h-10 min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border px-2.5 text-xs font-semibold',
                    textScale === 'normal'
                      ? 'border-gray-200 bg-white text-[#53565A]'
                      : 'border-[#CB333B]/40 bg-[#FFF5F5] text-[#CB333B]'
                  )}
                >
                  {textScale === 'normal' ? 'A' : textScale === 'lg' ? 'A+' : 'A++'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    openPrivacyModal();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-[#53565A]/80 hover:text-[#CB333B]"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-[#CB333B]" />
                  RA 10173 Privacy
                </button>
                <button
                  type="button"
                  onClick={() => void handleLogout()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#CB333B]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* RIGHT WORKSPACE COLUMN (Fixed Top Header + Scrollable Canvas)         */}
      {/* ===================================================================== */}
      <div
        className={cn(
          'app-workspace-canvas flex min-h-dvh min-w-0 flex-1 flex-col bg-[#FAF9F6]',
          viewPreference !== 'auto' &&
            viewMode === 'phone' &&
            'mx-auto w-full max-w-[430px] flex-none border-x border-gray-200/80 shadow-sm',
          viewPreference !== 'auto' &&
            viewMode === 'tablet' &&
            'mx-auto w-full max-w-[860px] flex-none border-x border-gray-200/80 shadow-sm'
        )}
      >
        {isHubRoute ? (
          /* Sticky Hub Top Header — remains fixed while scrolling to the bottom */
          <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex h-14 sm:h-16 max-w-7xl 2xl:max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
              {/* Left: Fixed 3-Line Menu Trigger + Auto/Desktop/Tablet/Phone Selector + Official WWME Logo */}
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleNavigationMenuTrigger}
                  title="Toggle navigation menu"
                  aria-label="Open or toggle navigation menu"
                  className="app-mobile-menu-btn inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B]"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <ViewModeSelector
                  preference={viewPreference}
                  value={viewMode}
                  onChange={handleViewModeChange}
                />

                <Link
                  href="/member-portal"
                  aria-label="WWME Philippines Community Hub"
                  className={cn(
                    'min-w-0 shrink items-center px-1 py-1 sm:px-2',
                    viewMode === 'phone' ? 'hidden' : 'hidden min-[480px]:inline-flex'
                  )}
                >
                  <img
                    src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                    alt="Worldwide Marriage Encounter"
                    width={176}
                    height={46}
                    className="h-7 w-auto max-w-[132px] object-contain sm:h-8 sm:max-w-[168px]"
                  />
                </Link>
              </div>

              {/* Right: Quick-Access Icons (/dialogue, /notifications, /my-profile) */}
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <Link
                  href="/dialogue"
                  title="Tonight's 10/10 Dialogue (Sacred Space)"
                  aria-label="Open 10/10 Dialogue Sacred Space"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
                >
                  <MessageCircleHeart className="h-[18px] w-[18px]" />
                </Link>

                <Link
                  href="/notifications"
                  title="Notifications & Reminders"
                  aria-label={
                    unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
                  }
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/my-profile"
                  title={isClergyReligious ? 'My Profile' : 'Our Profile'}
                  aria-label={isClergyReligious ? 'My Profile' : 'Our Profile'}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
                >
                  <UserCog className="h-[18px] w-[18px]" />
                </Link>
              </div>
            </div>

            {/* Gentle Preview Banner when ZET/Pillar is viewing another role */}
            {isPreviewingOtherView && (
              <div className="border-t border-[#F0B323]/45 bg-[#FFFDF4]">
                <div className="mx-auto flex max-w-7xl 2xl:max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs text-[#7A5800] sm:px-6">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
                    <Eye className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                    <span className="truncate">
                      Previewing <strong>{roleMeta.label}</strong>
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => resetActiveRoleToAuthenticated()}
                    className="shrink-0 cursor-pointer rounded-lg bg-[#CB333B] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#B02A31]"
                  >
                    Return to {ROLE_METADATA[authenticatedRole].shortLabel}
                  </button>
                </div>
              </div>
            )}
          </header>
        ) : (
          /* Sticky Spoke Top Bar on every focused sub-page */
          <SpokeHeader
            textScale={textScale}
            onCycleTextScale={cycleTextScale}
            onOpenMobileMenu={handleNavigationMenuTrigger}
            viewPreference={viewPreference}
            viewMode={viewMode}
            onChangeViewMode={handleViewModeChange}
          />
        )}

        {/* Main Content Canvas (overflow-x-clip keeps sticky header intact) */}
        <main className="flex-1 min-w-0 overflow-x-clip px-4 py-5 pb-24 sm:px-6 sm:py-6 md:pb-8">
          <div
            key={isHubRoute ? 'hub' : pathname}
            className={cn(
              'mx-auto max-w-7xl 2xl:max-w-[1440px] min-w-0',
              !isHubRoute && 'spoke-view-enter'
            )}
          >
            {children}
          </div>
        </main>

        {/* Quiet Footer */}
        <footer className="app-desktop-footer hidden md:block border-t border-gray-200/75 bg-white py-4">
          <div className="mx-auto flex max-w-7xl 2xl:max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-6 text-xs text-[#53565A]/75">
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
              <span className="text-gray-300">·</span>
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
                  <span className="text-gray-300">·</span>
                  <span className="text-[#53565A]/80">{roleMeta.shortLabel}</span>
                </>
              )}
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile PWA Thumb-Friendly Bottom Bar (compact <= 56px to respect 15% sticky budget) */}
      <nav
        aria-label="Primary Mobile Navigation"
        className={cn(
          'app-mobile-bottom-nav fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200/85 bg-white/95 backdrop-blur-md md:hidden safe-pb',
          viewPreference !== 'auto' &&
            viewMode === 'phone' &&
            'mx-auto max-w-[430px] border-x border-gray-200/80'
        )}
      >
        <div className="grid h-14 grid-cols-4 items-center">
          <Link
            href="/member-portal"
            className={cn(
              'flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
              isHubRoute ? 'text-[#CB333B] font-semibold' : 'text-[#53565A]/75'
            )}
          >
            <Home className="h-5 w-5" />
            <span>Hub</span>
          </Link>

          <Link
            href="/dialogue"
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#53565A]/75 transition-colors hover:text-[#CB333B]"
          >
            <MessageCircleHeart className="h-5 w-5" />
            <span>10/10</span>
          </Link>

          <Link
            href="/notifications"
            className={cn(
              'relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
              pathname.startsWith('/notifications')
                ? 'text-[#CB333B] font-semibold'
                : 'text-[#53565A]/75'
            )}
          >
            <span className="relative">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-[9px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            <span>Alerts</span>
          </Link>

          <Link
            href="/my-profile"
            className={cn(
              'flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
              pathname.startsWith('/my-profile')
                ? 'text-[#CB333B] font-semibold'
                : 'text-[#53565A]/75'
            )}
          >
            <UserCog className="h-5 w-5" />
            <span>{isClergyReligious ? 'Profile' : 'Our Profile'}</span>
          </Link>
        </div>
      </nav>

      {/* Global Login Interceptor for Pending Zone Board Invitations */}
      <BoardInvitationModal />
    </div>
  );
}
