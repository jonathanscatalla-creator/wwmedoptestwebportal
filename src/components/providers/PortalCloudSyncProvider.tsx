'use client';

import { useEffect, useRef } from 'react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { registerCloudSyncHandlers } from '@/lib/cloud-sync-bridge';
import { auth } from '@/lib/firebase';

// Keys that belong only to the current browser session (never shared across users)
const SESSION_ONLY_KEYS = new Set([
  'isAuthenticated',
  'authEmail',
  'activeRole',
  'authenticatedRole',
  'claimedProfileId',
  'isProfileCompleted',
  'assignedWeekendIdForTeam',
  'activeDialect',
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

interface PortalStateResponse {
  ok?: boolean;
  configured?: boolean;
  tableMissing?: boolean;
  scope?: 'public' | 'member';
  hasData?: boolean;
  version?: number;
  state?: Record<string, unknown> | null;
  seedProfiles?: unknown[];
}

/**
 * Keeps the Zustand store synchronized with Supabase PostgreSQL (/api/portal-state)
 * across all connected devices (phones, tablets, laptops) while keeping each user's
 * login session private to their own browser.
 *
 * Security: the server only returns full member data when this browser holds a
 * valid HttpOnly session cookie. Visitors receive a names-only directory.
 */
export function PortalCloudSyncProvider() {
  const cloudEnabledRef = useRef(false);
  const disabledRef = useRef(false);
  const lastVersionRef = useRef<number>(0);
  const lastScopeRef = useRef<'public' | 'member' | null>(null);
  const isApplyingRemoteRef = useRef(false);
  const lastSavedSignatureRef = useRef<string>('');
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let active = true;

    const pushStateToCloud = async () => {
      if (disabledRef.current || auth.currentUser) return;
      if (!cloudEnabledRef.current || isApplyingRemoteRef.current) return;
      const full = useCommunioStore.getState() as unknown as Record<string, unknown>;
      const shared = extractSharedState(full);
      const signature = JSON.stringify(shared);
      if (signature === lastSavedSignatureRef.current) return;

      try {
        const res = await fetch('/api/portal-state', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            state: shared,
            updatedBy: (full.authEmail as string) || (full.activeRole as string) || 'portal',
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            ok?: boolean;
            scope?: string;
            version?: number;
          };
          if (data.ok) {
            lastSavedSignatureRef.current = signature;
            if (data.scope === 'member' && typeof data.version === 'number') {
              lastVersionRef.current = Math.max(lastVersionRef.current, data.version);
            }
          }
        }
      } catch {
        // Offline or transient network error — will retry on next mutation or focus
      }
    };

    const applyRemote = (patch: Record<string, unknown>) => {
      isApplyingRemoteRef.current = true;
      try {
        useCommunioStore.setState(
          (prev) => {
            const remoteCandidates = Array.isArray(patch.candidates)
              ? (patch.candidates as Array<{ id: string }>)
              : null;
            const nextCandidates =
              remoteCandidates && remoteCandidates.length > 0
                ? patch.candidates
                : prev.candidates;
            const remotePrayerMatches = Array.isArray(patch.candidatePrayerMatches)
              ? (patch.candidatePrayerMatches as Array<{ id: string }>)
              : null;
            const nextPrayerMatches =
              remotePrayerMatches && remotePrayerMatches.length > 0
                ? patch.candidatePrayerMatches
                : prev.candidatePrayerMatches;

            return {
              ...prev,
              ...patch,
              candidates: nextCandidates as typeof prev.candidates,
              candidatePrayerMatches: nextPrayerMatches as typeof prev.candidatePrayerMatches,
              // Strictly preserve this browser's own login session
              isAuthenticated: prev.isAuthenticated,
              authEmail: prev.authEmail,
              activeRole: prev.activeRole,
              authenticatedRole: prev.authenticatedRole,
              claimedProfileId: prev.claimedProfileId,
              isProfileCompleted: prev.isProfileCompleted,
              assignedWeekendIdForTeam: prev.assignedWeekendIdForTeam,
            };
          },
          false
        );
        lastSavedSignatureRef.current = JSON.stringify(
          extractSharedState(useCommunioStore.getState() as unknown as Record<string, unknown>)
        );
      } finally {
        isApplyingRemoteRef.current = false;
      }
    };

    const pullStateFromCloud = async (isInitial = false, force = false) => {
      if (auth.currentUser) return;
      if (disabledRef.current && !force) return;
      try {
        const res = await fetch('/api/portal-state', {
          cache: 'no-store',
          credentials: 'same-origin',
        });
        if (!res.ok || !active || auth.currentUser) return;
        const data = (await res.json()) as PortalStateResponse;

        if (!data.configured || data.tableMissing) {
          cloudEnabledRef.current = false;
          disabledRef.current = true;
          return;
        }

        cloudEnabledRef.current = true;
        disabledRef.current = false;

        if (data.scope === 'public') {
          // Only clear a legacy server-cookie session that was previously verified as 'member'
          if (
            lastScopeRef.current === 'member' &&
            useCommunioStore.getState().isAuthenticated &&
            !auth.currentUser
          ) {
            useCommunioStore.getState().logout();
            return;
          }
          if (data.state) applyRemote(data.state);
          lastScopeRef.current = 'public';
          lastVersionRef.current = 0;
          return;
        }

        const scopeChanged = lastScopeRef.current !== 'member';
        lastScopeRef.current = 'member';

        if (
          data.hasData &&
          data.state &&
          (force || scopeChanged || (data.version ?? 0) > lastVersionRef.current)
        ) {
          applyRemote(data.state);
          lastVersionRef.current = data.version ?? 1;
        } else if (!data.hasData && Array.isArray(data.seedProfiles) && (force || scopeChanged)) {
          applyRemote({ communityProfiles: data.seedProfiles });
          if (isInitial || force) {
            // Brand-new cloud store: seed it once from the initial portal state
            lastSavedSignatureRef.current = '';
            await pushStateToCloud();
          }
        }
      } catch {
        // Offline — continue seamlessly with localStorage persistence
      }
    };

    registerCloudSyncHandlers({
      flush: async () => {
        if (saveTimerRef.current) {
          clearTimeout(saveTimerRef.current);
          saveTimerRef.current = null;
        }
        await pushStateToCloud();
      },
      refresh: () => pullStateFromCloud(false, true),
      isActive: () => cloudEnabledRef.current,
    });

    // Initial pull on mount
    void pullStateFromCloud(true);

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
      registerCloudSyncHandlers(null);
      unsubscribe();
      clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  return null;
}
