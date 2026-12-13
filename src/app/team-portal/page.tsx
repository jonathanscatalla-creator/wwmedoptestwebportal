'use client';

import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { UnifiedMemberPortalView } from '@/components/portal/UnifiedMemberPortalView';
import { usePermissions } from '@/hooks/usePermissions';
import { getDefaultRouteForRole } from '@/lib/rbac';

/**
 * Presenting Team Portal (`/team-portal`)
 * Uses the Unified 3-Tier Member Portal locked to Tier A (Presenting Team) across all 4
 * responsive screen modes (Phone Portrait, Tablet Portrait, Tablet Landscape, Desktop).
 *
 * Strictly hides financial/payment/sponsorship badges and Weekend Financial Reports
 * from general Presenting Teams.
 */
export default function PresentingTeamPortalPage() {
  const { canEditAssignedWeekendMinorDetails, role } = usePermissions();

  if (!canEditAssignedWeekendMinorDetails) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 space-y-4 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="font-heading text-lg font-medium lowercase text-[#53565A]">
                presenting team portal
              </h1>
              <p className="text-xs font-montserrat-light leading-relaxed text-[#53565A]/80">
                This workspace is reserved for commissioned WWME Presenting Teams, Pillar 1
                Coordinators, and the Zone Ecclesial Team.
              </p>
            </div>
          </div>
          <Link
            href={getDefaultRouteForRole(role)}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#a82830]"
          >
            Return to My Portal
          </Link>
        </div>
      </div>
    );
  }

  return <UnifiedMemberPortalView forcedTier="presenting_team" />;
}
