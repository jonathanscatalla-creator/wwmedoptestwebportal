import { getDefaultRouteForRole } from '@/lib/rbac';
import type { UserRole } from '@/types/communio';

export type DefaultEntryMode = 'ask' | 'dialogue' | 'portal';

export type DqMode = 'random' | 'journey_90' | 'feast_365';

export const ENTRY_MODE_STORAGE_KEY = 'wwme_default_entry_mode';
export const DQ_MODE_STORAGE_KEY = 'wwme_dq_mode';
export const DQ_JOURNEY_DAY_STORAGE_KEY = 'wwme_dq_journey_day';

export function isValidEntryMode(value: unknown): value is DefaultEntryMode {
  return value === 'ask' || value === 'dialogue' || value === 'portal';
}

export function isValidDqMode(value: unknown): value is DqMode {
  return value === 'random' || value === 'journey_90' || value === 'feast_365';
}

export function clampDqJourneyDay(value: unknown): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return 1;
  return Math.min(90, Math.max(1, Math.round(num)));
}

export function readLocalEntryMode(): DefaultEntryMode {
  if (typeof window === 'undefined') return 'ask';
  try {
    const raw = window.localStorage.getItem(ENTRY_MODE_STORAGE_KEY);
    if (isValidEntryMode(raw)) return raw;
  } catch {
    // Ignore storage access errors in restricted webviews
  }
  return 'ask';
}

export function writeLocalEntryMode(mode: DefaultEntryMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ENTRY_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors in restricted webviews
  }
}

export function readLocalDqMode(): DqMode {
  if (typeof window === 'undefined') return 'feast_365';
  try {
    const raw = window.localStorage.getItem(DQ_MODE_STORAGE_KEY);
    if (isValidDqMode(raw)) return raw;
  } catch {
    // Ignore storage access errors in restricted webviews
  }
  return 'feast_365';
}

export function writeLocalDqMode(mode: DqMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DQ_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors in restricted webviews
  }
}

export function readLocalDqJourneyDay(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const raw = window.localStorage.getItem(DQ_JOURNEY_DAY_STORAGE_KEY);
    if (raw !== null) return clampDqJourneyDay(raw);
  } catch {
    // Ignore storage access errors in restricted webviews
  }
  return 1;
}

export function writeLocalDqJourneyDay(day: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DQ_JOURNEY_DAY_STORAGE_KEY, String(clampDqJourneyDay(day)));
  } catch {
    // Ignore storage access errors in restricted webviews
  }
}

/**
 * Validates an optional `?next=` return path so sign-in can safely honor
 * direct bookmarks (such as `/dialogue`) without open-redirect vulnerabilities
 * or login loops.
 */
export function sanitizeNextPath(nextParam: string | null | undefined): string | null {
  if (!nextParam) return null;
  const trimmed = nextParam.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }
  const pathOnly = trimmed.split('?')[0]?.split('#')[0] ?? '';
  if (
    !pathOnly ||
    pathOnly === '/login' ||
    pathOnly === '/choose-view' ||
    pathOnly === '/welcome'
  ) {
    return null;
  }
  return trimmed;
}

/**
 * Returns the full portal landing route for a given role without triggering `/choose-view`.
 */
export function getPortalHomeRoute(role: UserRole): string {
  if (role === 'zet_couple' || role === 'zet_priest') {
    return '/';
  }
  return getDefaultRouteForRole(role);
}

/**
 * Resolves the post-login destination based on:
 * 1. Explicit safe `?next=` return URL (e.g., direct `/dialogue` bookmark)
 * 2. Remembered `defaultEntryMode` preference (`'ask' | 'dialogue' | 'portal'`)
 */
export function resolvePostLoginRoute(params: {
  role: UserRole;
  mode: DefaultEntryMode;
  nextParam?: string | null;
}): string {
  const safeNext = sanitizeNextPath(params.nextParam);
  if (safeNext) return safeNext;

  if (params.mode === 'dialogue') {
    return '/dialogue';
  }
  if (params.mode === 'portal') {
    return getPortalHomeRoute(params.role);
  }
  return '/choose-view';
}
