'use client';

import Link from 'next/link';
import { ChevronRight, Heart, Pencil } from 'lucide-react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  cn,
  formatProfileDirectoryName,
  formatWeekendTitleName,
} from '@/lib/utils';
import { formatCoupleName } from '@/lib/formatters';
import type { CommunityProfile, WeekendBatch } from '@/types/communio';

export interface OriginalWeekendBannerProps {
  originalWeekend: WeekendBatch;
  profile?: CommunityProfile | null;
  onOpenWeekendDetail?: (weekendId: string) => void;
  /** Shows the "Edit My Profile" action button (defaults to true; hide on /my-profile). */
  showEditProfileButton?: boolean;
  className?: string;
}

/**
 * Unified, responsive "Our Original Weekend" banner shared across
 * BentoHubDashboard (/, /member-portal), RoleDashboardHero (all Pillars & ZET),
 * and /my-profile.
 *
 * - Phone mode (`data-view-mode="phone"` or `< md`): ultra-compact single-row strip
 *   (~68px tall) with class photo thumbnail, concise Weekend title, and compact Edit
 *   Profile icon button so the rest of the phone screen stays open and uncluttered.
 * - Tablet & Desktop mode (`>= md`): full-bleed scenic class photo banner with
 *   structured Flexbox and high-contrast scrim.
 */
export function OriginalWeekendBanner({
  originalWeekend,
  profile,
  onOpenWeekendDetail,
  showEditProfileButton = true,
  className,
}: OriginalWeekendBannerProps) {
  const isSoloOrClergy =
    profile?.entityType === 'clergy_religious' ||
    profile?.maritalStatus === 'widowed';
  const dateRangeLabel =
    originalWeekend.endDate && originalWeekend.endDate !== originalWeekend.startDate
      ? `${originalWeekend.startDate} – ${originalWeekend.endDate}`
      : originalWeekend.startDate;
  const venueLabel = originalWeekend.venueName?.trim() || '';
  const memberName = profile ? formatCoupleName(formatProfileDirectoryName(profile)) : '';
  const weekendTitle = formatWeekendTitleName(originalWeekend.startDate);
  const classPhotoSrc =
    originalWeekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg';

  const detailSegments = [dateRangeLabel, venueLabel].filter(Boolean);

  return (
    <>
      {/* ================================================================= */}
      {/* PHONE MODE: Minimalist Scenic Strip (~1/6 screen height / svh)    */}
      {/* ================================================================= */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenWeekendDetail?.(originalWeekend.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenWeekendDetail?.(originalWeekend.id);
          }
        }}
        aria-label={`${isSoloOrClergy ? 'My' : 'Our'} Original Weekend: ${weekendTitle} Weekend`}
        className={cn(
          'app-mobile-only-card group relative flex md:hidden min-h-[68px] w-full min-w-0 cursor-pointer items-center justify-between gap-2.5 overflow-hidden rounded-2xl border border-gray-200/80 bg-slate-900 px-3 py-2 text-left text-white shadow-sm transition-all duration-150 hover:border-[#CB333B]/50 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
          className
        )}
      >
        <img
          src={classPhotoSrc}
          alt={`${weekendTitle} Weekend`}
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/35"
        />

        {/* Minimalist Title & Key Metadata */}
        <div className="relative z-10 min-w-0 flex-1 space-y-0.5">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider leading-tight text-[#F0B323]">
            {isSoloOrClergy ? 'My Original Weekend' : 'Our Original Weekend'}
          </p>
          <p className="truncate font-heading text-sm font-medium leading-tight text-white">
            {weekendTitle} Weekend
          </p>
          {detailSegments.length > 0 && (
            <p className="truncate text-[11px] font-montserrat-light leading-tight text-white/85 tabular-nums">
              {detailSegments.join(' · ')}
            </p>
          )}
        </div>

        {/* Minimalist Action Controls */}
        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          {showEditProfileButton && (
            <Link
              href="/my-profile"
              onClick={(e) => e.stopPropagation()}
              title="Edit My Profile"
              aria-label="Edit My Profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/30 bg-white/95 text-[#53565A] shadow-xs transition-colors hover:bg-white hover:text-[#CB333B]"
            >
              <Pencil className="h-4 w-4 text-[#CB333B]" />
            </Link>
          )}
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 text-white/75 transition-transform group-hover:translate-x-0.5 group-hover:text-[#F0B323]"
          />
        </div>
      </div>

      {/* ================================================================= */}
      {/* TABLET & DESKTOP MODE: Full-Width Panoramic Banner (~100-110px)   */}
      {/* ================================================================= */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpenWeekendDetail?.(originalWeekend.id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenWeekendDetail?.(originalWeekend.id);
          }
        }}
        className={cn(
          'app-desktop-only-flex hidden md:flex group relative min-h-[100px] lg:min-h-[110px] w-full min-w-0 cursor-pointer flex-col justify-between gap-2 overflow-hidden rounded-2xl border border-gray-200/80 bg-slate-900 px-4 py-3 text-left text-white shadow-sm transition-all hover:border-[#CB333B]/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B] sm:px-6 sm:py-3.5',
          className
        )}
      >
        {/* Full-bleed Background Class Photo */}
        <img
          src={classPhotoSrc}
          alt={`${weekendTitle} Weekend Class Photo`}
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.02]"
        />

        {/* Consistent High-Contrast Scrim for WCAG AA White Text Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/35"
        />

        {/* Row 1: Badge + Member Name on left, Edit Profile on right */}
        <div className="relative z-10 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2.5">
            <EntityTagButton
              variant="gold"
              icon={<Heart className="h-3 w-3 shrink-0 text-[#CB333B]" />}
              showChevron
              className="border-[#F0B323] bg-[#F0B323] text-slate-900 hover:bg-[#D89E1A] hover:text-slate-950"
              target={{ kind: 'weekend', weekendId: originalWeekend.id }}
            >
              {isSoloOrClergy ? 'My Original Weekend' : 'Our Original Weekend'}
            </EntityTagButton>
            {memberName && (
              <span className="text-xs font-medium text-white/90 break-words">
                {memberName}
              </span>
            )}
          </div>

          {showEditProfileButton && (
            <div
              className="shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <Link
                href="/my-profile"
                className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full border border-white/30 bg-white/95 px-3.5 py-2 text-xs font-semibold text-[#53565A] shadow-xs transition-colors hover:bg-white hover:text-[#CB333B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0B323]"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0 text-[#CB333B]" />
                <span>Edit My Profile</span>
              </Link>
            </div>
          )}
        </div>

        {/* Row 2: Weekend Title & Metadata Details */}
        <div className="relative z-10 flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 className="font-heading text-base font-medium leading-snug tracking-tight text-white break-words sm:text-lg lg:text-xl">
            {weekendTitle} Weekend — Live Your Best Life in Love
          </h2>

          {detailSegments.length > 0 && (
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-montserrat-light text-white/90 tabular-nums sm:text-sm">
              {detailSegments.map((segment, index) => (
                <span
                  key={`${segment}-${index}`}
                  className="inline-flex min-w-0 items-center gap-2 break-words"
                >
                  {index > 0 && (
                    <span aria-hidden="true" className="text-white/55">
                      ·
                    </span>
                  )}
                  <span className="break-words">{segment}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
