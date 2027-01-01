'use client';

import * as React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type AccentStrip = 'none' | 'red' | 'yellow' | 'teal' | 'orange';

const STRIP_COLORS: Record<AccentStrip, string> = {
  none: '',
  red: 'border-t-[3px] border-t-[#CB333B]',
  yellow: 'border-t-[3px] border-t-[#F0B323]',
  teal: 'border-t-[3px] border-t-[#00A3AD]',
  orange: 'border-t-[3px] border-t-[#F68D2E]',
};

const InsideCardModalContext = React.createContext(false);

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="checkbox"], [role="switch"], [contenteditable="true"]';

export function Card({
  className,
  accentStrip = 'none',
  disablePopup = false,
  popupTitle,
  onClick,
  onKeyDown,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  accentStrip?: AccentStrip;
  disablePopup?: boolean;
  popupTitle?: string;
}) {
  const [autoPopupOpen, setAutoPopupOpen] = React.useState(false);

  // Nested/child cards (including cards inside another pop-up) may open their own
  // pop-up, which stacks on top of the previous one.
  const enableAutoPopup = !disablePopup && !onClick;

  const handleCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // Ignore clicks bubbling (through the React tree) from a portalled child pop-up.
    if (!e.currentTarget.contains(e.target as Node)) return;
    if (onClick) {
      onClick(e);
      return;
    }
    if (!enableAutoPopup) return;
    const target = e.target as HTMLElement | null;
    if (target) {
      const interactive = target.closest(INTERACTIVE_SELECTOR);
      if (interactive && interactive !== e.currentTarget) return;
    }
    if (e.currentTarget.closest('form')) {
      return;
    }
    e.stopPropagation();
    setAutoPopupOpen(true);
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (onKeyDown) {
      onKeyDown(e);
      return;
    }
    if (!enableAutoPopup) return;
    if (e.key === 'Enter' || e.key === ' ') {
      const target = e.target as HTMLElement | null;
      if (target && target !== e.currentTarget && target.closest(INTERACTIVE_SELECTOR)) return;
      if (e.currentTarget.closest('form')) return;
      e.preventDefault();
      e.stopPropagation();
      setAutoPopupOpen(true);
    }
  };

  return (
    <>
      <div
        role={enableAutoPopup ? 'button' : props.role}
        tabIndex={enableAutoPopup ? 0 : props.tabIndex}
        onClick={handleCardClick}
        onKeyDown={handleCardKeyDown}
        className={cn(
          'rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-200 hover:shadow-md',
          enableAutoPopup && 'cursor-pointer hover:-translate-y-0.5 hover:border-gray-200',
          STRIP_COLORS[accentStrip],
          className
        )}
        {...props}
      >
        {children}
      </div>

      {enableAutoPopup && autoPopupOpen && (
        <Dialog.Root modal={false} open={autoPopupOpen} onOpenChange={setAutoPopupOpen}>
          <Dialog.Portal>
            <div data-modal-overlay="true" aria-hidden="true" onClick={() => setAutoPopupOpen(false)} className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm transition-opacity" />
            <Dialog.Content
              onInteractOutside={(e) => e.preventDefault()}
              data-universal-modal="true"
              className={cn(
                'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2',
                'flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl',
                STRIP_COLORS[accentStrip]
              )}
            >
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-gray-100 bg-white px-4 py-2.5 sm:px-5">
                <Dialog.Title className="min-w-0 truncate font-heading text-sm font-medium lowercase text-[#1A1C1E]">
                  {popupTitle || 'details'}
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close modal"
                    className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-100 hover:text-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </Dialog.Close>
              </div>

              <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain pt-2 safe-pb">
                <InsideCardModalContext.Provider value={true}>
                  {children}
                </InsideCardModalContext.Provider>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </>
  );
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 border-b border-gray-100 px-4 py-3.5 sm:px-5 sm:py-4', className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('font-heading text-base font-semibold text-[#53565A] sm:text-lg', className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-xs font-light text-[#53565A]/80 sm:font-normal', className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-4 sm:p-5', className)} {...props} />;
}

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'red' | 'yellow' | 'teal' | 'orange' | 'emerald' | 'amber' | 'crimson' | 'slate' | 'royal' | 'gold';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps['variant']>, string> = {
    default: 'bg-[#F5F5F3] text-[#53565A] border-gray-200',
    red: 'bg-[#CB333B]/10 text-[#CB333B] border-[#CB333B]/25',
    royal: 'bg-[#CB333B] text-white border-[#CB333B]',
    yellow: 'bg-[#F0B323]/20 text-[#7A5800] border-[#F0B323]/50',
    gold: 'bg-[#F0B323]/20 text-[#7A5800] border-[#F0B323]/50',
    teal: 'bg-[#00A3AD]/10 text-[#00777F] border-[#00A3AD]/30',
    orange: 'bg-[#F68D2E]/15 text-[#A85307] border-[#F68D2E]/35',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200',
    crimson: 'bg-red-50 text-[#CB333B] border-red-200',
    slate: 'bg-[#F5F5F3] text-[#53565A] border-gray-200',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        styles[variant],
        className
      )}
      {...props}
    />
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' | 'emerald' | 'teal';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}: ButtonProps) {
  const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary: 'bg-[#CB333B] text-white hover:bg-[#B02A31] shadow-sm hover:shadow',
    gold: 'bg-[#F0B323] text-slate-900 hover:bg-[#D89E1A] font-medium shadow-sm',
    outline: 'border-2 border-[#CB333B] bg-white text-[#CB333B] hover:bg-red-50',
    ghost: 'text-[#53565A] hover:bg-[#F5F5F3] hover:text-[#CB333B]',
    danger: 'bg-[#CB333B] text-white hover:bg-[#9E242B]',
    emerald: 'bg-[#00A3AD] text-white hover:bg-[#00868F]',
    teal: 'bg-[#00A3AD] text-white hover:bg-[#00868F]',
  };
  const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'min-h-[44px] sm:min-h-[38px] px-3.5 text-xs rounded-full',
    md: 'min-h-[44px] px-5 py-2 text-sm rounded-full',
    lg: 'min-h-[48px] px-6 py-2.5 text-sm rounded-full',
  };
  return (
    <button
      type={type}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/15',
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        'min-h-[44px] w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/15',
        className
      )}
      {...props}
    />
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]/15',
        className
      )}
      {...props}
    />
  );
}

