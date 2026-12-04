'use client';

import type { ButtonHTMLAttributes, KeyboardEvent, MouseEvent, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  useTagPopupStore,
  type TagPopupTarget,
  type TagVariant,
} from '@/store/useTagPopupStore';

export const TAG_VARIANT_CLASSES: Record<TagVariant, string> = {
  default:
    'border-gray-200 bg-[#FAFAF8] text-[#53565A] hover:border-[#CB333B]/45 hover:bg-white hover:text-[#CB333B]',
  slate:
    'border-gray-200 bg-[#F5F5F3] text-[#53565A] hover:border-[#00A3AD]/50 hover:bg-white hover:text-[#00777F]',
  red:
    'border-[#CB333B]/25 bg-[#CB333B]/8 text-[#CB333B] hover:border-[#CB333B]/60 hover:bg-[#CB333B]/15',
  crimson:
    'border-red-200 bg-red-50 text-[#CB333B] hover:border-[#CB333B]/60 hover:bg-red-100/80',
  royal:
    'border-[#CB333B] bg-[#CB333B] text-white hover:bg-[#B02A31]',
  yellow:
    'border-[#F0B323]/45 bg-[#F0B323]/15 text-[#7A5800] hover:border-[#F0B323] hover:bg-[#F0B323]/28',
  gold:
    'border-[#F0B323]/55 bg-[#F0B323]/18 text-[#7A5800] hover:border-[#F0B323] hover:bg-[#F0B323]/30',
  teal:
    'border-[#00A3AD]/30 bg-[#00A3AD]/8 text-[#00777F] hover:border-[#00A3AD]/70 hover:bg-[#00A3AD]/16',
  orange:
    'border-[#F68D2E]/35 bg-[#F68D2E]/12 text-[#A85307] hover:border-[#F68D2E]/70 hover:bg-[#F68D2E]/22',
  emerald:
    'border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400 hover:bg-emerald-100/75',
  amber:
    'border-amber-200 bg-amber-50 text-amber-800 hover:border-amber-400 hover:bg-amber-100/75',
  purple:
    'border-purple-200 bg-purple-50 text-purple-800 hover:border-purple-400 hover:bg-purple-100/75',
};

export interface EntityTagButtonProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  target?: TagPopupTarget;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  variant?: TagVariant;
  size?: 'xs' | 'sm';
  icon?: ReactNode;
  showChevron?: boolean;
  children: ReactNode;
}

export function EntityTagButton({
  target,
  onClick,
  variant = 'default',
  size = 'xs',
  icon,
  showChevron = false,
  className,
  children,
  title,
  ...rest
}: EntityTagButtonProps) {
  const openTagPopup = useTagPopupStore((s) => s.openTagPopup);

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (onClick) {
      onClick(e);
    }
    if (target) {
      openTagPopup(target);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.stopPropagation();
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      title={title || 'Click to open details pop-up'}
      className={cn(
        'group/tag inline-flex cursor-pointer items-center gap-1 rounded-full border font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#CB333B]/40 active:scale-[0.98]',
        size === 'xs' ? 'px-2.5 py-0.5 text-[11px] leading-4' : 'px-3 py-1 text-xs leading-4',
        TAG_VARIANT_CLASSES[variant],
        className
      )}
      {...rest}
    >
      {icon && <span className="inline-flex shrink-0 items-center">{icon}</span>}
      <span>{children}</span>
      {showChevron && (
        <ChevronRight className="h-3 w-3 shrink-0 opacity-60 transition-transform group-hover/tag:translate-x-0.5" />
      )}
    </button>
  );
}
