'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, ChevronUp, FlaskConical, RotateCcw, ShieldCheck, X } from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { isBootstrappedMasterZetEmail } from '@/lib/firebase';
import { formatCoupleName } from '@/lib/formatters';
import {
  getTestRolePreset,
  isAuthBypassEnabled,
  isFloatingZetRoleSwitcherEnabled,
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

const emptySubscribe = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

/**
 * Self-contained Floating ZET Role-Switcher Dropdown (Testing Tool).
 * ------------------------------------------------------------------
 * Shown only when `isFloatingZetRoleSwitcherEnabled()` is true AND either:
 *   - The signed-in user is ZET (`zet_couple` / `zet_priest` / bootstrapped Master ZET), OR
 *   - Auth bypass testing mode (`NEXT_PUBLIC_BYPASS_AUTH_FOR_TESTING=true`) is enabled.
 *
 * Easy Removal Once Testing Is Done:
 *   - Quick off-switch: set `ENABLE_FLOATING_ZET_ROLE_SWITCHER = false` in `src/lib/testing-roles.ts`
 *     (or set env `NEXT_PUBLIC_ENABLE_ZET_ROLE_SWITCHER=false`).
 *   - Full removal: delete `<TestRoleSwitcher />` in `src/components/layout/AppShell.tsx` and delete this file.
 *
 * Layering: `z-[45]` floats cleanly above page content while always staying beneath
 * Radix Dialog backdrops (`z-[60]` / `z-[61]`) and ModalStacker layers.
 */
export function TestRoleSwitcher() {
  const [open, setOpen] = useState(false);
  const [hiddenForSession, setHiddenForSession] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isMounted = useSyncExternalStore(emptySubscribe, getClientMounted, getServerMounted);

  const testRolePresetId = useCommunioStore((s) => s.testRolePresetId);
  const activeRole = useCommunioStore((s) => s.activeRole);
  const authenticatedRole = useCommunioStore((s) => s.authenticatedRole);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const applyTestRolePreset = useCommunioStore((s) => s.applyTestRolePreset);
  const resetActiveRoleToAuthenticated = useCommunioStore((s) => s.resetActiveRoleToAuthenticated);

  const { firebaseUser, portalUser } = useFirebaseAuth();

  const featureEnabled = isFloatingZetRoleSwitcherEnabled();
  const bypassEnabled = isAuthBypassEnabled();
  const isZetAuthenticated =
    authenticatedRole === 'zet_couple' ||
    authenticatedRole === 'zet_priest' ||
    portalUser?.role === 'zet_couple' ||
    portalUser?.role === 'zet_priest' ||
    isBootstrappedMasterZetEmail(firebaseUser?.email ?? authEmail ?? '');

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

  if (!isMounted || !featureEnabled || hiddenForSession) return null;
  if (!bypassEnabled && !isZetAuthenticated) return null;

  const activePreset =
    getTestRolePreset(testRolePresetId) ??
    TEST_ROLE_PRESETS.find((p) => p.role === activeRole) ??
    TEST_ROLE_PRESETS[0];

  const isPreviewingDifferentRole =
    isZetAuthenticated && (testRolePresetId !== null || activeRole !== authenticatedRole);

  return (
    <div
      ref={containerRef}
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-[45] md:bottom-4 md:right-4 print:hidden"
    >
      {open && (
        <div
          role="menu"
          aria-label="ZET Role Switcher"
          className="mb-2 flex max-h-[72svh] w-[calc(100vw-1.5rem)] max-w-[332px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-100 bg-[#FAF9F6] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <FlaskConical className="h-4 w-4 shrink-0 text-[#CB333B]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#1A1C1E]">
                  ZET Role Switcher (Testing)
                </p>
                <p className="truncate text-[10px] text-[#53565A]/80">
                  Preview all 13 portal views · ZET-only tool
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close ZET role switcher"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#53565A] hover:bg-gray-200/70 hover:text-[#CB333B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {isPreviewingDifferentRole && (
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#F0B323]/30 bg-[#FFFDF5] px-3 py-2">
              <span className="truncate text-[11px] font-medium text-[#7a5800]">
                Previewing as {activePreset.shortLabel}
              </span>
              <button
                type="button"
                onClick={() => {
                  resetActiveRoleToAuthenticated();
                  setOpen(false);
                }}
                className="inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[#CB333B] px-2.5 text-[11px] font-semibold text-white hover:bg-[#b02a31]"
              >
                <RotateCcw className="h-3 w-3" />
                Back to ZET
              </button>
            </div>
          )}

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
                            <span className="block truncate text-[10px] text-[#53565A]/75">
                              {preset.vocation === 'priest'
                                ? `${preset.personaName} · Priest (Tier A)`
                                : formatCoupleName(preset.personaName)}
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

          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-gray-100 bg-[#FAF9F6] px-3 py-2 text-[10px] text-[#53565A]/80">
            <span className="flex min-w-0 items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#00A3AD]" />
              <span className="truncate">Finance isolated to ZET &amp; Finance</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setHiddenForSession(true);
              }}
              className="shrink-0 cursor-pointer text-[10px] font-medium text-[#53565A] underline underline-offset-2 hover:text-[#CB333B]"
            >
              Hide
            </button>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`ZET Role Switcher: ${activePreset.label}. Tap to switch role.`}
        className={cn(
          'inline-flex min-h-[44px] max-w-[240px] cursor-pointer items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition-all active:scale-[0.98]',
          open
            ? 'border-[#CB333B] bg-[#CB333B] text-white'
            : isPreviewingDifferentRole
              ? 'border-[#F0B323] bg-[#1A1C1E]/95 text-white hover:bg-[#1A1C1E]'
              : 'border-[#53565A]/20 bg-[#1A1C1E]/90 text-white hover:bg-[#1A1C1E]'
        )}
      >
        <FlaskConical className="h-3.5 w-3.5 shrink-0 text-[#F0B323]" />
        <span className="truncate">View: {activePreset.shortLabel}</span>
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
