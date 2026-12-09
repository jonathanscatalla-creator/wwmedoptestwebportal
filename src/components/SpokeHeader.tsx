'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  Eye,
  Menu,
  MessageCircleHeart,
  UserCog,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  getAccessTier,
  getSwitchableRolesForAuthenticatedRole,
  ROLE_METADATA,
} from '@/lib/rbac';
import { cn } from '@/lib/utils';
import { ViewModeSelector } from '@/components/layout/ViewModeSelector';
import type { BoardNotificationRoleKey, UserRole } from '@/types/communio';
import type {
  TextScalePreference,
  ViewportViewMode,
  ViewportViewPreference,
} from '@/components/providers/ScreenAdaptationProvider';

interface SpokeHeaderProps {
  /** Optional explicit Spoke title override (lowercase Montserrat Medium). */
  title?: string;
  /** Optional explicit stewardship/section label override. */
  stewardshipLabel?: string;
  /** Optional text scale controls passed from AppShell. */
  textScale?: TextScalePreference;
  onCycleTextScale?: () => void;
  /** Trigger opening or toggling the collapsible navigation pane. */
  onOpenMobileMenu?: () => void;
  /** User preference ('auto' by default, or explicit Desktop / Tablet / Phone override). */
  viewPreference?: ViewportViewPreference;
  /** Active resolved Desktop / Tablet / Phone layout mode. */
  viewMode?: ViewportViewMode;
  onChangeViewMode?: (preference: ViewportViewPreference) => void;
}

interface SpokeMeta {
  title: string;
  stewardship: string;
}

export function resolveSpokeMeta(pathname: string, isClergyOrReligious = false): SpokeMeta {
  if (pathname.startsWith('/my-profile')) {
    return {
      title: isClergyOrReligious ? 'my profile' : 'our profile',
      stewardship: 'Personal Profile & RA 10173 Privacy',
    };
  }
  if (pathname.startsWith('/roster')) {
    return { title: 'community roster', stewardship: 'Diocese of Parañaque Directory' };
  }
  if (pathname.startsWith('/community')) {
    return { title: 'community home', stewardship: 'Pillar 3 · Love Circles & Accompaniment' };
  }
  if (pathname.startsWith('/scheduler')) {
    return { title: 'diocesan scheduler', stewardship: 'Master Calendar & Gatherings' };
  }
  if (pathname.startsWith('/photos')) {
    return { title: 'photo gallery', stewardship: 'Shared Community Memories' };
  }
  if (pathname.startsWith('/notifications')) {
    return { title: 'notifications & reminders', stewardship: 'Gentle Sustaining Alerts' };
  }
  if (pathname.startsWith('/weekend-admin-report')) {
    return { title: 'weekend admin reports', stewardship: 'Pillar 1 · Reporting & Handover' };
  }
  if (pathname.startsWith('/weekend-scheduler')) {
    return { title: 'weekend scheduler', stewardship: 'Pillar 1 · Diocesan Batches' };
  }
  if (pathname.startsWith('/weekend') || pathname.startsWith('/weekends')) {
    return { title: 'the weekend workspace', stewardship: 'Pillar 1 · The Weekend' };
  }
  if (pathname.startsWith('/teams/deeper')) {
    return { title: 'deeper weekend', stewardship: 'Pillar 2 · Formation Gateway' };
  }
  if (pathname.startsWith('/teams/pre-teams')) {
    return { title: 'pre-team discernment', stewardship: 'Pillar 2 · Calling & Accompaniment' };
  }
  if (pathname.startsWith('/teams')) {
    return { title: 'teams & formation', stewardship: 'Pillar 2 · Presenting Teams' };
  }
  if (pathname.startsWith('/structure/finance')) {
    return { title: 'finance stewardship', stewardship: 'Pillar 4 · Finance' };
  }
  if (pathname.startsWith('/structure')) {
    return { title: 'organizing our love', stewardship: 'Pillar 4 · Shared Structure Home' };
  }
  if (pathname.startsWith('/library')) {
    return { title: 'outlines & library', stewardship: 'AO2019 Talk Outlines & Archives' };
  }
  if (pathname.startsWith('/zet-approvals')) {
    return { title: 'zet approvals', stewardship: 'Zone Ecclesial Team Discernment' };
  }
  if (pathname.startsWith('/zet')) {
    return { title: "shepherd's dashboard", stewardship: 'Zone Ecclesial Team' };
  }
  if (pathname.startsWith('/audit-log')) {
    return { title: 'change history', stewardship: 'Stewardship & Transparency Log' };
  }
  if (pathname.startsWith('/team-portal')) {
    return { title: 'presenting team home', stewardship: 'Assigned Weekend Ministry' };
  }
  if (pathname.startsWith('/leadership')) {
    return { title: 'hall of servants', stewardship: 'Diocesan Leadership Heritage' };
  }
  if (pathname.startsWith('/pillar-workspace')) {
    return { title: 'pillar ministry', stewardship: 'Four Pillars Collaboration' };
  }
  return { title: 'community workspace', stewardship: 'WWME Diocese of Parañaque' };
}

/**
 * Lightweight sticky Spoke top bar rendered across every non-Hub workspace page.
 * Features:
 *  1. Mobile hamburger drawer trigger + Clear "← Back to Hub" button returning to /member-portal
 *  2. Current Spoke title (Montserrat Medium, lowercase) + subtle role/stewardship context
 *  3. Quick-access icons for 10/10 Dialogue (/dialogue), Notifications (/notifications), and My Profile (/my-profile)
 */
