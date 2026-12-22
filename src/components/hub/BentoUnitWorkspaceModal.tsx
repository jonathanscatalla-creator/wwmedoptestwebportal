'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ExternalLink,
  MapPin,
} from 'lucide-react';
import { UniversalCardModal } from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import { formatPHP, formatWeekendDateRange, formatWeekendName } from '@/lib/utils';
import { resolveWeekendVenueMapsUrl } from '@/lib/venues';
import { canAccessConfidentialVault } from '@/lib/rbac';
import { Pillar1Modals, type Pillar1ModalKey } from '@/components/weekend/Pillar1Modals';
import { Pillar2Modals, type Pillar2ModalKey } from '@/components/teams/Pillar2Modals';
import { Pillar3Modals, type Pillar3ModalKey } from '@/components/community/Pillar3Modals';
import { Pillar4Modals, type Pillar4ModalKey } from '@/components/structure/Pillar4Modals';
import { DailyDialogueGeneratorCard } from '@/components/portal/DailyDialogueGeneratorCard';
import type { WeekendBatch } from '@/types/communio';

export type BentoWorkspaceModalKey =
  | Pillar1ModalKey
  | Pillar2ModalKey
  | Pillar3ModalKey
  | Pillar4ModalKey
  | 'pillar3_daily_dialogue'
  // ZET 2x2 Pillar Overview Modals + Upcoming Weekend
  | 'zet_pillar_1'
  | 'zet_pillar_2'
  | 'zet_pillar_3'
  | 'zet_pillar_4'
  | 'zet_upcoming_weekend'
  // Pillar 1–4 legacy aliases routed directly to Pillar1Modals..Pillar4Modals
  | 'p1_candidates'
  | 'p1_presenting_team'
  | 'p1_prayer_couples'
  | 'p1_calendar'
  | 'p1_staging'
  | 'p2_pre_teams'
  | 'p2_workshopping'
  | 'p2_heartbeat'
  | 'p2_library'
  | 'p2_roster'
  | 'p3_love_circles'
  | 'p3_bridging'
  | 'p3_pastoral_care'
  | 'p3_roster_photos'
  | 'p3_community_pulse'
  | 'p4_secretariat_claims'
  | 'p4_governance_care'
  | 'p4_audit_retention'
  | 'p4_finance_ledger'
  | 'p4_ledger_claims_overview'
  // Non-board read-only community overview (strictly ZERO financial data)
  | 'member_upcoming_weekend';

type LocalModalKey =
  | 'zet_pillar_1'
  | 'zet_pillar_2'
  | 'zet_pillar_3'
  | 'zet_pillar_4'
  | 'pillar3_daily_dialogue'
  | 'member_upcoming_weekend';

function resolvePillar1ModalKey(key: BentoWorkspaceModalKey): Pillar1ModalKey | null {
  if (key === 'pillar1_candidates_roster' || key === 'p1_candidates') {
    return 'pillar1_candidates_roster';
  }
  if (key === 'pillar1_presenting_team' || key === 'p1_presenting_team') {
    return 'pillar1_presenting_team';
  }
  if (key === 'pillar1_prayer_couples' || key === 'p1_prayer_couples') {
    return 'pillar1_prayer_couples';
  }
  if (
    key === 'pillar1_weekend_staging' ||
    key === 'p1_calendar' ||
    key === 'p1_staging' ||
    key === 'zet_upcoming_weekend'
  ) {
    return 'pillar1_weekend_staging';
  }
  return null;
}

function resolvePillar2ModalKey(key: BentoWorkspaceModalKey): Pillar2ModalKey | null {
  if (key === 'pillar2_awakening_hearts' || key === 'p2_pre_teams') {
    return 'pillar2_awakening_hearts';
  }
  if (key === 'pillar2_shaping_hearts' || key === 'p2_workshopping') {
    return 'pillar2_shaping_hearts';
  }
  if (key === 'pillar2_team_heartbeat' || key === 'p2_heartbeat' || key === 'p2_roster') {
    return 'pillar2_team_heartbeat';
  }
  if (key === 'pillar2_heart_of_the_weekend' || key === 'p2_library') {
    return 'pillar2_heart_of_the_weekend';
  }
  return null;
}

