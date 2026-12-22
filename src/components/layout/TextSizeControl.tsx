'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Type } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { TextScalePreference } from '@/components/providers/ScreenAdaptationProvider';

export interface TextSizeOption {
  value: TextScalePreference;
  shortLabel: string;
  label: string;
  percent: string;
  description: string;
}

export const TEXT_SIZE_OPTIONS: TextSizeOption[] = [
  {
    value: 'normal',
    shortLabel: 'A',
    label: 'Standard',
    percent: '100%',
    description: 'Default readable size (16px)',
  },
  {
    value: 'lg',
    shortLabel: 'A+',
    label: 'Large',
    percent: '112.5%',
    description: 'One step larger (18px)',
  },
  {
    value: 'xl',
    shortLabel: 'A++',
    label: 'Extra Large',
    percent: '125%',
    description: 'Maximum comfort (20px)',
  },
];

export function getTextSizeShortLabel(scale: TextScalePreference): string {
  if (scale === 'lg') return 'A+';
  if (scale === 'xl') return 'A++';
  return 'A';
}

interface TextSizeHeaderPopoverProps {
  textScale: TextScalePreference;
  onSelectTextScale: (scale: TextScalePreference) => void;
  className?: string;
}

/**
 * Compact, accessible top-header Text Size selector (`A` / `A+` / `A++`)
 * opening a 3-choice popover (`Standard 100%`, `Large 112.5%`, `Extra Large 125%`).
 */
export function TextSizeHeaderPopover({
  textScale,
  onSelectTextScale,
  className,
}: TextSizeHeaderPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeOption =
    TEXT_SIZE_OPTIONS.find((opt) => opt.value === textScale) ?? TEXT_SIZE_OPTIONS[0];

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={`Text Size: ${activeOption.label} (${activeOption.percent})`}
        aria-label={`Text size: ${activeOption.label} ${activeOption.percent}. Open selector.`}
        className={cn(
          'inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full border px-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
          textScale === 'xl'
            ? 'border-[#CB333B] bg-[#CB333B] text-white shadow-xs'
            : textScale === 'lg'
              ? 'border-[#CB333B] bg-[#FFF5F5] text-[#CB333B]'
              : 'border-[#F0B323]/75 bg-[#FFFDF4] text-[#8C6400] hover:border-[#CB333B]/55 hover:bg-[#FFF5F5] hover:text-[#CB333B]'
        )}
      >
        <span>{activeOption.shortLabel}</span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose text size"
          className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-gray-200/90 bg-white p-2 shadow-xl"
        >
          <div className="flex items-center gap-2 border-b border-gray-100 px-2.5 pb-2 pt-1">
            <Type className="h-4 w-4 shrink-0 text-[#CB333B]" />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1A1C1E]">Text Size</p>
              <p className="text-xs font-normal text-[#53565A]">
                Scales all text across the portal
              </p>
            </div>
          </div>

          <div className="mt-1.5 space-y-1">
            {TEXT_SIZE_OPTIONS.map((opt) => {
              const selected = opt.value === textScale;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  onClick={() => {
                    onSelectTextScale(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    'flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left transition-colors',
                    selected
                      ? 'bg-[#FFF5F5] text-[#CB333B]'
                      : 'text-[#1A1C1E] hover:bg-[#FAF9F6]'
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={cn(
                        'inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-lg border text-sm font-semibold',
                        selected
                          ? 'border-[#CB333B]/40 bg-white text-[#CB333B]'
                          : 'border-gray-200 bg-[#FAF9F6] text-[#53565A]'
                      )}
                    >
                      {opt.shortLabel}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold leading-tight">
                        {opt.label}{' '}
                        <span className="font-normal text-[#53565A] tabular-nums">
                          {opt.percent}
                        </span>
                      </p>
                      <p className="text-xs font-normal text-[#53565A] leading-snug">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                  {selected && <Check className="h-4 w-4 shrink-0 text-[#CB333B]" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface TextSizeSegmentedControlProps {
  textScale: TextScalePreference;
  onSelectTextScale: (scale: TextScalePreference) => void;
  compact?: boolean;
  className?: string;
}

/**
 * Clean 3-button segmented selector (`A 100%` | `A+ 115%` | `A++ 130%`)
 * for Profile Menu, Slide-Over Drawer, Desktop Sidebar, and Profile Settings.
 */
export function TextSizeSegmentedControl({
  textScale,
  onSelectTextScale,
  compact = false,
  className,
}: TextSizeSegmentedControlProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Text Size"
      className={cn(
        'grid grid-cols-3 gap-1 rounded-xl border border-gray-200/90 bg-[#FAF9F6] p-1 keep-cols',
        className
      )}
    >
      {TEXT_SIZE_OPTIONS.map((opt) => {
        const selected = opt.value === textScale;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`${opt.label} ${opt.percent}`}
            onClick={() => onSelectTextScale(opt.value)}
            className={cn(
              'flex min-w-0 cursor-pointer flex-col items-center justify-center rounded-lg px-1.5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]',
              compact ? 'min-h-[40px] py-1' : 'min-h-[44px] py-1.5',
              selected
                ? 'bg-[#CB333B] text-white shadow-2xs'
                : 'bg-transparent text-[#53565A] hover:bg-white hover:text-[#1A1C1E]'
            )}
          >
            <span className="text-sm font-semibold leading-none">{opt.shortLabel}</span>
            <span
              className={cn(
                'mt-0.5 text-xs leading-none tabular-nums',
                selected ? 'text-white/90' : 'text-[#53565A]/80'
              )}
            >
              {opt.percent}
            </span>
          </button>
        );
      })}
    </div>
  );
}
