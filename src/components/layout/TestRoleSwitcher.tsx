'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, ChevronUp, FlaskConical, ShieldCheck, X } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  getTestRolePreset,
  isAuthBypassEnabled,
  TEST_ROLE_PRESETS,
  type TestRolePreset,
} from '@/lib/testing-roles';
import { cn } from '@/lib/utils';

const GROUPS: TestRolePreset['group'][] = [
  'Zone Ecclesial Team',
  'The Four Pillars',
  'Presenting Teams (Tier A)',
  'Encountered Couples (Tiers B & C)',
];

/**
 * Unobtrusive floating Testing Role Switcher supporting all 13 testing roles.
 * Positioned at `z-[45]` so it floats cleanly above page content and mobile bottom nav (`z-30`)
 * while always staying underneath modal backdrops & Radix Dialogs (`z-50+` / ModalStacker `z >= 1000`).
 */
export function TestRoleSwitcher() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const applyTestRolePreset = useCommunioStore((s) => s.applyTestRolePreset);

  const bypassEnabled = isAuthBypassEnabled();

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!bypassEnabled) return null;

  const activePreset =
    getTestRolePreset(testRolePresetId) ??
    TEST_ROLE_PRESETS.find((p) => p.role === activeRole) ??
    TEST_ROLE_PRESETS[0];

  return (
    <div
      ref={containerRef}
      className="fixed bottom-[64px] right-3 z-[45] md:bottom-4 md:right-4"
    >
      {open && (
        <div
          role="menu"
          aria-label="Select Test Role"
          className="mb-2 flex max-h-[70svh] w-[calc(100vw-1.5rem)] max-w-[320px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 bg-[#FAF9F6] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0 text-[#CB333B]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#1A1C1E]">
                  Test Role Switcher (13 Roles)
                </p>
                <p className="truncate text-[10px] text-[#53565A]/75">
                  Instant persona preview · Auth bypass active
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close test role menu"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-gray-200/70 hover:text-[#CB333B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-2.5">
            {GROUPS.map((groupName) => {
              const items = TEST_ROLE_PRESETS.filter((p) => p.group === groupName);
              return (
                <div key={groupName} className="space-y-1">
                  <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                    {groupName}
                  </p>
                  <div className="space-y-0.5">
                    {items.map((preset) => {
                      const isActive = activePreset.id === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isActive}
                          onClick={() => {
                            applyTestRolePreset(preset.id);
                            setOpen(false);
                          }}
                          className={cn(
                            'flex min-h-[44px] w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors',
                            isActive
                              ? 'bg-[#FFF5F5] font-semibold text-[#CB333B]'
                              : 'font-normal text-[#1A1C1E] hover:bg-[#FAF9F6]'
                          )}
                        >
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{preset.label}</span>
                            <span className="block truncate text-[10px] text-[#53565A]/70">
                              {preset.vocation === 'priest' ? 'Priest · Auto Tier A' : preset.personaName.replace(/\s*&\s*/g, ' ❤️ ')}
                            </span>
                          </span>
                          {isActive && <Check className="h-4 w-4 shrink-0 text-[#CB333B]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 border-t border-gray-100 bg-[#FAF9F6] px-3 py-2 text-[10px] text-[#53565A]/80 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
            <span className="truncate">
              Priests auto-classify as Presenting Team · Finance hidden from members
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Test Role: ${activePreset.label}. Tap to switch testing role.`}
        className={cn(
          'inline-flex min-h-[44px] max-w-[230px] cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition-all active:scale-[0.98]',
          open
            ? 'border-[#CB333B] bg-[#CB333B] text-white'
            : 'border-[#53565A]/20 bg-[#1A1C1E]/90 text-white hover:bg-[#1A1C1E]'
        )}
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#F0B323]" />
        <span className="truncate">Test Role: {activePreset.shortLabel}</span>
        <ChevronUp
          className={cn(
            'h-3.5 w-3.5 shrink-0 transition-transform duration-150',
            open ? 'rotate-180' : ''
          )}
        />
      </button>
    </div>
  );
}
