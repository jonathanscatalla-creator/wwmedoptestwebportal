'use client';

import { useState, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, Maximize2, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AdaptiveWidgetAccent = 'gold' | 'teal' | 'red';

export interface AdaptiveWidgetMetric {
  label: string;
  value: string | number;
  tone?: 'default' | 'red' | 'gold' | 'teal' | 'emerald';
}

export interface AdaptiveWidgetRenderContext {
  /** True when the content is currently rendered inside the pop-up modal (< lg or always-widget). */
  isInModal: boolean;
  /** Closes the widget's pop-up modal. */
  closeModal: () => void;
}

export interface AdaptiveWidgetCardProps {
  /** Card / widget title rendered in Montserrat Medium */
  title: string;
  /** Optional eyebrow category label (e.g. "Pillar 1 · Weekend") */
  category?: string;
  /** Optional short subtitle shown on the compact widget & modal header */
  subtitle?: string;
  /** Prominent icon rendered inside a styled WWME badge */
  icon?: ReactNode;
  /** Tailwind classes for the icon container background & text color */
  iconContainerClass?: string;
  /** 1–2 glanceable metrics displayed on the compact bordered widget */
  metrics?: AdaptiveWidgetMetric[];
  /** All-around 2px border accent color for the Pop-Up Widget visual signal */
  accent?: AdaptiveWidgetAccent;
  /**
   * - 'adaptive' (default): Inline borderless card on Desktop (`lg:` / 1024px+);
   *   compact bordered pop-up widget on Tablet & Phone (`< lg`).
   * - 'always-widget': Compact bordered pop-up widget on all screen sizes.
   * - 'always-inline': Inline borderless card on all screen sizes.
   */
  mode?: 'adaptive' | 'always-widget' | 'always-inline';
  /** Optional controlled open state for the pop-up modal */
  open?: boolean;
  /** Optional controlled open change handler */
  onOpenChange?: (open: boolean) => void;
  /**
   * Single-Modal Drill-Down: when non-null while the modal is open, the same modal
   * transitions cleanly from List View to this Detail/Edit View with a "← Back to List" button.
   */
  detailView?: ReactNode;
  /** Title shown in the modal header when drilled down into `detailView` */
  detailTitle?: string;
  /** Optional subtitle shown in the modal header when drilled down */
  detailSubtitle?: string;
  /** Label for the back button in drill-down mode (defaults to "Back to List") */
  backLabel?: string;
  /** Callback when the user taps "← Back to List" */
  onBackToList?: () => void;
  /** Optional modal width override (defaults to `sm:max-w-2xl`) */
  modalMaxWidthClass?: string;
  /** Optional className applied to the outer container / inline card */
  className?: string;
  /** Optional className applied to the inline desktop wrapper */
  inlineClassName?: string;
  /** Optional id for anchor scrolling */
  id?: string;
  /** Optional aria-label */
  ariaLabel?: string;
  /** Full interactive workspace content (rendered inline on desktop `lg:` and inside modal on `< lg`) */
  children: ReactNode | ((ctx: AdaptiveWidgetRenderContext) => ReactNode);
}

/** Shared visual-signal classes for Bordered Pop-Up Widgets across the portal. */
export const POPUP_WIDGET_ACCENT_BORDERS: Record<AdaptiveWidgetAccent, string> = {
  gold: 'border-2 border-[#F0B323]/75 hover:border-[#F0B323]',
  teal: 'border-2 border-[#00A3AD]/65 hover:border-[#00A3AD]',
  red: 'border-2 border-[#CB333B]/55 hover:border-[#CB333B]',
};

/** Shared visual-signal classes for Borderless Inline Functional Cards. */
export const INLINE_CARD_SURFACE_CLASS =
  'min-w-0 rounded-2xl border border-gray-100/80 bg-white shadow-sm';

const METRIC_TONE_CLASS: Record<NonNullable<AdaptiveWidgetMetric['tone']>, string> = {
  default: 'bg-[#FAF9F6] text-[#53565A] border-gray-200/80',
  red: 'bg-[#FFF5F5] text-[#CB333B] border-[#CB333B]/25',
  gold: 'bg-[#FFFDF4] text-[#8C6400] border-[#F0B323]/45',
  teal: 'bg-[#F0FAFB] text-[#007a82] border-[#00A3AD]/30',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

/**
 * Reusable Border-Signaled Pop-Up Widget & Single-Modal Drill-Down wrapper.
 *
 * Visual Rule across the WWME Philippines Web Portal:
 * - All-around 2px accent border + top-right expand icon (`⤢`) = Pop-Up Widget (tap to open modal).
 * - Clean borderless white card (`border-gray-100/80 shadow-sm`, no expand icon) = Already fully functional inline.
 */
export function AdaptiveWidgetCard({
  title,
  category,
  subtitle,
  icon,
  iconContainerClass = 'bg-[#CB333B]/10 text-[#CB333B]',
  metrics,
  accent = 'gold',
  mode = 'adaptive',
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  detailView,
  detailTitle,
  detailSubtitle,
  backLabel = 'Back to List',
  onBackToList,
  modalMaxWidthClass = 'sm:max-w-2xl',
  className,
  inlineClassName,
  id,
  ariaLabel,
  children,
}: AdaptiveWidgetCardProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const setOpen = (next: boolean) => {
    if (!next && onBackToList && detailView) {
      onBackToList();
    }
    if (!isControlled) setInternalOpen(next);
    controlledOnOpenChange?.(next);
  };

  const renderContent = (isInModal: boolean) =>
    typeof children === 'function'
      ? children({ isInModal, closeModal: () => setOpen(false) })
      : children;

  const isDrilledDown = Boolean(detailView);

  const widgetTrigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label={ariaLabel ?? `Open ${title}`}
      className={cn(
        'group relative flex min-h-[64px] w-full min-w-0 cursor-pointer flex-col justify-between gap-1.5 sm:gap-2.5 rounded-2xl bg-white p-3 sm:p-4 text-left shadow-xs transition-all duration-150 hover:shadow-md active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
        POPUP_WIDGET_ACCENT_BORDERS[accent],
        mode === 'adaptive' ? 'app-adaptive-widget-trigger lg:hidden' : '',
        className
      )}
    >
      {/* Top-right expand cue icon (⤢) */}
      <span
        aria-hidden="true"
        className={cn(
          'absolute right-2.5 top-2.5 sm:right-3 sm:top-3 inline-flex h-7 w-7 items-center justify-center rounded-lg transition-colors',
          accent === 'teal'
            ? 'bg-[#00A3AD]/10 text-[#007a82] group-hover:bg-[#00A3AD] group-hover:text-white'
            : accent === 'red'
              ? 'bg-[#CB333B]/10 text-[#CB333B] group-hover:bg-[#CB333B] group-hover:text-white'
              : 'bg-[#F0B323]/20 text-[#8C6400] group-hover:bg-[#F0B323] group-hover:text-slate-900'
        )}
      >
        <Maximize2 className="h-3.5 w-3.5" />
      </span>

      <div className="flex min-w-0 items-start gap-2.5 sm:gap-3 pr-9">
        {icon && (
          <span
            aria-hidden="true"
            className={cn(
              'mt-0.5 inline-flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl',
              iconContainerClass
            )}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1 space-y-0.5">
          {category && (
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65 truncate">
              {category}
            </p>
          )}
          <h3 className="font-heading text-sm sm:text-[15px] font-medium leading-snug text-[#53565A] break-words group-hover:text-[#CB333B] transition-colors">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs font-montserrat-light leading-snug text-[#53565A]/75 break-words line-clamp-2">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {metrics && metrics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {metrics.slice(0, 3).map((m) => (
            <span
              key={m.label}
              className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums',
                METRIC_TONE_CLASS[m.tone ?? 'default']
              )}
            >
              <span>{m.value}</span>
              <span className="font-normal opacity-85">{m.label}</span>
            </span>
          ))}
        </div>
      )}
    </button>
  );

  return (
    <div id={id} className="min-w-0">
      {/* Compact Border-Signaled Pop-Up Widget (< lg in adaptive mode, or always in always-widget mode) */}
      {mode !== 'always-inline' && widgetTrigger}

      {/* Inline Fully Functional Card (lg+ in adaptive mode, or always in always-inline mode) */}
      {mode !== 'always-widget' && (
        <section
          aria-label={ariaLabel ?? title}
          className={cn(
            INLINE_CARD_SURFACE_CLASS,
            mode === 'adaptive' ? 'app-adaptive-inline-card hidden lg:block' : 'block',
            inlineClassName
          )}
        >
          {renderContent(false)}
        </section>
      )}

      {/* Single Spacious Pop-Up Modal (supports Single-Modal Drill-Down with ← Back to List) */}
      {mode !== 'always-inline' && isOpen && (
        <Dialog.Root modal={false} open={isOpen} onOpenChange={setOpen}>
          <Dialog.Portal>
            <div
              data-modal-overlay="true"
              aria-hidden="true"
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm transition-opacity"
            />
            <Dialog.Content
              onInteractOutside={(e) => e.preventDefault()}
              data-universal-modal="true"
              className={cn(
                'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2',
                'flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl',
                modalMaxWidthClass
              )}
            >
              {/* Sticky Modal Header: Optional "← Back to List" on left + Standardized Top-Right ✕ */}
              <div className="relative shrink-0 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white py-2.5 pl-4 pr-14 sm:py-4 sm:pl-6 sm:pr-16">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close modal"
                    className="absolute right-2.5 top-2 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B] sm:right-4 sm:top-3.5"
                  >
                    <X className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                </Dialog.Close>

                {isDrilledDown && onBackToList ? (
                  <div className="space-y-1 min-w-0">
                    <button
                      type="button"
                      onClick={onBackToList}
                      className="inline-flex min-h-[40px] -ml-2 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-semibold text-[#CB333B] transition-colors hover:bg-[#FFF5F5]"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" />
                      <span>{backLabel}</span>
                    </button>
                    <Dialog.Title className="font-heading text-base font-medium leading-tight text-[#1A1C1E] break-words sm:text-lg">
                      {detailTitle ?? title}
                    </Dialog.Title>
                    {detailSubtitle && (
                      <Dialog.Description className="text-xs font-normal text-[#53565A] break-words line-clamp-1 sm:line-clamp-none">
                        {detailSubtitle}
                      </Dialog.Description>
                    )}
                  </div>
                ) : (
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
                      <Dialog.Title className="font-heading text-base font-medium lowercase leading-tight text-[#1A1C1E] break-words sm:text-lg">
                        {title}
                      </Dialog.Title>
                      {subtitle && (
                        <Dialog.Description className="text-xs font-normal text-[#53565A] break-words line-clamp-1 sm:line-clamp-none">
                          {subtitle}
                        </Dialog.Description>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Scrollable Modal Body (Swaps cleanly between List View and Drill-Down Detail View) */}
              <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain safe-pb">
                {isDrilledDown ? detailView : renderContent(true)}
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </div>
  );
}
