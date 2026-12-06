'use client';

import { ChevronDown, Monitor, Smartphone, Tablet } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ViewportViewMode } from '@/components/providers/ScreenAdaptationProvider';

interface ViewModeSelectorProps {
  value: ViewportViewMode;
  onChange: (mode: ViewportViewMode) => void;
  className?: string;
}

/**
 * Compact, single-line dropdown selector for switching between
 * Desktop, Tablet, and Phone layouts directly beside the top-left menu button.
 */
export function ViewModeSelector({ value, onChange, className }: ViewModeSelectorProps) {
  const Icon =
    value === 'phone' ? Smartphone : value === 'tablet' ? Tablet : Monitor;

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
      <select
        aria-label="Select layout view (Desktop, Tablet, or Phone)"
        title="Switch between Desktop, Tablet, and Phone views"
        value={value}
        onChange={(e) => onChange(e.target.value as ViewportViewMode)}
        className="h-full cursor-pointer appearance-none bg-transparent pl-1.5 pr-6 text-xs font-medium text-[#53565A] whitespace-nowrap focus:outline-none"
      >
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
