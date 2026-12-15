'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowRight, Maximize2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MobileLauncherMetric {
  label: string;
  value: string | number;
  tone?: 'default' | 'red' | 'gold' | 'teal' | 'emerald';
}

const LAUNCHER_METRIC_TONE: Record<NonNullable<MobileLauncherMetric['tone']>, string> = {
  default: 'bg-[#FAF9F6] text-[#53565A] border-gray-200/80',
  red: 'bg-[#FFF5F5] text-[#CB333B] border-[#CB333B]/25',
  gold: 'bg-[#FFFDF4] text-[#8C6400] border-[#F0B323]/45',
  teal: 'bg-[#F0FAFB] text-[#007a82] border-[#00A3AD]/30',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export interface MobileLauncherCardProps {
  /** Prominent icon rendered inside a styled WWME badge */
  icon: ReactNode;
  /** Exact Spoke or Action title rendered in Montserrat Medium */
  title: string;
  /** Optional 1–2 minimalist glanceable metrics shown below the title */
  metrics?: MobileLauncherMetric[];
  /** Tailwind classes for the icon container background & text color */
  iconContainerClass?: string;
  /** Click handler (typically deploys a MobileQuickGlanceModal) */
  onClick: () => void;
  /** Optional className overrides */
  className?: string;
  /** Optional accessible label */
  ariaLabel?: string;
}

/**
 * Mobile-only (< md) Border-Signaled Pop-Up Widget launcher card.
 * Displays an all-around 2px accent border, prominent styled WWME icon,
 * exact Spoke/Action title in Montserrat Medium, 1–2 concise metrics,
 * and a top-right expand icon (⤢).
 */
export function MobileLauncherCard({
  icon,
  title,
  metrics,
  iconContainerClass = 'bg-[#CB333B]/10 text-[#CB333B]',
  onClick,
  className,
  ariaLabel,
}: MobileLauncherCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel ?? `Open ${title} quick glance`}
      className={cn(
        'app-mobile-only-card group relative flex md:hidden w-full min-h-[68px] min-w-0 cursor-pointer flex-col justify-between gap-2 rounded-2xl border-2 border-[#F0B323]/75 bg-white p-3.5 pr-11 text-left shadow-xs transition-all duration-150 hover:border-[#F0B323] hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
        className
      )}
    >
      <div className="flex w-full min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
            iconContainerClass
          )}
        >
          {icon}
        </span>

        <span className="min-w-0 flex-1 font-heading text-[15px] font-medium leading-snug text-[#53565A] break-words group-hover:text-[#CB333B] transition-colors">
          {title}
        </span>
      </div>

      {metrics && metrics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pl-[52px]">
          {metrics.slice(0, 2).map((m) => (
            <span
              key={m.label}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                LAUNCHER_METRIC_TONE[m.tone ?? 'default']
              )}
            >
              <span>{m.value}</span>
              <span className="font-normal opacity-85">{m.label}</span>
            </span>
          ))}
        </div>
      )}

      <span
        aria-hidden="true"
        className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#F0B323]/20 text-[#8C6400] transition-colors group-hover:bg-[#F0B323] group-hover:text-slate-900"
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </span>
    </button>
  );
}

export interface MobileQuickGlanceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  category?: string;
  subtitle?: string;
  icon?: ReactNode;
  iconContainerClass?: string;
  /** Optional primary navigation button pinned to the bottom of the modal */
  primaryHref?: string;
  primaryCtaLabel?: string;
  /** Optional secondary navigation link rendered above or beside primary CTA */
  secondaryHref?: string;
  secondaryCtaLabel?: string;
  children: ReactNode;
}

/**
 * Mobile "Quick Glance" Pop-Up Modal.
 * - Slides/fades in centrally within max-w-[95vw] max-h-[90vh] overflow-y-auto
 * - Standardized top-right ✕ close button, Esc & backdrop dismissible
 * - Montserrat Medium modal title + Montserrat Light body prose
 * - Optional full-width primary navigation button to enter the full Spoke workspace
 */
export function MobileQuickGlanceModal({
  open,
  onOpenChange,
  title,
  category,
  subtitle,
  icon,
  iconContainerClass = 'bg-[#CB333B]/10 text-[#CB333B]',
  primaryHref,
  primaryCtaLabel,
  secondaryHref,
  secondaryCtaLabel,
  children,
}: MobileQuickGlanceModalProps) {
  return (
    <Dialog.Root modal={false} open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <div
          data-modal-overlay="true"
          aria-hidden="true"
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm transition-opacity"
        />
        <Dialog.Content
          onInteractOutside={(e) => e.preventDefault()}
          data-universal-modal="true"
          className="fixed left-1/2 top-1/2 z-[61] flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl"
        >
          {/* Standardized Sticky Header with Fixed Top-Right ✕ Button */}
          <div className="relative shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white py-2.5 pl-4 pr-14 sm:py-4 sm:pl-6 sm:pr-16">
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close quick glance"
                className="absolute right-2.5 top-2 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B] sm:right-4 sm:top-4"
              >
                <X className="h-5 w-5 sm:h-6 sm:w-6" />
              </button>
            </Dialog.Close>

            <div className="flex min-w-0 items-start gap-2.5 sm:gap-3">
              {icon && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 inline-flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl',
                    iconContainerClass
                  )}
                >
                  {icon}
                </span>
              )}
              <div className="min-w-0 flex-1 space-y-0.5">
                {category && (
                  <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-[#CB333B] leading-tight truncate">
                    {category}
                  </p>
                )}
                <Dialog.Title className="font-heading text-base sm:text-lg font-medium lowercase leading-tight text-[#1A1C1E] break-words">
                  {title}
                </Dialog.Title>
                {subtitle && (
                  <Dialog.Description className="text-xs font-normal leading-snug text-[#53565A] break-words line-clamp-1 sm:line-clamp-none">
                    {subtitle}
                  </Dialog.Description>
                )}
              </div>
            </div>
          </div>

          {/* Scrollable Body (Full Features matching Desktop Card) */}
          <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-4 py-3 font-normal text-[#1A1C1E] sm:px-6 sm:py-5">
            {children}
          </div>

          {/* Optional Sticky Footer with Full-Width Primary Workspace CTA */}
          {(primaryHref || secondaryHref) && (
            <div className="shrink-0 space-y-2 border-t border-gray-100 bg-[#FAF9F6] px-4 py-2.5 sm:px-6 sm:py-3.5 safe-pb">
              {primaryHref && primaryCtaLabel && (
                <Link
                  href={primaryHref}
                  onClick={() => onOpenChange(false)}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#CB333B] px-5 py-2.5 font-heading text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#B02A31] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B] focus-visible:ring-offset-2"
                >
                  <span>{primaryCtaLabel}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              )}
              {secondaryHref && secondaryCtaLabel && (
                <Link
                  href={secondaryHref}
                  onClick={() => onOpenChange(false)}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:text-[#CB333B]"
                >
                  <span>{secondaryCtaLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              )}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
