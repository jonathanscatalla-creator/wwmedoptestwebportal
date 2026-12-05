import { getDefaultRouteForRole } from '@/lib/rbac';
import type { UserRole } from '@/types/communio';

export type DefaultEntryMode = 'ask' | 'dialogue' | 'portal';

export const ENTRY_MODE_STORAGE_KEY = 'wwme_default_entry_mode';

export function isValidEntryMode(value: unknown): value is DefaultEntryMode {
  return value === 'ask' || value === 'dialogue' || value === 'portal';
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
