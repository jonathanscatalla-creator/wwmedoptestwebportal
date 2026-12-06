'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { ScreenAdaptationProvider } from '@/components/providers/ScreenAdaptationProvider';
import { PortalCloudSyncProvider } from '@/components/providers/PortalCloudSyncProvider';
import { FirebaseErrorBoundary } from '@/components/providers/FirebaseErrorBoundary';
import { FirebaseProvider } from '@/components/providers/FirebaseProvider';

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

    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Silently ignore in restricted environments
    });
  }, []);

  return (
    <FirebaseErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <FirebaseProvider>
          <ScreenAdaptationProvider />
          <PortalCloudSyncProvider />
          {children}
        </FirebaseProvider>
      </QueryClientProvider>
    </FirebaseErrorBoundary>
  );
}
