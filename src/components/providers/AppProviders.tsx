'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { ScreenAdaptationProvider } from '@/components/providers/ScreenAdaptationProvider';
import { PortalCloudSyncProvider } from '@/components/providers/PortalCloudSyncProvider';
import { FirebaseErrorBoundary } from '@/components/providers/FirebaseErrorBoundary';
import { FirebaseProvider } from '@/components/providers/FirebaseProvider';
import { OfflineIndicator } from '@/components/pwa/OfflineIndicator';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  // Register PWA Service Worker only on production hosts; actively clear stale SW caches on dev/preview hosts
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
    const host = window.location.hostname;
    const isDevOrPreviewHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.startsWith('ais-dev-') ||
      host.startsWith('ais-pre-');

    if (isDevOrPreviewHost) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => Promise.all(regs.map((r) => r.unregister())))
        .catch(() => {});
      if ('caches' in window) {
        window.caches
          .keys()
          .then((keys) => Promise.all(keys.map((k) => window.caches.delete(k))))
          .catch(() => {});
      }
      return;
    }

    let cleanupVisibility: (() => void) | undefined;
    navigator.serviceWorker
      .register('/sw.js', { updateViaCache: 'none' })
      .then((registration) => {
        const notifyWaiting = (worker: ServiceWorker | null) => {
          if (worker) {
            window.dispatchEvent(
              new CustomEvent('wwme-sw-update-available', { detail: worker })
            );
          }
        };

        if (registration.waiting) {
          notifyWaiting(registration.waiting);
        }

        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              notifyWaiting(registration.waiting ?? installing);
            }
          });
        });

        const handleVisibility = () => {
          if (document.visibilityState === 'visible') {
            registration.update().catch(() => {});
          }
        };
        document.addEventListener('visibilitychange', handleVisibility);
        cleanupVisibility = () =>
          document.removeEventListener('visibilitychange', handleVisibility);
      })
      .catch(() => {
        // Silently ignore in restricted environments
      });

    return () => {
      cleanupVisibility?.();
    };
  }, []);

  return (
    <FirebaseErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <FirebaseProvider>
          <ScreenAdaptationProvider />
          <PortalCloudSyncProvider />
          {children}
          <OfflineIndicator />
        </FirebaseProvider>
      </QueryClientProvider>
    </FirebaseErrorBoundary>
  );
}