export function WwmeWatermark({ className }: { className?: string }) {
  return (
    <img
      src="/assets/aistudio/WWME_Vertical_Logo_RGB_English_c6b0dfc2.png"
      alt=""
      aria-hidden="true"
      className={cn('pointer-events-none select-none object-contain opacity-[0.07]', className)}
    />
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = 'red',
  onClick,
  popupContent,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: 'red' | 'yellow' | 'teal' | 'orange' | 'royal' | 'gold' | 'emerald' | 'amber' | 'crimson';
  onClick?: () => void;
  popupContent?: React.ReactNode;
}) {
  // StatCards may open their pop-up from anywhere, including inside another pop-up.
  const isInsideModal: boolean = false;
  const [open, setOpen] = React.useState(false);

  const iconBg: Record<string, string> = {
    red: 'bg-[#CB333B]/10 text-[#CB333B]',
    royal: 'bg-[#CB333B]/10 text-[#CB333B]',
    crimson: 'bg-[#CB333B]/10 text-[#CB333B]',
    yellow: 'bg-[#F0B323]/20 text-[#9A7000]',
    gold: 'bg-[#F0B323]/20 text-[#9A7000]',
    teal: 'bg-[#00A3AD]/12 text-[#00A3AD]',
    emerald: 'bg-[#00A3AD]/12 text-[#00A3AD]',
    orange: 'bg-[#F68D2E]/15 text-[#D0690D]',
    amber: 'bg-[#F68D2E]/15 text-[#D0690D]',
  };
  const stripMap: Record<string, AccentStrip> = {
    red: 'red',
    royal: 'red',
    crimson: 'red',
    yellow: 'yellow',
    gold: 'yellow',
    teal: 'teal',
    emerald: 'teal',
    orange: 'orange',
    amber: 'orange',
  };

  const handleOpen = () => {
    if (onClick) {
      onClick();
      return;
    }
    if (!isInsideModal) {
      setOpen(true);
    }
  };

  return (
    <>
      <Card
        disablePopup
        accentStrip={stripMap[accent]}
        role={isInsideModal ? undefined : 'button'}
        tabIndex={isInsideModal ? undefined : 0}
        onClick={isInsideModal ? undefined : handleOpen}
        onKeyDown={
          isInsideModal
            ? undefined
            : (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleOpen();
                }
              }
        }
        className={cn(
          'h-full p-4 sm:p-5',
          !isInsideModal && 'cursor-pointer hover:-translate-y-0.5 hover:border-gray-200 hover:shadow-md'
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wider text-[#53565A]/75 truncate">{label}</p>
            <p className="mt-1.5 font-heading text-2xl font-semibold text-slate-800 tabular-nums">{value}</p>
            {subtext && <p className="mt-1 text-xs font-light text-[#53565A]/80 sm:font-normal break-words">{subtext}</p>}
          </div>
          <div className={cn('flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl', iconBg[accent])}>
            {icon}
          </div>
        </div>
      </Card>

      {!isInsideModal && open && (
        <Dialog.Root modal={false} open={open} onOpenChange={setOpen}>
          <Dialog.Portal>
            <div data-modal-overlay="true" aria-hidden="true" onClick={() => setOpen(false)} className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-sm transition-opacity" />
            <Dialog.Content
              onInteractOutside={(e) => e.preventDefault()}
              data-universal-modal="true"
              className={cn(
                'fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2',
                'flex max-h-[90svh] w-[calc(100vw-1.5rem)] max-w-lg sm:max-w-2xl flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl',
                STRIP_COLORS[stripMap[accent]]
              )}
            >
              <div className="relative flex items-start justify-between gap-3 border-b border-gray-100 bg-gradient-to-r from-[#FFFDF7] to-white pl-4 pr-14 py-2.5 sm:pl-6 sm:pr-16 sm:py-4">
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className={cn('flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-2xl', iconBg[accent])}>
                    {icon}
                  </div>
                  <div className="min-w-0">
                    <Dialog.Title className="font-heading text-base sm:text-xl font-montserrat-medium lowercase text-[#1A1C1E] leading-tight">
                      {label}
                    </Dialog.Title>
                    {subtext && (
                      <Dialog.Description className="mt-0.5 text-xs sm:text-sm text-[#53565A] line-clamp-1 sm:line-clamp-none">
                        {subtext}
                      </Dialog.Description>
                    )}
                  </div>
                </div>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label="Close modal"
                    className="absolute right-2.5 top-2 sm:right-4 sm:top-4 inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-[#CB333B] focus:outline-none focus:ring-2 focus:ring-[#CB333B]"
                  >
                    <X className="h-5 w-5 sm:h-6 sm:w-6" />
                  </button>
                </Dialog.Close>
              </div>

              <div className="flex-1 min-w-0 overflow-x-clip overflow-y-auto overscroll-contain px-4 py-3 sm:px-6 sm:py-5 space-y-3.5 sm:space-y-4 safe-pb">
                <InsideCardModalContext.Provider value={true}>
                  <div className="rounded-2xl border border-gray-100 bg-[#FAF9F6] p-4">
                    <p className="text-xs uppercase tracking-wider text-[#53565A]">{label}</p>
                    <p className="mt-1 font-heading text-3xl font-semibold text-[#1A1C1E] tabular-nums">
                      {value}
                    </p>
                    {subtext && (
                      <p className="mt-1.5 text-sm text-[#53565A]">{subtext}</p>
                    )}
                  </div>
                  {popupContent}
                </InsideCardModalContext.Provider>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </>
  );
}
