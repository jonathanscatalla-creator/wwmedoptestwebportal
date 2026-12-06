'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Bell,
  Eye,
  Globe,
  Home,
  LogOut,
  MessageCircleHeart,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePrivacyModal } from '@/hooks/usePrivacyModal';
import {
  getAccessTier,
  getSwitchableRolesForAuthenticatedRole,
  ROLE_METADATA,
} from '@/lib/rbac';
import { SpokeHeader } from '@/components/SpokeHeader';
import { BoardInvitationModal } from '@/components/zet/BoardInvitationModal';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { SUPPORTED_DIALECTS } from '@/lib/i18n/dialects';
import {
  TEXT_SCALE_STORAGE_KEY,
  type TextScalePreference,
} from '@/components/providers/ScreenAdaptationProvider';
import type { BoardNotificationRoleKey, SupportedDialect, UserRole } from '@/types/communio';

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [hasHydrated, setHasHydrated] = useState(false);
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
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);

  const { authReady, signOutFirebase } = useFirebaseAuth();
  const openPrivacyModal = usePrivacyModal((s) => s.openPrivacyModal);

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

  const unreadCount = portalNotifications.filter(
    (n) =>
      n.recipientRoles.includes(activeRole as BoardNotificationRoleKey) &&
      !n.readByRoles.includes(activeRole)
  ).length;

  const handleLogout = async () => {
    await signOutFirebase();
    logout();
    router.replace('/');
  };

  const showPortalChrome = hasHydrated && isAuthenticated && !isPublicAuthRoute;

  // Distraction-free Sacred Space (/dialogue) and Post-Login Choice (/choose-view)
  if (isDistractionFreeRoute) {
    return (
      <div className="min-h-dvh overflow-x-clip bg-[#FAF9F6] text-[#53565A]">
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

  // Public / Splash routes render without authenticated Hub/Spoke chrome
  if (!showPortalChrome) {
    return (
      <div className="flex min-h-dvh flex-col overflow-x-clip bg-[#FAF9F6] text-[#53565A]">
        {!isSplashScreen && (
          <header className="sticky top-0 z-30 border-b border-gray-200/75 bg-white/95 backdrop-blur-md">
            <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
              <Link href="/" className="inline-flex items-center px-2 py-1 shrink-0">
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

  // Authenticated Hub-and-Spoke Portal Shell (Zero Persistent Sidebar!)
  return (
    <div className="flex min-h-dvh flex-col bg-[#FAF9F6] text-[#53565A]">
      {isHubRoute ? (
        /* Hub Top Bar: High-contrast white surface with official horizontal WWME logo & clear space >= 2x cross width */
        <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
          <div className="mx-auto flex min-h-16 max-w-7xl 2xl:max-w-[1440px] items-center justify-between gap-4 px-3 py-2 sm:px-5 lg:px-6">
            {/* Official Full-Color Horizontal WWME Logo — clean, unboxed, generous clear space */}
            <Link
              href="/member-portal"
              aria-label="WWME Philippines Community Hub"
              className="inline-flex shrink-0 items-center px-3 py-1.5"
            >
              <img
                src="/logos/WWME_Horizontal_Logo_RGB_1.png"
                alt="Worldwide Marriage Encounter"
                width={176}
                height={46}
                className="h-8 w-auto object-contain sm:h-9"
              />
            </Link>

            {/* Right Utility Actions */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {canSwitchViews && (
                <select
                  aria-label="Switch leadership view"
                  value={activeRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    if (!switchableRoles.includes(nextRole)) return;
                    setActiveRole(nextRole);
                  }}
                  className={cn(
                    'hidden md:block h-10 max-w-[190px] truncate cursor-pointer rounded-xl border px-3 text-xs font-medium text-[#53565A] transition-colors focus:border-[#CB333B] focus:outline-none',
                    isPreviewingOtherView
                      ? 'border-[#F0B323] bg-[#FFFDF4] font-semibold text-[#7A5800]'
                      : 'border-gray-200 bg-[#FAF9F6] hover:border-[#CB333B]/45 hover:bg-white'
                  )}
                >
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
                </select>
              )}

              <button
                type="button"
                onClick={cycleTextScale}
                title="Adjust text size"
                aria-label={`Text size: ${textScale}. Tap to change.`}
                className={cn(
                  'hidden sm:inline-flex h-10 min-w-[40px] cursor-pointer items-center justify-center rounded-xl border px-2 text-xs font-semibold transition-colors',
                  textScale === 'normal'
                    ? 'border-gray-200 bg-[#FAF9F6] text-[#53565A] hover:border-[#CB333B]/45 hover:bg-white'
                    : 'border-[#CB333B]/40 bg-[#FFF5F5] text-[#CB333B]'
                )}
              >
                {textScale === 'normal' ? 'A' : textScale === 'lg' ? 'A+' : 'A++'}
              </button>

              <label className="hidden lg:inline-flex h-10 items-center gap-1.5 rounded-xl border border-gray-200 bg-[#FAF9F6] px-2.5 text-xs font-montserrat-light text-[#53565A] hover:border-[#00A3AD]/50">
                <Globe className="h-3.5 w-3.5 text-[#00A3AD] shrink-0" />
                <select
                  aria-label="Select portal dialect"
                  value={activeDialect}
                  onChange={(e) => setActiveDialect(e.target.value as SupportedDialect)}
                  className="bg-transparent pr-1 text-xs font-montserrat-light text-[#53565A] focus:outline-none cursor-pointer"
                >
                  {SUPPORTED_DIALECTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </label>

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

              <button
                type="button"
                onClick={() => void handleLogout()}
                title="Sign Out"
                aria-label="Sign Out"
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200/90 bg-white px-3 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-[#FFF5F5] hover:text-[#CB333B] whitespace-nowrap"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>

          {/* Mobile Role Switcher Row (only for ZET/Pillar leaders on narrow screens) */}
          {canSwitchViews && (
            <div className="border-t border-gray-100 bg-[#FAF9F6] px-3 py-2 md:hidden">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="mobile-hub-role-switcher"
                  className="text-[11px] font-medium text-[#53565A]/80 whitespace-nowrap"
                >
                  Stewardship View:
                </label>
                <select
                  id="mobile-hub-role-switcher"
                  value={activeRole}
                  onChange={(e) => {
                    const nextRole = e.target.value as UserRole;
                    if (!switchableRoles.includes(nextRole)) return;
                    setActiveRole(nextRole);
                  }}
                  className="h-9 min-w-0 flex-1 truncate rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-medium text-[#53565A] focus:border-[#CB333B] focus:outline-none"
                >
                  {switchableRoles.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_METADATA[r].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* Gentle Preview Banner when ZET/Pillar is viewing another role */}
          {isPreviewingOtherView && (
            <div className="border-t border-[#F0B323]/45 bg-[#FFFDF4]">
              <div className="mx-auto flex max-w-7xl 2xl:max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs text-[#7A5800] sm:px-5 lg:px-6">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Eye className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                  <span>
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
        /* Spoke Top Bar on every focused sub-page */
        <SpokeHeader textScale={textScale} onCycleTextScale={cycleTextScale} />
      )}

      {/* Main Content Canvas (full-width Hub Bento Grid or focused Spoke workspace) */}
      <main className="flex-1 px-3 py-5 pb-24 sm:px-5 sm:py-6 md:pb-8 lg:px-6">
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
      <footer className="hidden md:block border-t border-gray-200/75 bg-white py-4">
        <div className="mx-auto flex max-w-7xl 2xl:max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 sm:px-5 lg:px-6 text-xs text-[#53565A]/75">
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

      {/* Mobile PWA Thumb-Friendly Bottom Bar (compact <= 56px to respect 15% sticky budget) */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-gray-200/85 bg-white/95 backdrop-blur-md md:hidden safe-pb"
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
