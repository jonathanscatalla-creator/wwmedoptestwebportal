'use client';

import { useCommunioStore } from '@/store/useCommunioStore';
import { WwmeSplashPage } from '@/components/landing/WwmeSplashPage';
import { BentoHubDashboard } from '@/components/hub/BentoHubDashboard';

export default function HomePage() {
  const isAuthenticated = useCommunioStore((s) => s.isAuthenticated);

  if (!isAuthenticated) {
    return <WwmeSplashPage />;
  }

  return <BentoHubDashboard />;
}
