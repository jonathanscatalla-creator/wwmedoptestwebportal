'use client';

import { useCallback, useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CollectionViewMode = 'grid' | 'list';

/**
 * Persists a Grid / List view preference in localStorage safely across SSR/hydration.
 */
export function useViewModePreference(
  storageKey: string,
  defaultMode: CollectionViewMode = 'grid'
): [CollectionViewMode, (mode: CollectionViewMode) => void] {
  const [mode, setModeState] = useState<CollectionViewMode>(() => {
    if (typeof window === 'undefined') return defaultMode;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === 'grid' || saved === 'list') return saved;
    } catch {
      // Ignore storage restrictions
    }
    return defaultMode;
  });

  const setMode = useCallback(
    (next: CollectionViewMode) => {
      setModeState(next);
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // Ignore storage restrictions
      }
    },
    [storageKey]
  );

  return [mode, setMode];
}

interface ViewModeToggleProps {
  value: CollectionViewMode;
  onChange: (mode: CollectionViewMode) => void;
  ariaLabel?: string;
  className?: string;
}

/**
 * Clean WWME segmented toggle for switching between Grid View and List View.
 */
export function ViewModeToggle({
  value,
  onChange,
  ariaLabel = 'Switch view layout',
  className,
}: ViewModeToggleProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        'inline-flex shrink-0 items-center rounded-xl border border-gray-200/90 bg-[#F4F3EF] p-1',
        className
      )}
    >
      <button
        type="button"
        onClick={() => onChange('grid')}
        aria-pressed={value === 'grid'}
        className={cn(
          'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap',
          value === 'grid'
            ? 'bg-white text-[#CB333B] shadow-2xs'
            : 'text-[#53565A]/80 hover:text-[#53565A]'
        )}
      >
        <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
        <span>Grid</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('list')}
        aria-pressed={value === 'list'}
        className={cn(
          'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap',
          value === 'list'
            ? 'bg-white text-[#CB333B] shadow-2xs'
            : 'text-[#53565A]/80 hover:text-[#53565A]'
        )}
      >
        <List className="h-3.5 w-3.5 shrink-0" />
        <span>List</span>
      </button>
    </div>
  );
}
