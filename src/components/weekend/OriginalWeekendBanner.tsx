'use client';

import Link from 'next/link';
import { ChevronRight, Heart, Pencil } from 'lucide-react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  cn,
  formatProfileDirectoryName,
  formatWeekendTitleName,
} from '@/lib/utils';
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
  const memberName = profile ? formatProfileDirectoryName(profile) : '';
  const weekendTitle = formatWeekendTitleName(originalWeekend.startDate);
  const classPhotoSrc =
    originalWeekend.classPhotoUrl || '/images/wwme-aug26-class-photo.jpg';

  const detailSegments = [dateRangeLabel, venueLabel].filter(Boolean);

  return (
    <>
      {/* ================================================================= */}
      {/* PHONE MODE: Ultra-Compact Single-Row Weekend Strip (~68px tall)   */}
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
          'app-mobile-only-card group flex md:hidden w-full min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-2xl border border-gray-200/90 bg-white px-3 py-2.5 text-left shadow-xs transition-all duration-150 hover:border-[#CB333B]/45 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
          className
        )}
      >
        {/* Compact Class Photo Thumbnail */}
        <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-xl border border-[#F0B323]/60 bg-slate-900">
          <img
            src={classPhotoSrc}
            alt={`${weekendTitle} Weekend`}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#F0B323] shadow-xs"
          >
            <Heart className="h-2.5 w-2.5 text-[#CB333B]" />
          </span>
        </div>

        {/* Concise Identity & Weekend Title */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-[#CB333B]">
            {isSoloOrClergy ? 'My Original Weekend' : 'Our Original Weekend'}
            {memberName ? ` · ${memberName}` : ''}
          </p>
          <p className="truncate font-heading text-sm font-semibold leading-tight text-[#53565A] group-hover:text-[#CB333B] transition-colors">
            {weekendTitle} Weekend
          </p>
        </div>

        {/* Compact Action Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          {showEditProfileButton && (
            <Link
              href="/my-profile"
              onClick={(e) => e.stopPropagation()}
              title="Edit My Profile"
              aria-label="Edit My Profile"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-gray-200 bg-[#FAF9F6] text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-white hover:text-[#CB333B]"
            >
              <Pencil className="h-4 w-4 text-[#CB333B]" />
            </Link>
          )}
          <ChevronRight
            aria-hidden="true"
            className="h-4 w-4 text-[#53565A]/45 transition-transform group-hover:translate-x-0.5 group-hover:text-[#CB333B]"
          />
        </div>
      </div>

      {/* ================================================================= */}
      {/* TABLET & DESKTOP MODE: Full Scenic Class Photo Banner             */}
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
          'app-desktop-only-flex hidden md:flex group relative min-h-[160px] w-full min-w-0 cursor-pointer flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-gray-200/80 bg-slate-900 p-4 text-left text-white shadow-sm transition-all hover:border-[#CB333B]/50 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B] sm:p-5',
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/50 to-black/30"
        />

        {/* Row 1: Header Bar (Wraps cleanly on narrow viewports — zero overlap/clipping) */}
        <div className="relative z-10 flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="min-w-0 max-w-full">
            <EntityTagButton
              variant="gold"
              icon={<Heart className="h-3 w-3 shrink-0 text-[#CB333B]" />}
              showChevron
              className="border-[#F0B323] bg-[#F0B323] text-slate-900 hover:bg-[#D89E1A] hover:text-slate-950"
              target={{ kind: 'weekend', weekendId: originalWeekend.id }}
            >
              {isSoloOrClergy ? 'My Original Weekend' : 'Our Original Weekend'}
            </EntityTagButton>
          </div>

          {showEditProfileButton && (
            <div
              className="shrink-0 self-start sm:self-end"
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

        {/* Row 2: Weekend Title, Member Display Name & Metadata Details */}
        <div className="relative z-10 min-w-0 space-y-1.5">
          {memberName && (
            <p className="text-xs font-medium text-white/90 break-words">
              {memberName}
            </p>
          )}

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
