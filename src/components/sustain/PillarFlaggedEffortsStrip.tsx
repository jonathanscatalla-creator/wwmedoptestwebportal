'use client';

import { useMemo, useState } from 'react';
import {
  Car,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  EyeOff,
  Flame,
  Gift,
  HeartHandshake,
  Lock,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/primitives';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import {
  ReceiptCountPill,
  SingleModalReceiptViewerPane,
} from '@/components/structure/FinanceReceiptVaultUI';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  buildHydratedVigilGrid,
  confirmWeekendGiftInFirestore,
  filterWeekendGiftsForRole,
} from '@/lib/sustain-weekend-sync';
import { formatPHP, formatWeekendName, getNextUpcomingWeekend } from '@/lib/utils';
import type { UserRole, WeekendGift, WeekendLogisticsOfferType } from '@/types/communio';

interface PillarFlaggedEffortsStripProps {
  pillar: 'pillar_weekend' | 'pillar_community' | 'pillar_structure_finance' | 'zet';
  weekendId?: string;
}

const LOGISTICS_LABELS: Record<WeekendLogisticsOfferType, string> = {
  ride_to_venue: 'Ride to Venue',
  ride_home: 'Ride Home',
  ride_both: 'Round-Trip Ride',
  childcare_homecare: 'Home / Childcare Support',
};

const STRIP_META: Record<
  PillarFlaggedEffortsStripProps['pillar'],
  {
    eyebrow: string;
    heading: string;
    subtitle: string;
    accentBorder: string;
  }
> = {
  pillar_weekend: {
    eyebrow: 'flagged weekend support · pillar 1',
    heading: 'newly flagged sustaining efforts for this weekend',
    subtitle:
      'Referrals, open Prayer Vigil hours, 1:1 Prayer Couples, Clear the Way rides/home care, and confirmed support flagged to Pillar 1.',
    accentBorder: 'border-[#CB333B]/25',
  },
  pillar_community: {
    eyebrow: 'flagged community accompaniment · pillar 3',
    heading: 'newly flagged sustaining efforts for our community',
    subtitle:
      'Inviting momentum, Prayer Vigil coverage, 1:1 Prayer Couples, rides & home care, and Sunday Salubong RSVPs flagged to Pillar 3.',
    accentBorder: 'border-[#007a82]/25',
  },
  pillar_structure_finance: {
    eyebrow: 'flagged financial stewardship · pillar 4 finance',
    heading: 'weekend sponsorships & confirmed anonymous line items',
    subtitle:
      'Named Weekend gifts awaiting confirmation plus ZET-confirmed unattributed anonymous summaries (donor identities remain strictly confidential with ZET).',
    accentBorder: 'border-emerald-300',
  },
  zet: {
    eyebrow: 'zet shepherd inbox · strict confidentiality',
    heading: 'flagged sustaining efforts & zet-only anonymous gifts',
    subtitle:
      'Review and confirm confidential anonymous gifts (visible strictly to ZET only) alongside an overview of community accompaniment.',
    accentBorder: 'border-[#F0B323]/70',
  },
};

