'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Bell,
  Menu,
  MessageCircleHeart,
  UserCog,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { ROLE_METADATA } from '@/lib/rbac';
import { resolveActiveVocation } from '@/lib/testing-roles';
import { cn } from '@/lib/utils';
import { TextSizeHeaderPopover } from '@/components/layout/TextSizeControl';
import type { BoardNotificationRoleKey } from '@/types/communio';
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
  onSelectTextScale?: (scale: TextScalePreference) => void;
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
    return { title: 'hearts burning', stewardship: 'Pillar 3 · Daily 10/10, Love Circles & Renewal' };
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
    return { title: 'weekend admin reports', stewardship: 'Pillar 1 · The Encounter — Reporting' };
  }
  if (pathname.startsWith('/weekend-scheduler')) {
    return { title: 'weekend scheduler', stewardship: 'Pillar 1 · The Encounter — Batches' };
  }
  if (pathname.startsWith('/weekend') || pathname.startsWith('/weekends')) {
    return { title: 'the encounter', stewardship: 'Pillar 1 · Weekend Experience & Registration' };
  }
  if (pathname.startsWith('/teams/deeper')) {
    return { title: 'deeper weekend', stewardship: 'Pillar 2 · Commissioning — Formation' };
  }
  if (pathname.startsWith('/teams/pre-teams')) {
    return { title: 'discerning the call', stewardship: 'Pillar 2 · Commissioning — Pre-Teams' };
  }
  if (pathname.startsWith('/teams')) {
    return { title: 'commissioning', stewardship: 'Pillar 2 · Presenting Teams & Formation' };
  }
  if (pathname.startsWith('/structure/finance')) {
    return { title: 'entrusted resources', stewardship: 'Pillar 4 · Faithful Stewardship' };
  }
  if (pathname.startsWith('/structure')) {
    return { title: 'faithful stewardship', stewardship: 'Pillar 4 · Governance, Finance, Safety & Archives' };
  }
  if (pathname.startsWith('/library')) {
    return { title: 'outlines & library', stewardship: 'Pillar 2 · AO2019 Talk Outlines & Archives' };
  }
  if (pathname.startsWith('/zet-approvals')) {
    return { title: 'zet approvals', stewardship: 'Zone Ecclesial Team · 2026–2028 Term' };
  }
  if (pathname.startsWith('/zet')) {
    return { title: 'zet governance', stewardship: 'Diocese of Parañaque • 2026–2028 Term' };
  }
  if (pathname.startsWith('/audit-log')) {
    return { title: 'cross-pillar audit trail', stewardship: 'Pillar 4 · Faithful Stewardship' };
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
  onSelectTextScale,
  onOpenMobileMenu,
}: SpokeHeaderProps) {
  const pathname = usePathname();

  const activeRole = useCommunioStore((s) => s.activeRole);
  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const portalNotifications = useCommunioStore((s) => s.portalNotifications);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);

  const currentProfile = communityProfiles.find((p) => p.id === claimedProfileId);
  const isClergyOrReligious =
    resolveActiveVocation({ testRolePresetId, activeRole, profile: currentProfile }) ===
    'religious';

  const resolved = resolveSpokeMeta(pathname, isClergyOrReligious);
  const spokeTitle = titleOverride ?? resolved.title;
  const roleMeta = ROLE_METADATA[activeRole];
  const stewardshipText = stewardshipLabel ?? resolved.stewardship;

  const unreadCount = portalNotifications.filter(
    (n) =>
      n.recipientRoles.includes(activeRole as BoardNotificationRoleKey) &&
      !n.readByRoles.includes(activeRole)
  ).length;

  return (
    <header className="sticky top-0 z-40 border-b border-gray-200/80 bg-white/95 backdrop-blur-md safe-pt">
      <div className="mx-auto flex h-13 sm:h-[60px] max-w-7xl 2xl:max-w-[1440px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5 lg:px-6">
        {/* Zone 1: Fixed 3-Line Menu Trigger + Back to Hub + Spoke Title */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              title="Toggle navigation menu"
              aria-label="Open or toggle navigation menu"
              className="app-mobile-menu-btn inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:text-[#CB333B]"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          <Link
            href="/member-portal"
            aria-label="Back to Hub"
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-gray-200/90 bg-[#FAF9F6] px-2.5 sm:px-3 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-white hover:text-[#CB333B] whitespace-nowrap"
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
            <span className="hidden truncate text-xs font-montserrat-light text-[#53565A]/70 lg:block">
              {stewardshipText}
              <span aria-hidden="true"> · </span>
              <span className="font-medium text-[#CB333B]/90">{roleMeta.shortLabel}</span>
            </span>
          </div>
        </div>

        {/* Zone 2: Quick-Access Spoke Icons (Text Size, 10/10 Dialogue, Notifications, Profile) */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {textScale && onSelectTextScale ? (
            <TextSizeHeaderPopover
              textScale={textScale}
              onSelectTextScale={onSelectTextScale}
            />
          ) : onCycleTextScale && textScale ? (
            <button
              type="button"
              onClick={onCycleTextScale}
              title="Adjust text size"
              aria-label={`Text size: ${textScale}. Tap to change.`}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border px-2 text-sm font-semibold transition-colors',
                textScale === 'normal'
                  ? 'border-gray-200 bg-[#FAF9F6] text-[#53565A] hover:border-[#CB333B]/45 hover:bg-white'
                  : 'border-[#CB333B]/40 bg-[#FFF5F5] text-[#CB333B]'
              )}
            >
              {textScale === 'normal' ? 'A' : textScale === 'lg' ? 'A+' : 'A++'}
            </button>
          ) : null}

          <Link
            href="/dialogue"
            title="Tonight's 10/10 Dialogue"
            aria-label="Open 10/10 Dialogue Sacred Space"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-gray-200/90 bg-white text-[#53565A] transition-colors hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]"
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
              'relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors',
              pathname.startsWith('/notifications')
                ? 'border-[#CB333B]/50 bg-[#FFF7F7] text-[#CB333B]'
                : 'border-gray-200/90 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]'
            )}
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#CB333B] px-1 text-xs font-bold text-white tabular-nums">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>

          <Link
            href="/my-profile"
            title={isClergyOrReligious ? 'My Profile' : 'Our Profile'}
            aria-label={isClergyOrReligious ? 'My Profile' : 'Our Profile'}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors',
              pathname.startsWith('/my-profile')
                ? 'border-[#CB333B]/50 bg-[#FFF7F7] text-[#CB333B]'
                : 'border-gray-200/90 bg-white text-[#53565A] hover:border-[#CB333B]/50 hover:bg-[#FFF7F7] hover:text-[#CB333B]'
            )}
          >
            <UserCog className="h-[18px] w-[18px]" />
          </Link>
        </div>
      </div>
    </header>
  );
}