function resolvePillar3ModalKey(key: BentoWorkspaceModalKey): Pillar3ModalKey | null {
  if (key === 'pillar3_sharing_the_light' || key === 'p3_love_circles') {
    return 'pillar3_sharing_the_light';
  }
  if (key === 'pillar3_kindling_the_flame' || key === 'p3_bridging') {
    return 'pillar3_kindling_the_flame';
  }
  if (
    key === 'pillar3_warmth_of_community' ||
    key === 'p3_pastoral_care' ||
    key === 'p3_community_pulse'
  ) {
    return 'pillar3_warmth_of_community';
  }
  if (key === 'pillar3_living_memory' || key === 'p3_roster_photos') {
    return 'pillar3_living_memory';
  }
  return null;
}

function resolvePillar4ModalKey(key: BentoWorkspaceModalKey): Pillar4ModalKey | null {
  if (
    key === 'pillar4_faithful_stewardship' ||
    key === 'p4_finance_ledger' ||
    key === 'p4_ledger_claims_overview'
  ) {
    return 'pillar4_faithful_stewardship';
  }
  if (key === 'pillar4_quiet_service' || key === 'p4_secretariat_claims') {
    return 'pillar4_quiet_service';
  }
  if (key === 'pillar4_sacred_trust' || key === 'p4_governance_care') {
    return 'pillar4_sacred_trust';
  }
  if (key === 'pillar4_living_record' || key === 'p4_audit_retention') {
    return 'pillar4_living_record';
  }
  return null;
}

interface BentoUnitWorkspaceModalProps {
  modalKey: BentoWorkspaceModalKey | null;
  onClose: () => void;
  onSwitchModal?: (nextKey: BentoWorkspaceModalKey) => void;
  nextWeekend: WeekendBatch | null;
  onOpenCalendarModal: () => void;
  onOpenWeekendDetail: (weekendId: string) => void;
}

const MODAL_META: Record<
  LocalModalKey,
  {
    title: string;
    category: string;
    subtitle: string;
    href: string;
    ctaLabel: string;
  }
> = {
  zet_pillar_1: {
    title: 'pillar 1 — the encounter',
    category: 'ZET Governance · Direct Oversight',
    subtitle: 'Weekend Experience & Registration: candidates, presenting team, prayer couples, and staging.',
    href: '/weekend',
    ctaLabel: 'Open The Encounter Workspace',
  },
  zet_pillar_2: {
    title: 'pillar 2 — commissioning',
    category: 'ZET Governance · Direct Oversight',
    subtitle: 'Presenting Teams & Formation: discerning the call, workshopping, team heartbeat, and AO2019 outlines.',
    href: '/teams',
    ctaLabel: 'Open Commissioning Workspace',
  },
  zet_pillar_3: {
    title: 'pillar 3 — hearts burning',
    category: 'ZET Governance · Direct Oversight',
    subtitle: 'Love Circles, 4th-Night bridging, pastoral care, and Living Memory directory & photo archives.',
    href: '/community',
    ctaLabel: 'Open Hearts Burning Workspace',
  },
  zet_pillar_4: {
    title: 'pillar 4 — faithful stewardship',
    category: 'ZET Governance · Direct Oversight',
    subtitle: 'Entrusted resources, accountable leadership, safe & sound compliance, and living record.',
    href: '/structure',
    ctaLabel: 'Open Faithful Stewardship Workspace',
  },
  pillar3_daily_dialogue: {
    title: 'daily 10/10 dialogue',
    category: 'Pillar 3 · Hearts Burning',
    subtitle: '365-Day Feast prompt, 90-Day Journey, dialect switcher, and 10/10 timer.',
    href: '/dialogue',
    ctaLabel: 'Open Full 10/10 Sacred Space',
  },
  member_upcoming_weekend: {
    title: 'upcoming weekend',
    category: 'WWME Diocese of Parañaque · Community Snapshot',
    subtitle: 'Pray for, accompany, and welcome our next Original Marriage Encounter Weekend.',
    href: '/scheduler',
    ctaLabel: 'Open Diocesan Calendar',
  },
};

/**
 * Outer shell: returns `null` or delegates to `Pillar1Modals..Pillar4Modals` BEFORE
 * mounting any Zustand selectors, preventing Hub re-renders when no modal is open (L-3).
 */
