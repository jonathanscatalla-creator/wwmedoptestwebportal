'use client';

import { useMemo, useState } from 'react';
import { Church, Heart, Search, X } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatWeekendName, fuzzyMatch } from '@/lib/utils';
import type { CommunityProfile } from '@/types/communio';

interface RosterNameAutocompleteProps {
  label?: string;
  value: string;
  onChange: (name: string, contactPhone?: string) => void;
  entityFilter?: 'couple' | 'clergy_religious' | 'all';
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

function getProfilePhone(p: CommunityProfile): string {
  if (p.entityType === 'clergy_religious') {
    return p.clergyPhone ?? '';
  }
  return p.husbandPhone || p.wifePhone || '';
}

export function RosterNameAutocomplete({
  label,
  value,
  onChange,
  entityFilter = 'all',
  placeholder = 'Start typing a name from the Community Roster...',
  className = '',
  disabled = false,
}: RosterNameAutocompleteProps) {
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);

  const suggestions = useMemo(() => {
    const eligible = communityProfiles.filter((p) => {
      if (p.approvalStatus === 'rejected') return false;
      if (entityFilter !== 'all' && p.entityType !== entityFilter) return false;
      return true;
    });

    const q = value.trim();
    if (!q) {
      return eligible.slice(0, 8);
    }

    return eligible
      .filter((p) => {
        const haystack = [
          p.displayName,
          p.husbandNickname,
          p.husbandFirstName,
          p.husbandLastName,
          p.wifeNickname,
          p.wifeFirstName,
          p.wifeLastName,
          p.clergyNickname,
          p.clergyFullName,
          p.religiousTitle,
          p.homeParish,
          p.currentAssignment,
        ]
          .filter(Boolean)
          .join(' ');
        return fuzzyMatch(haystack, q);
      })
      .slice(0, 8);
  }, [communityProfiles, entityFilter, value]);

  const selectProfile = (p: CommunityProfile) => {
    if (disabled) return;
    onChange(p.displayName, getProfilePhone(p));
    setOpen(false);
    setHighlightedIdx(0);
  };

  return (
    <div className={`relative ${className}`}>
      {label && (
        <label className="block font-semibold text-slate-700 mb-1 text-xs">{label}</label>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={value}
          disabled={disabled}
          onFocus={() => {
            if (disabled) return;
            setOpen(true);
            setHighlightedIdx(0);
          }}
          onBlur={() => {
            setTimeout(() => setOpen(false), 120);
          }}
          onChange={(e) => {
            if (disabled) return;
            onChange(e.target.value);
            setOpen(true);
            setHighlightedIdx(0);
          }}
          onKeyDown={(e) => {
            if (disabled || !open || suggestions.length === 0) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHighlightedIdx((prev) => (prev + 1) % suggestions.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHighlightedIdx((prev) => (prev - 1 + suggestions.length) % suggestions.length);
            } else if (e.key === 'Enter' && open) {
              const target = suggestions[highlightedIdx];
              if (target) {
                e.preventDefault();
                selectProfile(target);
              }
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-7 py-2 text-xs text-slate-800 focus:border-[#00A3AD] focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
        />
        {value && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            onMouseDown={(e) => {
              e.preventDefault();
              onChange('', '');
            }}
            aria-label={label ? `Clear ${label}` : 'Clear selection'}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-[#CB333B]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {!disabled && open && suggestions.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-40 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg text-xs"
        >
          <li className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
            Community Roster Suggestions ({suggestions.length})
          </li>
          {suggestions.map((p, idx) => {
            const isActive = idx === highlightedIdx;
            return (
              <li key={p.id} role="option" aria-selected={isActive}>
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectProfile(p);
                  }}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  className={`flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-left transition-colors ${
                    isActive ? 'bg-[#00A3AD]/10 text-[#006b73]' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0 flex items-center gap-1.5">
                    {p.entityType === 'couple' ? (
                      <Heart className="h-3 w-3 shrink-0 text-[#CB333B]" />
                    ) : (
                      <Church className="h-3 w-3 shrink-0 text-[#00A3AD]" />
                    )}
                    <span className="font-semibold truncate">{p.displayName}</span>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400 truncate max-w-[120px]">
                    {p.weekendDate ? formatWeekendName(p.weekendDate) : p.homeParish}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