export function SpokeHeader({
  title: titleOverride,
  stewardshipLabel,
  textScale,
  onCycleTextScale,
  onOpenMobileMenu,
  viewPreference = 'auto',
  viewMode = 'desktop',
  onChangeViewMode,
}: SpokeHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();

  const authenticatedRole = useCommunioStore((s) => s.authenticatedRole);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const setActiveRole = useCommunioStore((s) => s.setActiveRole);
  const resetActiveRoleToAuthenticated = useCommunioStore((s) => s.resetActiveRoleToAuthenticated);
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);

  const currentProfile = communityProfiles.find((p) => p.id === claimedProfileId);
  const isClergyOrReligious =
    activeRole === 'zet_priest' || currentProfile?.entityType === 'clergy_religious';

  const resolved = resolveSpokeMeta(pathname, isClergyOrReligious);
  const spokeTitle = titleOverride ?? resolved.title;
  const roleMeta = ROLE_METADATA[activeRole];
  const stewardshipText = stewardshipLabel ?? resolved.stewardship;

  const unreadCount = portalNotifications.filter(
    (n) =>
      n.recipientRoles.includes(activeRole as BoardNotificationRoleKey) &&
      !n.readByRoles.includes(activeRole)
  ).length;

  const switchableRoles = getSwitchableRolesForAuthenticatedRole(authenticatedRole);
  const canSwitchViews = switchableRoles.length > 1;
  const isPreviewingOtherView = activeRole !== authenticatedRole;
  const authenticatedTier = getAccessTier(authenticatedRole);

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl 2xl:max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
        {/* Zone 1: Fixed 3-Line Menu Trigger + Auto/Desktop/Tablet/Phone Selector + Back to Hub + Spoke Title */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              title="Toggle navigation menu"
              aria-label="Open or toggle navigation menu"
              className="app-mobile-menu-btn inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B]"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          {onChangeViewMode && (
            <ViewModeSelector
              preference={viewPreference}
              value={viewMode}
              onChange={onChangeViewMode}
            />
          )}

          <Link
            href="/member-portal"
            aria-label="Back to Hub"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-gray-200/90 bg-[#FAF9F6] px-2.5 sm:px-3 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-white hover:text-[#CB333B] whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4 shrink-0 text-[#CB333B]" />
            <span className="hidden md:inline">Back to Hub</span>
            <span className="hidden min-[440px]:inline md:hidden">Hub</span>
          </Link>

          <span aria-hidden="true" className="hidden h-5 w-px bg-gray-200 lg:block shrink-0" />

          <div className="hidden min-w-0 flex-col justify-center sm:flex">
            <span className="truncate font-heading text-sm font-medium lowercase text-[#53565A] sm:text-base">
              {spokeTitle}
            </span>
            <span className="hidden truncate text-[11px] font-montserrat-light text-[#53565A]/70 lg:block">
              {stewardshipText}
              <span aria-hidden="true"> · </span>
              <span className="font-medium text-[#CB333B]/90">{roleMeta.shortLabel}</span>
            </span>
          </div>
        </div>

        {/* Zone 2: Quick-Access Spoke Icons (10/10 Dialogue, Notifications, Profile) + Optional View Switcher */}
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
                'hidden xl:block h-9 max-w-[175px] truncate cursor-pointer rounded-xl border px-2.5 text-xs font-medium text-[#53565A] transition-colors focus:border-[#CB333B] focus:outline-none',
                isPreviewingOtherView
                  ? 'border-[#F0B323] bg-[#FFFDF4] font-semibold text-[#7A5800]'
                  : 'border-gray-200 bg-[#FAF9F6] hover:border-[#CB333B]/40 hover:bg-white'
              )}
            >
              {authenticatedTier === 'zet' && (
                <optgroup label="Zone Ecclesial Team">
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

          {onCycleTextScale && textScale && (
            <button
              type="button"
              onClick={onCycleTextScale}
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
          )}

          <Link
            href="/dialogue"
            title="Tonight's 10/10 Dialogue"
            aria-label="Open 10/10 Dialogue Sacred Space"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
          >
            <MessageCircleHeart className="h-[18px] w-[18px]" />
          </Link>

          <Link
            href="/notifications"
            title="Notifications & Gentle Reminders"
            aria-label={
              unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
            }
            className={cn(
              'relative inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors',
              pathname.startsWith('/notifications')
                ? 'border-[#CB333B]/50 bg-[#FFF7F7] text-[#CB333B]'
                : 'border-gray-200/90 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]'
            )}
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
            title={isClergyOrReligious ? 'My Profile' : 'Our Profile'}
            aria-label={isClergyOrReligious ? 'My Profile' : 'Our Profile'}
            className={cn(
              'inline-flex h-10 w-10 items-center justify-center rounded-xl border transition-colors',
              pathname.startsWith('/my-profile')
                ? 'border-[#CB333B]/50 bg-[#FFF7F7] text-[#CB333B]'
                : 'border-gray-200/90 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]'
            )}
          >
            <UserCog className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>

      {/* Gentle Preview Strip when ZET/Pillar is viewing another role */}
      {isPreviewingOtherView && (
        <div className="border-t border-[#F0B323]/45 bg-[#FFFDF4]">
          <div className="mx-auto flex max-w-7xl 2xl:max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs text-[#7A5800] sm:px-5 lg:px-6">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
              <Eye className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
              <span className="truncate">
                Viewing as <strong>{roleMeta.label}</strong>
              </span>
            </span>
            <button
              type="button"
              onClick={() => {
                resetActiveRoleToAuthenticated();
                router.push('/member-portal');
              }}
              className="shrink-0 cursor-pointer rounded-lg bg-[#CB333B] px-3 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-[#B02A31]"
            >
              Return to {ROLE_METADATA[authenticatedRole].shortLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
