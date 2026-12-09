'use client';

import { ChevronDown, Monitor, Smartphone, Sparkles, Tablet } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  ViewportViewMode,
  ViewportViewPreference,
} from '@/components/providers/ScreenAdaptationProvider';

interface ViewModeSelectorProps {
  /** User preference (`'auto'` by default, or an explicit `'desktop' | 'tablet' | 'phone'` override). */
  preference?: ViewportViewPreference;
  /** Currently active resolved layout mode (`'desktop' | 'tablet' | 'phone'`). */
  value: ViewportViewMode;
  onChange: (preference: ViewportViewPreference) => void;
  className?: string;
}

const MODE_LABELS: Record<ViewportViewMode, string> = {
  desktop: 'Desktop',
  tablet: 'Tablet',
  phone: 'Phone',
};

/**
 * Compact, single-line dropdown selector defaulting to Automatic screen detection
 * (`Auto · Phone`, `Auto · Tablet`, `Auto · Desktop`) while still allowing an
 * instant manual preview/override of Desktop, Tablet, or Phone layouts.
 */
export function ViewModeSelector({
  preference = 'auto',
  value,
  onChange,
  className,
}: ViewModeSelectorProps) {
  const Icon =
    value === 'phone' ? Smartphone : value === 'tablet' ? Tablet : Monitor;
  const isAuto = preference === 'auto';

  return (
    <label
      className={cn(
        'relative inline-flex h-10 shrink-0 cursor-pointer items-center rounded-xl border border-gray-200/90 bg-[#FAF9F6] text-xs font-medium text-[#53565A] transition-colors hover:border-[#CB333B]/45 hover:bg-white focus-within:border-[#CB333B] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#CB333B]/15',
        className
      )}
    >
      <Icon
        aria-hidden="true"
        className="pointer-events-none ml-2.5 h-3.5 w-3.5 shrink-0 text-[#CB333B]"
      />
      {isAuto && (
        <Sparkles
          aria-hidden="true"
          className="pointer-events-none ml-1 h-3 w-3 shrink-0 text-[#00A3AD]"
        />
      )}
      <select
        aria-label="Screen layout mode (Auto-detected or manual Desktop, Tablet, Phone)"
        title={
          isAuto
            ? `Auto-detected ${MODE_LABELS[value]} screen — click to override`
            : `Manual ${MODE_LABELS[value]} override — select Auto to return to automatic screen detection`
        }
        value={preference}
        onChange={(e) => onChange(e.target.value as ViewportViewPreference)}
        className="h-full cursor-pointer appearance-none bg-transparent pl-1.5 pr-6 text-xs font-medium text-[#53565A] whitespace-nowrap focus:outline-none"
      >
        <option value="auto">Auto · {MODE_LABELS[value]}</option>
        <option value="desktop">Desktop</option>
        <option value="tablet">Tablet</option>
        <option value="phone">Phone</option>
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#53565A]/60"
      />
    </label>
  );
}