export function BentoUnitWorkspaceModal({
  modalKey,
  onClose,
  onSwitchModal,
  nextWeekend,
  onOpenCalendarModal,
  onOpenWeekendDetail,
}: BentoUnitWorkspaceModalProps) {
  if (!modalKey) return null;

  const resolvedP1Key = resolvePillar1ModalKey(modalKey);
  if (resolvedP1Key) {
    return (
      <Pillar1Modals
        modalKey={resolvedP1Key}
        onClose={onClose}
        nextWeekend={nextWeekend}
        onOpenCalendarModal={onOpenCalendarModal}
        onOpenWeekendDetail={onOpenWeekendDetail}
      />
    );
  }
  const resolvedP2Key = resolvePillar2ModalKey(modalKey);
  if (resolvedP2Key) {
    return <Pillar2Modals modalKey={resolvedP2Key} onClose={onClose} />;
  }
  const resolvedP3Key = resolvePillar3ModalKey(modalKey);
  if (resolvedP3Key) {
    return <Pillar3Modals modalKey={resolvedP3Key} onClose={onClose} />;
  }
  const resolvedP4Key = resolvePillar4ModalKey(modalKey);
  if (resolvedP4Key) {
    return <Pillar4Modals modalKey={resolvedP4Key} onClose={onClose} />;
  }

  return (
    <BentoWorkspaceModalContent
      modalKey={modalKey as LocalModalKey}
      onClose={onClose}
      onSwitchModal={onSwitchModal}
      nextWeekend={nextWeekend}
    />
  );
}

