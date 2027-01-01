'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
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
  Search,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCoupleName, getMemberInitials } from '@/lib/formatters';
import {
  getTestRolePreset,
  isAuthBypassEnabled,
  resolveActiveVocation,
} from '@/lib/testing-roles';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import { getAccessTier, ROLE_METADATA } from '@/lib/rbac';
import {
  getSidebarNavGroups,
  isSidebarItemActive,
  type SidebarIconKey,
} from '@/lib/sidebar-nav';
import { SpokeHeader } from '@/components/SpokeHeader';
import { TestRoleSwitcher } from '@/components/layout/TestRoleSwitcher';
import {
  TextSizeHeaderPopover,
  TextSizeSegmentedControl,
} from '@/components/layout/TextSizeControl';
import { BoardInvitationModal } from '@/components/zet/BoardInvitationModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { SUPPORTED_DIALECTS } from '@/lib/i18n/dialects';
import {
  applyTextScalePreference,
  readSavedTextScale,
  resolveActiveViewportState,
  TEXT_SCALE_EVENT,
  VIEWPORT_MODE_EVENT,
  type TextScalePreference,
  type ViewportModeChangeDetail,
  type ViewportViewMode,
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
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [textScale, setTextScale] = useState<TextScalePreference>('normal');

  const [viewMode, setViewMode] = useState<ViewportViewMode>('desktop');

  useEffect(() => {
    if (!profileMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileMenuOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let lastLayoutKey = '';
    const applyLayout = (state: ViewportModeChangeDetail) => {
      setViewMode(state.resolved);
      const layoutKey = `${state.resolved}:${state.orientation}`;
      if (layoutKey !== lastLayoutKey) {
        lastLayoutKey = layoutKey;
        if (state.resolved === 'tablet' && state.orientation === 'landscape') {
          setSidebarCollapsed(true);
        } else if (state.resolved === 'desktop') {
          try {
            setSidebarCollapsed(window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true');
          } catch {
            setSidebarCollapsed(false);
          }
        }
      }
    };
    const syncInitialClientPrefs = () => {
      setTextScale(readSavedTextScale());
      applyLayout(resolveActiveViewportState());
    };
    queueMicrotask(syncInitialClientPrefs);
    const onModeChange = (event: Event) => {
      const custom = event as CustomEvent<ViewportModeChangeDetail>;
      if (custom.detail?.resolved) {
        applyLayout(custom.detail);
      }
    };
    const onTextScaleChange = (event: Event) => {
      const custom = event as CustomEvent<{ scale: TextScalePreference }>;
      if (custom.detail?.scale) {
        setTextScale(custom.detail.scale);
      }
    };
    window.addEventListener(VIEWPORT_MODE_EVENT, onModeChange);
    window.addEventListener(TEXT_SCALE_EVENT, onTextScaleChange);
    return () => {
      window.removeEventListener(VIEWPORT_MODE_EVENT, onModeChange);
      window.removeEventListener(TEXT_SCALE_EVENT, onTextScaleChange);
    };
  }, []);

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

  const handleSelectTextScale = (next: TextScalePreference) => {
    setTextScale(next);
    applyTextScalePreference(next, true);
  };

  const cycleTextScale = () => {
    const next: TextScalePreference =
      textScale === 'normal' ? 'lg' : textScale === 'lg' ? 'xl' : 'normal';
    handleSelectTextScale(next);
  };

  const activeRole = useCommunioStore((s) => s.activeRole);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const activeDialect = useCommunioStore((s) => s.activeDialect);
  const setActiveDialect = useCommunioStore((s) => s.setActiveDialect);
  const isAuthenticated = useCommunioStore((s) => s.isAuthenticated);
  const setAuthenticatedSession = useCommunioStore((s) => s.setAuthenticatedSession);
  const logout = useCommunioStore((s) => s.logout);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);

  const { authReady, firebaseUser, signOutFirebase } = useFirebaseAuth();
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);
  const bypassAuth = isAuthBypassEnabled();
  const effectivelyAuthenticated =
    bypassAuth || isAuthenticated || Boolean(firebaseUser?.emailVerified);

  const isSplashScreen =
    (pathname === '/' && hasHydrated && !effectivelyAuthenticated) ||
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
  const isAdminTier = accessTier === 'zet' || accessTier === 'pillar';
  const currentClaimedProfile = communityProfiles.find((p) => p.id === claimedProfileId);
  const activePreset = getTestRolePreset(testRolePresetId);
  const activeVocation = resolveActiveVocation({
    testRolePresetId,
    activeRole,
    profile: currentClaimedProfile,
  });
  const isClergyReligious = activeVocation === 'religious';
  const roleMeta = ROLE_METADATA[activeRole];
  const displayPersonaName = formatCoupleName(
    activePreset?.personaName || currentClaimedProfile?.displayName || roleMeta.shortLabel
  );
  const avatarInitials = getMemberInitials(displayPersonaName);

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

  // Distraction-free Sacred Space (/dialogue) and Post-Login Choice (/choose-view)
  if (isDistractionFreeRoute) {
    return (
      <div className="min-h-svh overflow-x-clip bg-[#FAF9F6] text-[#1A1C1E]">
        {!hasHydrated || !effectivelyAuthenticated ? (
          <div className="flex min-h-svh items-center justify-center px-4 text-xs font-normal text-[#53565A]/70">
            Preparing your calm space...
          </div>
        ) : (
          children
        )}
      </div>
    );
  }

  // Deterministic SSR/first-render gate on root Hub while Zustand persist hydrates
  if (pathname === '/' && !hasHydrated) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-[#FAF9F6] px-4 text-xs font-normal text-[#53565A]/75">
        Loading WWME DOP Hub...
      </div>
    );
  }

  // Public / Splash routes render without authenticated Hub/Spoke chrome
  if (!showPortalChrome) {
    return (
      <div className="flex min-h-svh flex-col overflow-x-clip bg-[#FAF9F6] text-[#53565A]">
        {!isSplashScreen && (
          <header className="sticky top-0 z-40 border-b border-gray-200/75 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
              <Link href="/" className="inline-flex shrink-0 items-center px-2 py-1">
                <img
                  src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
                  alt="Worldwide Marriage Encounter"
                  width={160}
                  height={80}
                  className="h-9 w-auto object-contain"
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
              <div className="flex min-h-[40svh] items-center justify-center text-xs text-[#53565A]/70">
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
                src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
                alt="WWME Official Mark"
                width={48}
                height={24}
                className="h-6 w-auto grayscale opacity-70 object-contain"
              />
              <p className="text-xs">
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
    <div className="flex min-h-svh w-full overflow-x-clip bg-[#FAF9F6] text-[#53565A]">
      {/* ===================================================================== */}
      {/* DESKTOP COLLAPSIBLE LEFT SIDEBAR (w-64 expanded / w-16 icon rail collapsed) */}
      {/* ===================================================================== */}
      <aside
        aria-label="Portal Navigation Sidebar"
        className={cn(
          'app-desktop-sidebar hidden md:flex shrink-0 flex-col sticky top-0 h-svh border-r border-gray-200/80 bg-white transition-[width] duration-200 ease-out z-30',
          sidebarCollapsed ? 'w-16' : 'w-64'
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
                src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
                alt="Worldwide Marriage Encounter"
                width={156}
                height={78}
                className="h-10 w-auto object-contain"
              />
            </Link>
          )}
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            title={sidebarCollapsed ? 'Expand navigation menu' : 'Collapse navigation menu'}
            aria-label={sidebarCollapsed ? 'Expand navigation menu' : 'Collapse navigation menu'}
            aria-expanded={!sidebarCollapsed}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200/80 bg-[#FAF9F6] text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-white hover:text-[#CB333B]"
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
                <p className="px-2.5 pb-1 text-xs font-medium lowercase text-[#53565A]/65">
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
                          'relative flex min-h-[44px] items-center rounded-xl text-xs transition-colors',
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
                            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-xs font-bold text-white tabular-nums">
                              {unreadCount > 9 ? '9+' : unreadCount}
                            </span>
                          ) : (
                            <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#CB333B] px-1.5 text-xs font-bold text-white tabular-nums">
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
            <div className="px-2 py-1 text-xs text-[#53565A]/80">
              <p className="truncate font-semibold text-[#1A1C1E]">{roleMeta.shortLabel}</p>
              <p className="truncate font-normal text-[#53565A]">{displayPersonaName}</p>
            </div>
          )}

          {!sidebarCollapsed && (
            <div className="space-y-2">
              <label className="inline-flex h-10 w-full min-w-0 items-center gap-1.5 rounded-xl border border-gray-200 bg-[#FAF9F6] px-2.5 text-xs font-montserrat-light text-[#53565A]">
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

              <div className="space-y-1">
                <p className="px-1 text-xs font-medium text-[#53565A]">Text Size</p>
                <TextSizeSegmentedControl
                  textScale={textScale}
                  onSelectTextScale={handleSelectTextScale}
                  compact
                />
              </div>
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
          <div className="relative z-10 flex h-svh w-[80vw] max-w-[80vw] flex-col bg-white shadow-2xl">
            {/* Drawer Header: Official WWME Logo + Top-Right X Close Button */}
            <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-200/80 px-4">
              <Link
                href="/member-portal"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="WWME Philippines Community Hub"
                className="inline-flex min-w-0 items-center py-1"
              >
                <img
                  src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
                  alt="Worldwide Marriage Encounter"
                  width={156}
                  height={78}
                  className="h-10 w-auto object-contain"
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
                  <p className="px-3 pb-1 text-xs font-medium lowercase text-[#53565A]/65">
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
                              <span className="inline-flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#CB333B] px-1.5 text-xs font-bold text-white tabular-nums">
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

            {/* Drawer Footer: Active Persona, Dialect, Text Size, Privacy & Sign Out */}
            <div className="shrink-0 border-t border-gray-200/80 bg-[#FAF9F6]/70 p-3.5 space-y-2.5 safe-pb">
              <div className="rounded-xl border border-gray-200/80 bg-white px-3 py-2">
                <p className="truncate text-sm font-semibold text-[#1A1C1E]">{displayPersonaName}</p>
                <p className="truncate text-xs font-normal text-[#53565A]">{roleMeta.shortLabel}</p>
              </div>

              <label className="inline-flex h-11 w-full min-w-0 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm text-[#53565A]">
                <Globe className="h-4 w-4 text-[#00A3AD] shrink-0" />
                <select
                  aria-label="Select portal dialect"
                  value={activeDialect}
                  onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                  className="min-w-0 flex-1 bg-transparent text-sm text-[#53565A] focus:outline-none"
                >
                  {SUPPORTED_DIALECTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>

              <div className="space-y-1">
                <p className="px-1 text-xs font-semibold text-[#53565A]">Text Size</p>
                <TextSizeSegmentedControl
                  textScale={textScale}
                  onSelectTextScale={handleSelectTextScale}
                />
              </div>

              <PWAInstallButton
                variant="drawer"
                onAction={() => setMobileDrawerOpen(false)}
              />

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileDrawerOpen(false);
                    openPrivacyModal();
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#53565A]/85 hover:text-[#CB333B]"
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
      <div className="app-workspace-canvas flex min-h-svh min-w-0 flex-1 flex-col bg-[#FAF9F6]">
        {isHubRoute ? (
          /* Sticky Hub Top Header — slim safe-area bar on mobile, clean search/bell/avatar right cluster */
          <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md safe-pt">
            <div className="mx-auto flex h-13 sm:h-[60px] max-w-7xl 2xl:max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
              {/* Left: Fixed 3-Line Menu Trigger + Official WWME Horizontal Logo */}
              <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={handleNavigationMenuTrigger}
                  title="Toggle navigation menu"
                  aria-label="Open or toggle navigation menu"
                  className="app-mobile-menu-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B]"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <Link
                  href="/member-portal"
                  aria-label="WWME Philippines Community Hub"
                  className="inline-flex min-w-0 shrink items-center py-1 sm:px-2"
                >
                  <img
                    src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
                    alt="Worldwide Marriage Encounter"
                    width={160}
                    height={80}
                    className="h-7 w-auto max-w-[96px] object-contain min-[380px]:h-8 min-[380px]:max-w-[128px] sm:h-9 sm:max-w-[172px]"
                  />
                </Link>
              </div>

              {/* Right: Text Size (A/A+/A++), Search, Notification Bell, User Profile Menu */}
              <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                <TextSizeHeaderPopover
                  textScale={textScale}
                  onSelectTextScale={handleSelectTextScale}
                />

                <Link
                  href="/roster"
                  title="Search Community List"
                  aria-label="Search Community List"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
                >
                  <Search className="h-[18px] w-[18px]" />
                </Link>

                <Link
                  href="/notifications"
                  title="Notifications & Reminders"
                  aria-label={
                    unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
                  }
                  className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
                >
                  <Bell className="h-[18px] w-[18px]" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-xs font-bold text-white tabular-nums">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                <div ref={profileMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={profileMenuOpen}
                    title={`${displayPersonaName} · ${isClergyReligious ? 'My Profile & Settings' : 'Our Profile & Settings'}`}
                    aria-label={isClergyReligious ? 'Open My Profile menu' : 'Open Our Profile menu'}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border border-[#CB333B]/30 bg-[#FFF5F5] text-sm font-semibold text-[#CB333B] transition-colors hover:border-[#CB333B] hover:bg-[#CB333B] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]"
                  >
                    {avatarInitials}
                  </button>

                  {profileMenuOpen && (
                    <div
                      role="menu"
                      aria-label="User Profile Menu"
                      className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-72 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-gray-200/90 bg-white p-3 shadow-xl space-y-3"
                    >
                      <div className="border-b border-gray-100 pb-2.5">
                        <p className="text-sm font-semibold text-[#1A1C1E] break-words">
                          {displayPersonaName}
                        </p>
                        <p className="text-xs font-normal text-[#53565A] break-words">
                          {roleMeta.shortLabel}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#53565A]">
                          Text Size (Accessibility)
                        </p>
                        <TextSizeSegmentedControl
                          textScale={textScale}
                          onSelectTextScale={handleSelectTextScale}
                        />
                      </div>

                      <div className="space-y-1 border-t border-gray-100 pt-2">
                        <Link
                          href="/my-profile"
                          role="menuitem"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-medium text-[#1A1C1E] transition-colors hover:bg-[#FAF9F6] hover:text-[#CB333B]"
                        >
                          <UserCog className="h-4 w-4 shrink-0 text-[#CB333B]" />
                          <span>{isClergyReligious ? 'My Profile' : 'Our Profile'}</span>
                        </Link>
                        <PWAInstallButton
                          variant="menu"
                          onAction={() => setProfileMenuOpen(false)}
                        />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            openPrivacyModal();
                          }}
                          className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-[#1A1C1E] transition-colors hover:bg-[#FAF9F6] hover:text-[#CB333B]"
                        >
                          <ShieldCheck className="h-4 w-4 shrink-0 text-[#00A3AD]" />
                          <span>Data Privacy Notice</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            void handleLogout();
                          }}
                          className="flex min-h-[44px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-[#CB333B] transition-colors hover:bg-[#FFF5F5]"
                        >
                          <LogOut className="h-4 w-4 shrink-0" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </header>
        ) : (
          /* Sticky Spoke Top Bar on every focused sub-page */
          <SpokeHeader
            textScale={textScale}
            onCycleTextScale={cycleTextScale}
            onSelectTextScale={handleSelectTextScale}
            onOpenMobileMenu={handleNavigationMenuTrigger}
            viewMode={viewMode}
          />
        )}

        {/* Main Content Canvas (overflow-x-clip keeps sticky header intact; pb-24 clears bottom bars & floating switcher) */}
        <main className="flex-1 min-w-0 overflow-x-clip px-3 py-2 pb-24 sm:px-6 sm:py-6 md:pb-8">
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
                src="/assets/aistudio/WWME_Primary_Logo_RGB_English_bb8e2d3b.png"
                alt="WWME Official Mark"
                width={48}
                height={24}
                className="h-6 w-auto grayscale opacity-70 object-contain"
              />
              <p className="text-xs">
                © 2026 WWME Philippines – Diocese of Parañaque. All rights reserved.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="footer" />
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

      {/* [TESTING ONLY] Floating ZET Role-Switcher Dropdown — remove this line + TestRoleSwitcher.tsx (or flip ENABLE_FLOATING_ZET_ROLE_SWITCHER=false) when done testing */}
      <TestRoleSwitcher />

      {/* Global Login Interceptor for Pending Zone Board Invitations */}
      <BoardInvitationModal />
    </div>
  );
}
