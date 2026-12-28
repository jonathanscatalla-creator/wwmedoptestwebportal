'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { CalendarDays, Plus } from 'lucide-react';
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
  /** Hide duplicate Countdown & Confirmed Sign-Ups header pills inside SustainWeekendCard. */
  hideSustainSummaryHeader?: boolean;
  /** Render SustainWeekendCard with the 2px pop-up border + top-right expand cue. */
  sustainBorderedWidget?: boolean;
  /** Optional extra className for the 2-column Hero grid (e.g., `p1-hero-grid` for 4-mode layout). */
  heroGridClassName?: string;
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
  hideSustainSummaryHeader = false,
  sustainBorderedWidget = false,
  heroGridClassName,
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
    if (myProfile?.batchNumber) {
      const byBatch = allKnown.find((w) => w.batchNumber === myProfile.batchNumber);
      if (byBatch) return byBatch;
    }
    return (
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
    <section aria-label={ariaLabel} className="min-w-0 space-y-4 sm:space-y-5">
      {/* Top Full-Width Original Weekend Banner (or Clean Empty State when no Weekends exist yet) */}
      {myOriginalWeekend ? (
        <OriginalWeekendBanner
          originalWeekend={myOriginalWeekend}
          profile={myProfile}
          onOpenWeekendDetail={handleOpenBannerWeekend}
        />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200/80 bg-white px-4 py-3.5 shadow-2xs">
          <div className="flex min-w-0 items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#CB333B]/10 text-[#CB333B]">
              <CalendarDays className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-heading text-sm font-semibold text-[#1A1C1E]">
                No upcoming Weekend scheduled yet
              </p>
              <p className="text-xs text-[#53565A]/80">
                Create your first Marriage Encounter Weekend batch to begin scheduling teams and welcoming couples.
              </p>
            </div>
          </div>
          {canEditWeekend && (
            <Link
              href="/weekend/new"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#b02a31]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Weekend</span>
            </Link>
          )}
        </div>
      )}

      {/* Universal 2-Column Hero Grid (1 col on mobile/tablet portrait, 45/55 on tablet landscape via p1-hero-grid, 7/5 on desktop) */}
      <div
        className={
          heroGridClassName
            ? `grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-12 lg:gap-6 ${heroGridClassName}`
            : 'grid grid-cols-1 items-start gap-4 sm:gap-6 xl:grid-cols-12'
        }
      >
        <div
          className={
            heroGridClassName
              ? 'flex min-w-0 flex-col gap-4 lg:col-span-7'
              : 'flex min-w-0 flex-col gap-4 xl:col-span-7'
          }
        >
          <div className="min-w-0 space-y-4">{leftSlot ?? children}</div>
        </div>
        <div className={heroGridClassName ? 'min-w-0 lg:col-span-5' : 'min-w-0 xl:col-span-5'}>
          <DailyDialogueGeneratorCard myProfile={myProfile} />
        </div>
      </div>

      {/* Zone 3: Universal "Sustain the Next Weekend" Card (All Roles) */}
      {showSustainWeekend && (
        <SustainWeekendCard
          profile={myProfile}
          weekendOverride={sustainWeekend}
          hideSummaryHeader={hideSustainSummaryHeader}
          borderedWidget={sustainBorderedWidget}
        />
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
