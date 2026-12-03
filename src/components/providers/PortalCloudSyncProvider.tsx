'use client';

import { useEffect, useRef } from 'react';
import { useCommunioStore } from '@/store/useCommunioStore';

// Keys that belong only to the current browser session (never shared across users)
const SESSION_ONLY_KEYS = new Set([
  'isAuthenticated',
  'authEmail',
  'activeRole',
  'authenticatedRole',
  'claimedProfileId',
  'isProfileCompleted',
  'assignedWeekendIdForTeam',
]);

function extractSharedState(
  fullState: Record<string, unknown>
): Record<string, unknown> {
  const shared: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fullState)) {
    if (SESSION_ONLY_KEYS.has(key)) continue;
    if (typeof value === 'function') continue;
    shared[key] = value;
  }
  return shared;
}

/**
 * Keeps the Zustand store synchronized with Supabase PostgreSQL (/api/portal-state)
 * across all connected devices (phones, tablets, laptops) while keeping each user's
 * login session private to their own browser.
 */
export function PortalCloudSyncProvider() {
  const cloudEnabledRef = useRef(false);
  const lastVersionRef = useRef<number>(0);
  const isApplyingRemoteRef = useRef(false);
  const lastSavedSignatureRef = useRef<string>('');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;

    const pushStateToCloud = async () => {
      if (!cloudEnabledRef.current || isApplyingRemoteRef.current) return;
      const full = useCommunioStore.getState() as unknown as Record<string, unknown>;
      const shared = extractSharedState(full);
      const signature = JSON.stringify(shared);
      if (signature === lastSavedSignatureRef.current) return;

      try {
        const res = await fetch('/api/portal-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            state: shared,
            updatedBy: (full.authEmail as string) || (full.activeRole as string) || 'portal',
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            version?: number;
          };
          if (data.ok) {
            lastSavedSignatureRef.current = signature;
            if (typeof data.version === 'number') {
              lastVersionRef.current = Math.max(lastVersionRef.current, data.version);
            }
          }
        }
      } catch {
        // Offline or transient network error — will retry on next mutation or focus
      }
    };

    const pullStateFromCloud = async (isInitial = false) => {
      try {
        const res = await fetch('/api/portal-state', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          ok?: boolean;
          configured?: boolean;
          tableMissing?: boolean;
          hasData?: boolean;
          version?: number;
          state?: Record<string, unknown> | null;
        };

        if (!data.configured || data.tableMissing) {
          cloudEnabledRef.current = false;
          return;
        }

        cloudEnabledRef.current = true;

        if (data.hasData && data.state && (data.version ?? 0) > lastVersionRef.current) {
          isApplyingRemoteRef.current = true;
          try {
            useCommunioStore.setState(
              (prev) => ({
                ...prev,
                ...data.state,
                // Strictly preserve this browser's own login session
                isAuthenticated: prev.isAuthenticated,
                authEmail: prev.authEmail,
                activeRole: prev.activeRole,
                authenticatedRole: prev.authenticatedRole,
                claimedProfileId: prev.claimedProfileId,
                isProfileCompleted: prev.isProfileCompleted,
                assignedWeekendIdForTeam: prev.assignedWeekendIdForTeam,
              }),
              false
            );
            lastVersionRef.current = data.version ?? 1;
            const latestShared = extractSharedState(
              useCommunioStore.getState() as unknown as Record<string, unknown>
            );
            lastSavedSignatureRef.current = JSON.stringify(latestShared);
          } finally {
            isApplyingRemoteRef.current = false;
          }
        } else if (isInitial && !data.hasData) {
          // Brand-new Supabase table: seed it once from the initial portal state
          await pushStateToCloud();
        }
      } catch {
        // Offline — continue seamlessly with localStorage persistence
      }
    };

    // Initial pull on mount
    pullStateFromCloud(true);

    // Subscribe to local store mutations and debounce-push to Supabase
    const unsubscribe = useCommunioStore.subscribe(() => {
      if (!cloudEnabledRef.current || isApplyingRemoteRef.current) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        void pushStateToCloud();
      }, 900);
    });

    // Periodic background refresh & focus refresh so all devices stay in sync
    const intervalId = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void pullStateFromCloud(false);
      }
    }, 25_000);

    const onFocus = () => {
      void pullStateFromCloud(false);
    };
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      unsubscribe();
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return null;
}
