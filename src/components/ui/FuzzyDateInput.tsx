'use client';

import { describeFuzzyDate } from '@/lib/utils';

export interface FuzzyDateInputProps {
  value: string;
  onValueChange: (next: string) => void;
  placeholder?: string;
  className?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  hideBadge?: boolean;
}

const DEFAULT_INPUT_CLASS =
  'w-full rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm text-[#53565A] placeholder:text-gray-400 focus:border-[#CB333B] focus:outline-none disabled:bg-gray-50 disabled:text-gray-400';

export function FuzzyDateInput({
  value,
  onValueChange,
  placeholder = 'e.g., 2012, June 2012, or June 14, 2012',
  className = DEFAULT_INPUT_CLASS,
  required = false,
  disabled = false,
  id,
  name,
  ariaLabel,
  hideBadge = false,
}: FuzzyDateInputProps) {
  const fuzzy = describeFuzzyDate(value);

  return (
    <div className="space-y-1">
      <input
        id={id}
        name={name}
        type="text"
        required={required}
        disabled={disabled}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        placeholder={placeholder}
        className={className}
      />
      {!hideBadge && !disabled && fuzzy.recognized && (
        <p className="text-[11px] font-medium text-[#007a82]">✓ {fuzzy.label}</p>
      )}
    </div>
  );
}