export function PillarFlaggedEffortsStrip({
  pillar,
  weekendId,
}: PillarFlaggedEffortsStripProps) {
  const { firebaseUser } = useFirebaseAuth();

  const weekends = useCommunioStore((s) => s.weekends);
  const candidateReferrals = useCommunioStore((s) => s.candidateReferrals);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const salubongRsvps = useCommunioStore((s) => s.salubongRsvps);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const weekendLogisticsOffers = useCommunioStore((s) => s.weekendLogisticsOffers);
  const weekendRideNeeds = useCommunioStore((s) => s.weekendRideNeeds);
  const weekendGifts = useCommunioStore((s) => s.weekendGifts);
  const weekendAnonymousGiftSummaries = useCommunioStore(
    (s) => s.weekendAnonymousGiftSummaries
  );
  const matchLogisticsOffer = useCommunioStore((s) => s.matchLogisticsOffer);
  const confirmWeekendGift = useCommunioStore((s) => s.confirmWeekendGift);

  const [expanded, setExpanded] = useState(pillar === 'zet' || pillar === 'pillar_structure_finance');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [stripModalOpen, setStripModalOpen] = useState(false);
  const [openedProofFromInline, setOpenedProofFromInline] = useState(false);
  const [viewingGiftProof, setViewingGiftProof] = useState<WeekendGift | null>(null);

  const activeWeekend = useMemo(() => {
    if (weekendId) {
      const explicit = weekends.find((w) => w.id === weekendId);
      if (explicit) return explicit;
    }
    return getNextUpcomingWeekend(weekends) ?? weekends[0] ?? null;
  }, [weekends, weekendId]);

  const roleForGiftFilter: UserRole =
    pillar === 'zet'
      ? 'zet_couple'
      : pillar === 'pillar_structure_finance'
        ? 'pillar_structure_finance'
        : pillar === 'pillar_weekend'
          ? 'pillar_weekend'
          : 'pillar_community';

  const scopedData = useMemo(() => {
    if (!activeWeekend) return null;
    const wId = activeWeekend.id;

    const referrals = (candidateReferrals ?? []).filter(
      (r) => !r.targetWeekendId || r.targetWeekendId === wId
    );
    const pendingReferrals = referrals.filter((r) => r.status === 'submitted_to_pillar_1');

    const vigilHours = buildHydratedVigilGrid(wId, prayerVigilSlots);
    const openVigilHours = vigilHours.filter((h) => !h.isCovered).length;

    const offersForWeekend = (prayerCoupleOffers ?? []).filter((o) => o.weekendId === wId);
    const unmatchedPrayerCouples = offersForWeekend.filter((o) => !o.matchedCandidateId);
    const welcomeCallsPending = offersForWeekend.filter(
      (o) => Boolean(o.matchedCandidateId) && !o.postWeekendCallDone
    );

    const logisticsOffers = (weekendLogisticsOffers ?? []).filter((o) => o.weekendId === wId);
    const openLogisticsOffers = logisticsOffers.filter((o) => !o.matchedCandidateId);
    const openRideNeeds = (weekendRideNeeds ?? []).filter(
      (n) => n.weekendId === wId && !n.fulfilledByOfferId
    );

    const salubongNames = new Set<string>();
    for (const r of sundayCommunityRsvps) {
      if (r.weekendId === wId && r.attendingSalubong) {
        salubongNames.add(r.coupleOrMemberName.trim().toLowerCase());
      }
    }
    for (const r of salubongRsvps ?? []) {
      if (r.weekendId === wId && r.attending) {
        salubongNames.add(r.displayName.trim().toLowerCase());
      }
    }

    // Strict role-based gift isolation via filterWeekendGiftsForRole
    const visibleGifts = filterWeekendGiftsForRole(
      (weekendGifts ?? []).filter((g) => g.weekendId === wId),
      roleForGiftFilter
    );
    const namedGifts = visibleGifts.filter((g) => !g.isAnonymous);
    const pendingNamedGifts = namedGifts.filter((g) => g.status === 'pledged');

    // Anonymous gifts ONLY exist in visibleGifts when pillar === 'zet'
    const anonymousGiftsForZet =
      pillar === 'zet' ? visibleGifts.filter((g) => g.isAnonymous) : [];
    const pendingAnonymousForZet = anonymousGiftsForZet.filter((g) => g.status === 'pledged');

    // Unattributed ZET-confirmed anonymous gift summaries (safe for Finance, Pillar 1, & ZET — never Pillar 3)
    const anonymousSummaries =
      pillar === 'pillar_community'
        ? []
        : (weekendAnonymousGiftSummaries ?? []).filter((s) => s.weekendId === wId);

    return {
      referrals,
      pendingReferrals,
      openVigilHours,
      offersForWeekend,
      unmatchedPrayerCouples,
      welcomeCallsPending,
      logisticsOffers,
      openLogisticsOffers,
      openRideNeeds,
      salubongCount: salubongNames.size,
      namedGifts,
      pendingNamedGifts,
      anonymousGiftsForZet,
      pendingAnonymousForZet,
      anonymousSummaries,
    };
  }, [
    activeWeekend,
    candidateReferrals,
    prayerVigilSlots,
    prayerCoupleOffers,
    weekendLogisticsOffers,
    weekendRideNeeds,
    sundayCommunityRsvps,
    salubongRsvps,
    weekendGifts,
    weekendAnonymousGiftSummaries,
    roleForGiftFilter,
    pillar,
  ]);

  if (!activeWeekend || !scopedData) return null;

  const meta = STRIP_META[pillar];
  const weekendLabel = `${formatWeekendName(activeWeekend.startDate)} Weekend`;

  const handleConfirmGift = async (giftId: string, isAnonymous: boolean) => {
    const gift = (weekendGifts ?? []).find((g) => g.id === giftId);
    const summary = confirmWeekendGift(giftId);
    if (gift && firebaseUser?.emailVerified) {
      try {
        await confirmWeekendGiftInFirestore(activeWeekend, gift, firebaseUser.uid);
      } catch {
        // Optimistic store state preserved
      }
    }
    setStatusNotice(
      isAnonymous && summary
        ? `Confirmed anonymously! An unattributed line item ("${summary.summaryLabel}") is now visible to Pillar 4 Finance & Pillar 1 without any donor identity.`
        : 'Gift receipt confirmed and logged for Weekend stewardship.'
    );
  };

  const handleQuickMatchLogistics = (offerId: string) => {
    const openNeed = scopedData.openRideNeeds[0];
    matchLogisticsOffer(offerId, openNeed ? `need-${openNeed.id}` : 'coordinated-by-pillar1', openNeed?.id);
    setStatusNotice(
      'Clear the Way offer marked as coordinated. Pillar 1 may share exact pickup details privately.'
    );
  };

  const openGiftProof = (gift: WeekendGift, fromInline: boolean) => {
    setViewingGiftProof(gift);
    setOpenedProofFromInline(fromInline);
    setStripModalOpen(true);
  };

  const handleBackFromProof = () => {
    setViewingGiftProof(null);
    if (openedProofFromInline) {
      setStripModalOpen(false);
      setOpenedProofFromInline(false);
    }
  };

  return (
    <AdaptiveWidgetCard
      title={meta.heading}
      category={`${meta.eyebrow} · ${weekendLabel.toLowerCase()}`}
      subtitle={meta.subtitle}
      icon={<Sparkles className="h-5 w-5" />}
      iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
      accent="gold"
      open={stripModalOpen}
      onOpenChange={(next) => {
        setStripModalOpen(next);
        if (!next) {
          setViewingGiftProof(null);
          setOpenedProofFromInline(false);
        }
      }}
      detailView={
        viewingGiftProof?.proofAttachment ? (
          <SingleModalReceiptViewerPane
            attachments={[viewingGiftProof.proofAttachment]}
            canManage={false}
            privacyBadgeText={
              viewingGiftProof.isAnonymous
                ? 'Strict ZET-Only Anonymous Gift Proof · Hidden from Pillar 4 Finance'
                : 'Protected Gift Proof · Visible to Pillar 4 Finance & ZET'
            }
          />
        ) : undefined
      }
      detailTitle={
        viewingGiftProof
          ? `Proof of Transfer · ${viewingGiftProof.amountOrScope}`
          : undefined
      }
      detailSubtitle={
        viewingGiftProof
          ? viewingGiftProof.isAnonymous
            ? 'Confidential ZET-only gift attachment (never exposed to Finance or other pillars)'
            : `Named gift by ${viewingGiftProof.donorDisplayName}`
          : undefined
      }
      backLabel={openedProofFromInline ? 'Back' : 'Back to Flagged Efforts'}
      onBackToList={handleBackFromProof}
      metrics={[
        { value: scopedData.pendingReferrals.length, label: 'Referrals', tone: 'red' },
        { value: scopedData.openVigilHours, label: 'Open Vigil Hrs', tone: 'gold' },
      ]}
      modalMaxWidthClass="sm:max-w-3xl"
      inlineClassName={`border ${meta.accentBorder} shadow-none`}
    >
    {({ isInModal }) => (
    <section
      aria-label={meta.heading}
      className="p-4 sm:p-5 space-y-3"
    >
      {/* Compact Header + Expand Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <p className="text-[11px] font-semibold lowercase text-[#CB333B]">
            {meta.eyebrow} · {weekendLabel.toLowerCase()}
          </p>
          <h2 className="font-heading text-base font-medium lowercase text-[#53565A]">
            {meta.heading}
          </h2>
          <p className="text-xs text-[#53565A]/75">{meta.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-3 py-1.5 text-xs font-semibold text-[#53565A] transition-colors hover:border-[#CB333B]/40 hover:bg-white"
        >
          {expanded ? (
            <>
              Hide Details
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Review Flagged Items
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {/* Live Metric Chips Scoped Strictly to Each Pillar */}
      <div className="flex flex-wrap items-center gap-2 text-xs tabular-nums">
        {(pillar === 'pillar_weekend' || pillar === 'pillar_community' || pillar === 'zet') && (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 py-1 text-[#53565A]">
              <UserPlus className="h-3.5 w-3.5 text-[#CB333B]" />
              <strong>{scopedData.pendingReferrals.length}</strong> new referrals
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 py-1 text-[#53565A]">
              <Flame className="h-3.5 w-3.5 text-[#D49A14]" />
              <strong>{scopedData.openVigilHours}</strong> open vigil hrs
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 py-1 text-[#53565A]">
              <HeartHandshake className="h-3.5 w-3.5 text-[#CB333B]" />
              {pillar === 'pillar_community' ? (
                <>
                  <strong>{scopedData.welcomeCallsPending.length}</strong> welcome calls pending
                </>
              ) : (
                <>
                  <strong>{scopedData.unmatchedPrayerCouples.length}</strong> unmatched prayer couples
                </>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 py-1 text-[#53565A]">
              <Car className="h-3.5 w-3.5 text-[#007a82]" />
              <strong>{scopedData.logisticsOffers.length}</strong> ride / home care offers
            </span>
          </>
        )}

        {(pillar === 'pillar_community' || pillar === 'zet') && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAFAF8] px-2.5 py-1 text-[#53565A]">
            <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
            <strong>{scopedData.salubongCount}</strong> Salubong RSVPs
          </span>
        )}

        {(pillar === 'pillar_weekend' || pillar === 'pillar_structure_finance' || pillar === 'zet') && (
          <>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/55 px-2.5 py-1 text-emerald-900">
              <Gift className="h-3.5 w-3.5 text-emerald-700" />
              <strong>{scopedData.namedGifts.length}</strong> named{' '}
              {scopedData.namedGifts.length === 1 ? 'gift' : 'gifts'}
              {scopedData.pendingNamedGifts.length > 0
                ? ` (${scopedData.pendingNamedGifts.length} pledged)`
                : ''}
            </span>
            {scopedData.anonymousSummaries.length > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-[#FFFDF4] px-2.5 py-1 text-[#A6780D]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#D49A14]" />
                <strong>{scopedData.anonymousSummaries.length}</strong> confirmed anonymous line{' '}
                {scopedData.anonymousSummaries.length === 1 ? 'item' : 'items'}
              </span>
            )}
          </>
        )}

        {pillar === 'zet' && (
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F0B323] bg-[#FFFDF4] px-2.5 py-1 font-semibold text-[#A6780D]">
            <Lock className="h-3.5 w-3.5 text-[#D49A14]" />
            <strong>{scopedData.pendingAnonymousForZet.length}</strong> ZET-only anonymous{' '}
            {scopedData.pendingAnonymousForZet.length === 1 ? 'gift' : 'gifts'} awaiting confirmation
          </span>
        )}
      </div>

      {statusNotice && (
        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2.5 text-xs text-emerald-900">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <p>{statusNotice}</p>
        </div>
      )}

      {/* Expandable Pillar-Specific Drawer */}
      {expanded && (
        <div className="space-y-4 border-t border-gray-100 pt-4">
          {/* ZET-ONLY CONFIDENTIAL ANONYMOUS GIFTS INBOX (strictly rendered only for pillar === 'zet') */}
          {pillar === 'zet' && (
            <div className="rounded-xl border border-[#F0B323]/75 bg-[#FFFDF4] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 font-heading text-xs font-semibold uppercase tracking-wide text-[#A6780D]">
                  <EyeOff className="h-4 w-4 text-[#D49A14]" />
                  Strictly ZET-Only Anonymous Gifts Inbox ({scopedData.anonymousGiftsForZet.length})
                </p>
                <span className="text-[11px] font-medium text-[#53565A]/80">
                  Hidden from Pillar 1, Pillar 3, &amp; Pillar 4 Finance
                </span>
              </div>

              {scopedData.anonymousGiftsForZet.length === 0 ? (
                <p className="text-xs text-[#53565A]/75">
                  No anonymous Weekend gifts pledged for this batch right now.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {scopedData.anonymousGiftsForZet.map((gift) => (
                    <div
                      key={gift.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-[#53565A]">
                          {gift.amountOrScope}
                          {gift.estimatedAmountPhp ? ` · ${formatPHP(gift.estimatedAmountPhp)}` : ''}
                        </p>
                        <p className="text-[11px] text-[#53565A]/85">
                          <span className="font-semibold text-[#A6780D]">Confidential Donor (ZET Only):</span>{' '}
                          {gift.donorDisplayName}
                        </p>
                        {gift.notes && (
                          <p className="text-[11px] text-[#53565A]/70">{gift.notes}</p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {gift.proofAttachment && (
                          <ReceiptCountPill
                            count={1}
                            label="Proof"
                            compact
                            onClick={() => openGiftProof(gift, !isInModal)}
                          />
                        )}
                        {gift.status === 'confirmed' ? (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Confirmed · Unattributed Line Published
                          </span>
                        ) : (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => void handleConfirmGift(gift.id, true)}
                            className="min-h-[38px] text-[11px]"
                          >
                            Confirm &amp; Publish Unattributed Line Item
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* NAMED GIFTS + ZET-CONFIRMED UNATTRIBUTED ANONYMOUS SUMMARIES (Finance, Pillar 1, ZET) */}
          {(pillar === 'pillar_structure_finance' ||
            pillar === 'pillar_weekend' ||
            pillar === 'zet') && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-[#53565A]">
                  Named Weekend Gifts ({scopedData.namedGifts.length})
                </p>
                {scopedData.namedGifts.length === 0 ? (
                  <p className="text-xs text-[#53565A]/70">
                    No named Weekend gifts pledged for this batch yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {scopedData.namedGifts.map((gift) => (
                      <div
                        key={gift.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-[#53565A]">{gift.donorDisplayName}</p>
                          <p className="text-[11px] text-[#53565A]/80">
                            {gift.amountOrScope}
                            {gift.estimatedAmountPhp ? ` · ${formatPHP(gift.estimatedAmountPhp)}` : ''}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {gift.proofAttachment &&
                            (pillar === 'pillar_structure_finance' || pillar === 'zet') && (
                              <ReceiptCountPill
                                count={1}
                                label="Proof"
                                compact
                                onClick={() => openGiftProof(gift, !isInModal)}
                              />
                            )}
                          {gift.status === 'confirmed' ? (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Confirmed ✓
                            </span>
                          ) : pillar === 'pillar_structure_finance' || pillar === 'zet' ? (
                            <button
                              type="button"
                              onClick={() => void handleConfirmGift(gift.id, false)}
                              className="min-h-[38px] cursor-pointer rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100"
                            >
                              Confirm Receipt
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#53565A]/70">Pledged</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[#53565A]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#007a82]" />
                  ZET-Confirmed Anonymous Line Items ({scopedData.anonymousSummaries.length})
                </p>
                {scopedData.anonymousSummaries.length === 0 ? (
                  <p className="text-xs text-[#53565A]/70">
                    Once ZET confirms any anonymous gift, an unattributed line item appears here so
                    Weekend finances stay balanced without revealing donor names.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {scopedData.anonymousSummaries.map((summary) => (
                      <div
                        key={summary.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200/70 bg-white px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-[#53565A]">{summary.summaryLabel}</p>
                          <p className="text-[11px] text-[#53565A]/70">
                            Confirmed by ZET · Donor identity strictly private
                          </p>
                        </div>
                        {summary.estimatedAmountPhp ? (
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {formatPHP(summary.estimatedAmountPhp)}
                          </span>
                        ) : null}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* CLEAR THE WAY OFFERS & PASS ON THE LIGHT REFERRALS (Pillar 1, Pillar 3, ZET) */}
          {(pillar === 'pillar_weekend' || pillar === 'pillar_community' || pillar === 'zet') && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-[#53565A]">
                  Clear the Way — Rides &amp; Home Care ({scopedData.logisticsOffers.length})
                </p>
                {scopedData.logisticsOffers.length === 0 ? (
                  <p className="text-xs text-[#53565A]/70">
                    No ride or home/childcare offers logged for this batch yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {scopedData.logisticsOffers.map((offer) => (
                      <div
                        key={offer.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-[#53565A]">
                            {offer.displayName} · {offer.generalArea}
                          </p>
                          <p className="text-[11px] text-[#53565A]/80">
                            {LOGISTICS_LABELS[offer.offerType]}
                            {offer.offerType !== 'childcare_homecare' && offer.seats > 0
                              ? ` · ${offer.seats} seats`
                              : ''}
                          </p>
                        </div>
                        {offer.matchedCandidateId ? (
                          <span className="text-[11px] font-semibold text-emerald-700">
                            Coordinated ✓
                          </span>
                        ) : pillar === 'pillar_weekend' ? (
                          <button
                            type="button"
                            onClick={() => handleQuickMatchLogistics(offer.id)}
                            className="cursor-pointer rounded-lg border border-[#007a82]/35 bg-[#F4FAFA] px-2.5 py-1 text-[11px] font-semibold text-[#007a82] hover:bg-[#E5F4F5]"
                          >
                            Mark Matched
                          </button>
                        ) : (
                          <span className="text-[11px] text-[#53565A]/70">Available</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5 space-y-2">
                <p className="text-xs font-semibold text-[#53565A]">
                  Pass on the Light — Community Invitations ({scopedData.referrals.length})
                </p>
                {scopedData.referrals.length === 0 ? (
                  <p className="text-xs text-[#53565A]/70">
                    No new candidate invitations submitted yet for this batch.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {scopedData.referrals.slice(0, 5).map((ref) => {
                      const prospectLabel =
                        ref.prospectType === 'couple'
                          ? `${ref.husbandName ?? ''} & ${ref.wifeName ?? ''}`
                          : ref.clergyName ?? 'Priest / Religious';
                      return (
                        <div
                          key={ref.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-100 bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#53565A]">{prospectLabel}</p>
                            <p className="text-[11px] text-[#53565A]/75">
                              Invited by {ref.referringName}
                            </p>
                          </div>
                          <span className="text-[11px] font-medium text-[#007a82]">
                            {ref.status === 'registered'
                              ? 'Registered ✓'
                              : ref.status === 'contacted'
                                ? 'Contacted'
                                : 'New Invitation'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
    )}
    </AdaptiveWidgetCard>
  );
}
