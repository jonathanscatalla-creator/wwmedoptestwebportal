'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { OriginalWeekendBanner } from '@/components/weekend/OriginalWeekendBanner';
import { WeekendDetailModal } from '@/components/weekend/WeekendDetailModal';
import { DailyDialogueGeneratorCard } from '@/components/portal/DailyDialogueGeneratorCard';
import { SustainWeekendCard } from '@/components/SustainWeekendCard';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import { SEED_WEEKENDS } from '@/lib/seed-data';
import type { CommunityProfile, WeekendBatch } from '@/types/communio';

interface RoleDashboardHeroProps {
  /** Role- or pillar-specific Mission & Pulse slot (desktop lg:col-span-7). */
  leftSlot?: ReactNode;
  /** Alternative shorthand for leftSlot. */
  children?: ReactNode;
  /** Optional explicit profile override; defaults to current claimed profile in store. */
  profile?: CommunityProfile | null;
  /** Optional explicit original Weekend override; defaults to user's Original Weekend. */
  originalWeekend?: WeekendBatch | null;
  /** Optional explicit upcoming Weekend override for the Sustain the Next Weekend card. */
  sustainWeekend?: WeekendBatch | null;
  /** Show the universal "Sustain the Next Weekend" card directly below the hero grid (default true). */
  showSustainWeekend?: boolean;
  /** Optional custom handler when the Original Weekend Banner is clicked. */
  onOpenWeekendDetail?: (weekendId: string) => void;
  /** Optional accessible section label. */
  ariaLabel?: string;
}

/**
 * Shared <RoleDashboardHero /> layout wrapper used across every role and pillar landing view:
 * 1. Top Row: Original Weekend Banner (Batch #, Date, Venue + [ Edit My Profile ] link)
 * 2. Two-Column Hero Grid (lg:grid-cols-12 gap-6):
 *    - Left Column (lg:col-span-7): Role/Pillar Mission & Pulse content
 *    - Right Column (lg:col-span-5): Fixed 10/10 Daily Dialogue Question Generator
 * 3. Universal "Sustain the Next Weekend" Card (Prayer Vigil, 1:1 Prayer Couple, Sunday Salubong)
 */
export function RoleDashboardHero({
  leftSlot,
  children,
  profile: profileOverride,
  originalWeekend: weekendOverride,
  sustainWeekend,
  showSustainWeekend = true,
  onOpenWeekendDetail,
  ariaLabel = 'Role Dashboard Hero',
}: RoleDashboardHeroProps) {
  const { firebaseUser } = useFirebaseAuth();
  const weekends = useCommunioStore((s) => s.weekends);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const activeRole = useCommunioStore((s) => s.activeRole);

  const [detailWeekendId, setDetailWeekendId] = useState<string | null>(null);

  const canEditWeekend =
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest' ||
    activeRole === 'pillar_weekend';

  const myProfile = useMemo(() => {
    if (profileOverride !== undefined) return profileOverride;
    if (claimedProfileId) {
      const found = communityProfiles.find((p) => p.id === claimedProfileId);
      if (found) return found;
    }
    if (firebaseUser?.email) {
      const lower = firebaseUser.email.toLowerCase();
      const byEmail = communityProfiles.find(
        (p) =>
          p.husbandEmail?.toLowerCase() === lower ||
          p.wifeEmail?.toLowerCase() === lower ||
          p.clergyEmail?.toLowerCase() === lower ||
          p.survivingSpouseEmail?.toLowerCase() === lower
      );
      if (byEmail) return byEmail;
    }
    if (activeRole === 'zet_priest') {
      const priestProfile = communityProfiles.find(
        (p) => p.entityType === 'clergy_religious'
      );
      if (priestProfile) return priestProfile;
    }
    return communityProfiles[0] ?? null;
  }, [profileOverride, claimedProfileId, communityProfiles, firebaseUser, activeRole]);

  const myOriginalWeekend = useMemo(() => {
    if (weekendOverride !== undefined) return weekendOverride;
    const allKnown = [
      ...weekends,
      ...SEED_WEEKENDS.filter((sw) => !weekends.some((w) => w.id === sw.id)),
    ];
    if (myProfile?.id === 'cp-master-zet') {
      const mar19 = allKnown.find((w) => w.id === 'wknd-mar-19');
      if (mar19) return mar19;
    }
    if (myProfile?.batchNumber) {
      const byBatch = allKnown.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    return (
      allKnown.find((w) => w.id === 'wknd-mar-19') ??
      allKnown.find((w) => w.status === 'completed') ??
      allKnown[0] ??
      null
    );
  }, [weekendOverride, weekends, myProfile]);

  const handleOpenBannerWeekend = (weekendId: string) => {
    if (onOpenWeekendDetail) {
      onOpenWeekendDetail(weekendId);
      return;
    }
    setDetailWeekendId(weekendId);
  };

  return (
    <section aria-label={ariaLabel} className="@container min-w-0 space-y-4 sm:space-y-5">
      {/* Universal 2-Column Hero Grid (Container-aware: 1 col on mobile/tablet/narrow sidebar, 7/5 split >= 880px) */}
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 @[880px]:grid-cols-12">
        <div className="flex min-w-0 flex-col gap-4 @[880px]:col-span-7">
          {myOriginalWeekend && (
            <OriginalWeekendBanner
              originalWeekend={myOriginalWeekend}
              profile={myProfile}
              onOpenWeekendDetail={handleOpenBannerWeekend}
            />
          )}
          <div className="min-w-0 space-y-4">{leftSlot ?? children}</div>
        </div>
        <div className="min-w-0 @[880px]:col-span-5">
          <DailyDialogueGeneratorCard myProfile={myProfile} />
        </div>
      </div>

      {/* Zone 3: Universal "Sustain the Next Weekend" Card (All Roles) */}
      {showSustainWeekend && (
        <SustainWeekendCard profile={myProfile} weekendOverride={sustainWeekend} />
      )}

      {/* Internal Original Weekend Detail Modal (when no custom handler supplied) */}
      {!onOpenWeekendDetail && (
        <WeekendDetailModal
          weekendId={detailWeekendId}
          canEdit={canEditWeekend}
          onClose={() => setDetailWeekendId(null)}
        />
      )}
    </section>
  );
}