function BentoWorkspaceModalContent({
  modalKey,
  onClose,
  onSwitchModal,
  nextWeekend,
}: {
  modalKey: LocalModalKey;
  onClose: () => void;
  onSwitchModal?: (nextKey: BentoWorkspaceModalKey) => void;
  nextWeekend: WeekendBatch | null;
}) {
  const activeRole = useCommunioStore((s) => s.activeRole);
  const candidates = useCommunioStore((s) => s.candidates);
  const prayerCoupleOffers = useCommunioStore((s) => s.prayerCoupleOffers);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const pastoralCareAlerts = useCommunioStore((s) => s.pastoralCareAlerts);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const eventPhotos = useCommunioStore((s) => s.eventPhotos);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const boardAccountClaims = useCommunioStore((s) => s.boardAccountClaims);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const auditLogs = useCommunioStore((s) => s.auditLogs);

  const meta = MODAL_META[modalKey];
  const canSeeFinance = canAccessConfidentialVault(activeRole);

  const currentProfile = useMemo(
    () => communityProfiles.find((p) => p.id === claimedProfileId) ?? communityProfiles[0] ?? null,
    [communityProfiles, claimedProfileId]
  );

  const nextWeekendCandidates = useMemo(
    () =>
      nextWeekend
        ? candidates.filter(
            (c) => c.weekendId === nextWeekend.id && c.pipelineStage !== 'cancelled'
          )
        : [],
    [candidates, nextWeekend]
  );

  const nextWeekendPrayerOffers = useMemo(
    () =>
      nextWeekend
        ? (prayerCoupleOffers ?? []).filter((o) => o.weekendId === nextWeekend.id)
        : [],
    [prayerCoupleOffers, nextWeekend]
  );

  const coveredVigilCount = useMemo(() => {
    if (!nextWeekend) return 0;
    return new Set(
      prayerVigilSlots
        .filter((s) => s.weekendId === nextWeekend.id && s.confirmed)
        .map((s) => s.slotHour)
    ).size;
  }, [prayerVigilSlots, nextWeekend]);

  const activeLedgerBalance = useMemo(
    () =>
      ledgerEntries
        .filter((e) => e.status !== 'voided')
        .reduce((acc, e) => acc + (e.entryType === 'income' ? e.amount : -e.amount), 0),
    [ledgerEntries]
  );

  const renderPillarLauncherGrid = (
    items: Array<{
      title: string;
      metric: string;
      desc: string;
      targetKey: BentoWorkspaceModalKey;
      accent: string;
    }>
  ) => (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      {items.map((item) => (
        <button
          key={item.targetKey}
          type="button"
          onClick={() => onSwitchModal?.(item.targetKey)}
          className={`flex min-h-[76px] flex-col justify-between rounded-2xl border bg-white p-3.5 text-left shadow-2xs transition-colors hover:bg-[#FAF9F6] cursor-pointer ${item.accent}`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="font-heading text-sm font-semibold text-[#1A1C1E]">{item.title}</p>
            <span className="shrink-0 text-xs font-semibold text-[#53565A] tabular-nums">
              {item.metric}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#53565A]">{item.desc}</p>
        </button>
      ))}
    </div>
  );

  const renderContent = () => {
    // 1. ZET PILLAR OVERVIEW MODALS (with 4 sub-modal launchers + full workspace CTA in footer)
    if (modalKey === 'zet_pillar_1') {
      const assignedSlots = nextWeekend
        ? [
            nextWeekend.presentingCouple1,
            nextWeekend.presentingCouple2,
            nextWeekend.presentingCouple3,
            nextWeekend.presentingPriest,
          ].filter((v) => Boolean(v && v.trim())).length
        : 0;
      return (
        <div className="space-y-4">
          {nextWeekend && (
            <div className="rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3.5 text-xs text-[#1A1C1E]">
              <p className="font-semibold text-[#007a82]">
                Next Weekend: {formatWeekendName(nextWeekend.startDate)}
              </p>
              <p className="mt-0.5 text-[#53565A]">
                {formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate)} ·{' '}
                {nextWeekend.venueName || 'Venue TBA'}
              </p>
            </div>
          )}
          {renderPillarLauncherGrid([
            {
              title: 'Answering the Call',
              metric: `${nextWeekendCandidates.length}/15`,
              desc: 'Candidates & Roster · Registration intake, rooming & care',
              targetKey: 'pillar1_candidates_roster',
              accent: 'border-[#00A3AD]/45',
            },
            {
              title: 'Guiding the Journey',
              metric: `${assignedSlots}/4 Slots`,
              desc: 'Presenting Team · Couples, Priest & AO2019 talk readiness',
              targetKey: 'pillar1_presenting_team',
              accent: 'border-[#F0B323]/55',
            },
            {
              title: 'Surrounding in Love',
              metric: `${nextWeekendPrayerOffers.length} Pairs`,
              desc: `Prayer Couples · ${coveredVigilCount}/24h Prayer Vigil & Love Letters`,
              targetKey: 'pillar1_prayer_couples',
              accent: 'border-[#E06D5E]/45',
            },
            {
              title: 'Sending Forth',
              metric: 'Staging',
              desc: 'Weekend Calendar, Salubong, Admin Report & Mission Handoff',
              targetKey: 'pillar1_weekend_staging',
              accent: 'border-[#CB333B]/45',
            },
          ])}
        </div>
      );
    }

    if (modalKey === 'zet_pillar_2') {
      const activePresenters = presentingTeamsManifest.filter(
        (m) => m.status === 'active_presenter'
      ).length;
      const preTeams = presentingTeamsManifest.filter(
        (m) => m.status !== 'active_presenter' && m.status !== 'de_teamed'
      ).length;
      const workshopping = presentingTeamsManifest.filter(
        (m) =>
          m.status === 'writing_set_1' ||
          m.status === 'writing_set_2' ||
          m.status === 'writing_set_3'
      ).length;
      return renderPillarLauncherGrid([
        {
          title: 'Discerning the Call',
          metric: `${preTeams} Pre-Teams`,
          desc: 'Awakening Hearts · Inviting couples & clergy, KO1/KO2',
          targetKey: 'pillar2_awakening_hearts',
          accent: 'border-[#00A3AD]/45',
        },
        {
          title: 'Sharpening the Craft',
          metric: `${workshopping} Writing`,
          desc: 'Shaping Hearts · Talk writing, dry runs & workshopping',
          targetKey: 'pillar2_shaping_hearts',
          accent: 'border-[#F0B323]/55',
        },
        {
          title: 'Standing Together',
          metric: `${activePresenters} Active`,
          desc: 'Team Heartbeat · Active presenting roster & commissioning',
          targetKey: 'pillar2_team_heartbeat',
          accent: 'border-[#E06D5E]/45',
        },
        {
          title: 'Walking in Grace',
          metric: `${libraryDocuments.length} Outlines`,
          desc: 'Heart of the Weekend · AO 2019 outlines & team renewal',
          targetKey: 'pillar2_heart_of_the_weekend',
          accent: 'border-[#CB333B]/45',
        },
      ]);
    }

    if (modalKey === 'zet_pillar_3') {
      const unresolvedCare = pastoralCareAlerts.filter((a) => !a.isResolved).length;
      return renderPillarLauncherGrid([
        {
          title: 'Sharing the Light',
          metric: `${loveCircles.length} Circles`,
          desc: 'Love Circles, Baby DJ companioning & monthly LCDJ',
          targetKey: 'pillar3_sharing_the_light',
          accent: 'border-[#00A3AD]/45',
        },
        {
          title: 'Kindling the Flame',
          metric: `${weekendGraduates.length} Grads`,
          desc: 'Post-Weekend bridging & 4th-Night community reunions',
          targetKey: 'pillar3_kindling_the_flame',
          accent: 'border-[#F0B323]/55',
        },
        {
          title: 'Warmth of Community',
          metric: `${unresolvedCare} Open`,
          desc: 'Pastoral care, prayer alerts & diocesan gatherings',
          targetKey: 'pillar3_warmth_of_community',
          accent: 'border-[#E06D5E]/45',
        },
        {
          title: 'Living Memory',
          metric: `${communityProfiles.length} Profiles`,
          desc: `Master Community Roster & ${eventPhotos.length} Shared Photos`,
          targetKey: 'pillar3_living_memory',
          accent: 'border-[#CB333B]/45',
        },
      ]);
    }

    if (modalKey === 'zet_pillar_4') {
      const pendingClaims = boardAccountClaims.filter((c) => c.status === 'pending').length;
      const compliantSafe = safeguardingAudits.filter((s) => s.isCompliant).length;
      return renderPillarLauncherGrid([
        {
          title: 'Entrusted Resources',
          metric: canSeeFinance ? formatPHP(activeLedgerBalance) : 'Restricted',
          desc: 'Finance Pulse, treasury ledger & Weekend fee handoffs',
          targetKey: 'pillar4_faithful_stewardship',
          accent: 'border-[#00A3AD]/45',
        },
        {
          title: 'Accountable Leadership',
          metric: `${pendingClaims} Claims`,
          desc: 'Secretariat minutes, action items & board account claims',
          targetKey: 'pillar4_quiet_service',
          accent: 'border-[#F0B323]/55',
        },
        {
          title: 'Safe & Sound',
          metric: `${compliantSafe}/${safeguardingAudits.length} Safe`,
          desc: 'Safe Environment clearances & R.A. 10173 privacy',
          targetKey: 'pillar4_sacred_trust',
          accent: 'border-[#E06D5E]/45',
        },
        {
          title: 'Living Record',
          metric: `${auditLogs.length} Logs`,
          desc: 'SHA-256 tamper-evident audit chain & institutional archives',
          targetKey: 'pillar4_living_record',
          accent: 'border-[#CB333B]/45',
        },
      ]);
    }

    // 2. PILLAR 3 DAILY 10/10 DIALOGUE WIDGET
    if (modalKey === 'pillar3_daily_dialogue') {
      return (
        <div className="space-y-3">
          <DailyDialogueGeneratorCard
            myProfile={currentProfile}
            compactOnPhone={false}
            borderlessDesktop
          />
        </div>
      );
    }

    // 3. NON-BOARD READ-ONLY UPCOMING WEEKEND SNAPSHOT (ZERO FINANCIAL DATA)
    return (
      <div className="space-y-4">
        {nextWeekend ? (
          <>
            <div className="rounded-2xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#007a82]">
                Next Diocesan Original Weekend
              </p>
              <h3 className="font-heading text-lg font-medium text-[#1A1C1E]">
                {formatWeekendName(nextWeekend.startDate)} Weekend
              </h3>
              <p className="text-sm text-[#53565A]">
                {formatWeekendDateRange(nextWeekend.startDate, nextWeekend.endDate)} ·{' '}
                {nextWeekend.venueName || 'Diocese of Parañaque'}
              </p>
              {(() => {
                const mapsUrl = resolveWeekendVenueMapsUrl(
                  nextWeekend.venueName,
                  nextWeekend.venueMapsUrl
                );
                if (!mapsUrl) return null;
                return (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#007a82] hover:text-[#CB333B] hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>View on Google Maps</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                );
              })()}
              {nextWeekend.theme && (
                <p className="text-sm italic text-[#53565A]">&ldquo;{nextWeekend.theme}&rdquo;</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-xs font-medium text-[#53565A]">24-Hour Vigil</p>
                <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                  {coveredVigilCount} / 24 hours covered
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
                <p className="text-xs font-medium text-[#53565A]">Prayer Pairs</p>
                <p className="text-lg font-semibold text-[#1A1C1E] tabular-nums">
                  {nextWeekendPrayerOffers.length} couples praying
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-[#53565A]">
            Check the Diocesan Calendar for the next scheduled Original Marriage Encounter Weekend.
          </p>
        )}
      </div>
    );
  };

  return (
    <UniversalCardModal
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      modalType="hub-workspace"
      entityId={modalKey}
      entityCategory={meta.category}
      title={meta.title}
      subtitle={meta.subtitle}
      maxWidthClass="max-w-2xl"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]/45 hover:text-[#1A1C1E]"
          >
            Close
          </button>
          <Link
            href={meta.href}
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31]"
          >
            <span>{meta.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      }
    >
      {renderContent()}
    </UniversalCardModal>
  );
}
