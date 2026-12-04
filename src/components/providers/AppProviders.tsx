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

  // Register PWA Service Worker for offline retreat caching
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Silently ignore in restricted dev environments
      });
    }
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
