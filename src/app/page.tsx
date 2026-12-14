'use client';

import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { isAuthBypassEnabled } from '@/lib/testing-roles';
import { WwmeSplashPage } from '@/components/landing/WwmeSplashPage';
import { BentoHubDashboard } from '@/components/hub/BentoHubDashboard';

export default function HomePage() {
  const isAuthenticated = useCommunioStore((s) => s.isAuthenticated);
  const { firebaseUser } = useFirebaseAuth();
  const effectivelyAuthenticated =
    isAuthBypassEnabled() || isAuthenticated || Boolean(firebaseUser?.emailVerified);

  if (!effectivelyAuthenticated) {
    return <WwmeSplashPage />;
  }

  return <BentoHubDashboard />;
}
