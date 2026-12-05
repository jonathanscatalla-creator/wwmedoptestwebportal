'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Crown,
  ExternalLink,
  Mail,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserMinus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { AssignBoardModal } from '@/components/zet/AssignBoardModal';
import { BoardNotificationSettingsCard } from '@/components/zet/BoardNotificationSettingsCard';
import { CloudReadinessCard } from '@/components/zet/CloudReadinessCard';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import { isMandateCurrentlyActive } from '@/lib/leadership-seed';
import {
  ZONE_BOARD_PORTFOLIOS,
  getZoneBoardPortfolioMeta,
} from '@/lib/zone-board';
import { sanitizeLegacyPiiInFirestore } from '@/lib/firebase-sync';
import { formatProfileDirectoryName } from '@/lib/utils';
import type { BoardInvitation, ZoneBoardRole } from '@/types/communio';

export function ZoneBoardDashboardView() {
  const { isZET } = usePermissions();
  const boardPerms = useEntityPermissions('board_portfolio');
  const [activePortfolioRole, setActivePortfolioRole] = useUrlModalState('board_portfolio');
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const boardInvitations = useCommunioStore((s) => s.boardInvitations);
  const rescindBoardInvitation = useCommunioStore((s) => s.rescindBoardInvitation);
  const relieveBoardMember = useCommunioStore((s) => s.relieveBoardMember);
  const sanitizeLegacyPiiRecords = useCommunioStore((s) => s.sanitizeLegacyPiiRecords);

  const activeZetCoupleName =
    ecclesialMandates.find(
      (m) => m.position === 'zet_couple' && isMandateCurrentlyActive(m)
    )?.leaderDisplayName || 'Jonathan ❤️ Eden Catalla';
  const activeZetPriestName =
    ecclesialMandates.find(
      (m) => m.position === 'zet_priest' && isMandateCurrentlyActive(m)
    )?.leaderDisplayName || 'Fr. Edgar Moron';

  const [assignRole, setAssignRole] = useState<ZoneBoardRole | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    message: string;
    acceptUrl?: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sanitizingLegacy, setSanitizingLegacy] = useState(false);
  const [sanitizeSummary, setSanitizeSummary] = useState<{
    sanitizedCount: number;
    phonesRemoved: number;
    addressesRemoved: number;
    firestoreCount: number;
  } | null>(null);

  const selectedPortfolio =
    ZONE_BOARD_PORTFOLIOS.find((pf) => pf.role === activePortfolioRole) ?? null;

  const findPortfolioHolder = (role: ZoneBoardRole) => {
    const direct = communityProfiles.find((p) => p.activeBoardRole === role);
    if (direct) return direct;
    if (role === 'zet_priest') {
      const activeMandate = ecclesialMandates.find(
        (m) => m.position === 'zet_priest' && isMandateCurrentlyActive(m)
      );
      if (activeMandate) {
        return communityProfiles.find(
          (p) =>
            p.id === activeMandate.profileId ||
            p.displayName.toLowerCase() ===
              activeMandate.leaderDisplayName.toLowerCase()
        );
      }
    }
    return undefined;
  };

  const zetPriestHolder = findPortfolioHolder('zet_priest');
  const pendingZetPriestInvite = boardInvitations.find(
    (inv) => inv.role === 'zet_priest' && inv.status === 'pending'
  );

  const occupiedCount = ZONE_BOARD_PORTFOLIOS.filter((pf) =>
    Boolean(findPortfolioHolder(pf.role))
  ).length;
  const pendingInvites = boardInvitations.filter((inv) => inv.status === 'pending');
  const vacantCount = ZONE_BOARD_PORTFOLIOS.length - occupiedCount;
  const recentResponses = boardInvitations.filter(
    (inv) => inv.status === 'accepted' || inv.status === 'declined'
  );

  const copyLink = async (url: string, key: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  const handleResendEmail = async (inv: BoardInvitation) => {
    const meta = getZoneBoardPortfolioMeta(inv.role);
    try {
      const res = await fetch('/api/invites/board', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toEmail: inv.coupleEmail,
          coupleName: inv.coupleDisplayName,
          roleLabel: meta.label,
          customMessage: inv.customMessage,
          invitedBy: inv.invitedBy,
          invitationToken: inv.invitationToken,
        }),
      });
      const data = (await res.json()) as { note?: string; acceptUrl?: string };
      setFeedbackBanner({
        message:
          data.note || `Invitation re-dispatched for ${inv.coupleDisplayName}.`,
        acceptUrl: data.acceptUrl || inv.acceptUrl,
      });
    } catch {
      setFeedbackBanner({
        message: `Direct acceptance link ready for ${inv.coupleDisplayName}.`,
        acceptUrl: inv.acceptUrl,
      });
    }
  };

  const handleSanitizeLegacyPii = async () => {
    setSanitizingLegacy(true);
    setSanitizeSummary(null);
    try {
      const localRes = sanitizeLegacyPiiRecords();
      const fsRes = await sanitizeLegacyPiiInFirestore(communityProfiles.map((p) => p.id));
      let apiRes = { sanitizedCount: 0, phonesRemoved: 0, addressesRemoved: 0 };
      try {
        const resp = await fetch('/api/zet/sanitize-legacy-pii', { method: 'POST' });
        if (resp.ok) {
          const json = (await resp.json()) as Partial<typeof apiRes>;
          apiRes = {
            sanitizedCount: Number(json.sanitizedCount ?? 0),
            phonesRemoved: Number(json.phonesRemoved ?? 0),
            addressesRemoved: Number(json.addressesRemoved ?? 0),
          };
        }
      } catch {
        // Pure Spark / offline fallback
      }
      setSanitizeSummary({
        sanitizedCount: localRes.sanitizedCount + apiRes.sanitizedCount,
        phonesRemoved:
          localRes.phonesRemoved + fsRes.phonesRemoved + apiRes.phonesRemoved,
        addressesRemoved:
          localRes.addressesRemoved + fsRes.addressesRemoved + apiRes.addressesRemoved,
        firestoreCount: fsRes.sanitizedCount,
      });
    } finally {
      setSanitizingLegacy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Shared RoleDashboardHero: Original Weekend Banner + ZET Stewardship Summary + 10/10 DQ Generator */}
      <RoleDashboardHero
        ariaLabel="Zone Ecclesial Team Dashboard Hero"
        leftSlot={
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                  <Crown className="h-3.5 w-3.5 text-[#F0B323]" />
                  Zone Ecclesial Team (ZET) &amp; Board · Diocese of Parañaque
                </p>
              </div>
              <h1 className="font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                zone board composition &amp; servant leader invitations
              </h1>
              <p className="text-xs leading-relaxed text-[#53565A]/80">
                Coordinate the Four Canonical Pillars, invite any priest from the directory as ZET
                Ecclesial Priest, nominate couples with non-blocking advisories, and shepherd board
                appointments anytime.
              </p>
            </div>

            {/* Active ZET Couple & Priest */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <EntityTagButton
                variant="red"
                size="sm"
                showChevron
                target={{ kind: 'profile', displayName: activeZetCoupleName }}
              >
                👑 ZET Couple: {activeZetCoupleName}
              </EntityTagButton>
              <EntityTagButton
                variant="teal"
                size="sm"
                showChevron={Boolean(zetPriestHolder)}
                target={
                  zetPriestHolder
                    ? { kind: 'profile', profileId: zetPriestHolder.id }
                    : {
                        kind: 'info',
                        category: 'zet ecclesial priest',
                        title: 'ZET Ecclesial Priest',
                        subtitle: pendingZetPriestInvite
                          ? `Invitation Pending: ${pendingZetPriestInvite.coupleDisplayName}`
                          : activeZetPriestName,
                        summary:
                          'Ecclesial Priest serving alongside the ZET Coordinator Couple for the Diocese of Parañaque.',
                      }
                }
              >
                ⛪ ZET Priest:{' '}
                {zetPriestHolder
                  ? formatProfileDirectoryName(zetPriestHolder)
                  : pendingZetPriestInvite
                  ? `Pending (${pendingZetPriestInvite.coupleDisplayName})`
                  : activeZetPriestName && activeZetPriestName !== 'Fr. Edgar Moron'
                  ? activeZetPriestName
                  : 'Not Yet Assigned'}
              </EntityTagButton>
              {isZET && (
                <button
                  type="button"
                  onClick={() => setAssignRole('zet_priest')}
                  className="cursor-pointer rounded-full border border-[#00A3AD]/40 bg-white px-2.5 py-1 text-[11px] font-bold text-[#007a82] transition-colors hover:bg-[#00A3AD] hover:text-white"
                >
                  {zetPriestHolder ? 'Modify ZET Priest' : '+ Invite / Set ZET Priest'}
                </button>
              )}
            </div>

            {/* Compact Board Occupancy Pulse */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Filled
                </p>
                <p className="mt-0.5 font-heading text-xl font-bold text-emerald-700 tabular-nums">
                  {occupiedCount}/{ZONE_BOARD_PORTFOLIOS.length}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Vacant
                </p>
                <p className="mt-0.5 font-heading text-xl font-bold text-[#CB333B] tabular-nums">
                  {vacantCount}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#53565A]/70">
                  Pending
                </p>
                <p className="mt-0.5 font-heading text-xl font-bold text-amber-800 tabular-nums">
                  {pendingInvites.length}
                </p>
              </div>
            </div>

            {/* Quick Executive Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Link href="/zet-approvals">
                <Button size="sm" variant="primary">
                  <ClipboardCheck className="h-3.5 w-3.5 text-[#F0B323]" />
                  ZET Approvals
                </Button>
              </Link>
              <Link href="/roster">
                <Button size="sm" variant="outline">
                  <Users className="h-3.5 w-3.5 text-[#00A3AD]" />
                  Community Roster
                </Button>
              </Link>
              <Link href="/weekend-admin-report">
                <Button size="sm" variant="outline">
                  Admin Reports
                </Button>
              </Link>
            </div>
          </div>
        }
      />

      {/* Feedback Banner after dispatching or resending an invitation */}
      {feedbackBanner && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs text-emerald-950 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 font-semibold">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
              <span>{feedbackBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedbackBanner(null)}
              className="text-emerald-700 hover:text-emerald-950"
            >
              ✕
            </button>
          </div>
          {feedbackBanner.acceptUrl && (
            <Card className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3 py-2">
              <span className="truncate font-mono text-[11px] text-[#00777F] flex-1">
                {feedbackBanner.acceptUrl}
              </span>
              <button
                type="button"
                onClick={() => copyLink(feedbackBanner.acceptUrl!, 'banner')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD]"
              >
                <Copy className="h-3 w-3" />
                {copiedId === 'banner' ? 'Copied!' : 'Copy Link'}
              </button>
              <Link
                href={feedbackBanner.acceptUrl}
                className="inline-flex items-center gap-1 rounded-lg bg-[#CB333B] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B02A31]"
              >
                <ExternalLink className="h-3 w-3" />
                Open Invite Page
              </Link>
            </Card>
          )}
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Active ZET & Board Seats"
          value={`${occupiedCount} / ${ZONE_BOARD_PORTFOLIOS.length}`}
          subtext="ZET Priest + Four Pillars"
          accent="emerald"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Pending Discernment Invites"
          value={String(pendingInvites.length)}
          subtext="Awaiting priest or couple response"
          accent="yellow"
          icon={<Clock className="h-5 w-5" />}
        />
        <StatCard
          label="Vacant Board Seats"
          value={String(vacantCount)}
          subtext="Open for ZET nomination"
          accent="red"
          icon={<Users className="h-5 w-5" />}
        />
      </div>

      {/* Interactive ZET & Board Portfolio Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ZONE_BOARD_PORTFOLIOS.map((portfolio) => {
          const holder = findPortfolioHolder(portfolio.role);
          const pendingInvite = boardInvitations.find(
            (inv) => inv.role === portfolio.role && inv.status === 'pending'
          );
          const isPriestSeat = portfolio.role === 'zet_priest';

          const isOccupied = Boolean(holder);
          const isPending = !holder && Boolean(pendingInvite);

          return (
            <Card
              key={portfolio.role}
              accentStrip={portfolio.accentStrip}
              role="button"
              tabIndex={0}
              onClick={() => setActivePortfolioRole(portfolio.role)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActivePortfolioRole(portfolio.role);
                }
              }}
              className={`group flex flex-col justify-between p-5 ${CLICKABLE_CARD_CLASS} ${
                !isOccupied && !isPending
                  ? 'border-dashed border-2 border-slate-300 bg-[#FAFAF8]/70 shadow-none'
                  : ''
              }`}
            >
              <div className="space-y-3">
                {/* Portfolio Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#53565A]/65">
                      {portfolio.pillarGroup}
                    </p>
                    <h2 className="mt-0.5 font-heading text-base font-semibold text-[#53565A] flex items-center gap-1.5 group-hover:text-[#CB333B] transition-colors">
                      <span>{portfolio.icon}</span>
                      <span>{portfolio.label}</span>
                    </h2>
                  </div>
                  <div onClick={(e) => e.stopPropagation()}>
                    <EntityTagButton
                      variant={isOccupied ? 'emerald' : isPending ? 'amber' : 'slate'}
                      target={{
                        kind: 'info',
                        category: 'zone board role',
                        title: `${portfolio.icon} ${portfolio.label}`,
                        subtitle: portfolio.pillarGroup,
                        summary: portfolio.description,
                        facts: [
                          {
                            label: 'Seat Status',
                            value: isOccupied
                              ? `Active: ${formatProfileDirectoryName(holder!)}`
                              : isPending && pendingInvite
                              ? `Pending: ${pendingInvite.coupleDisplayName}`
                              : 'Vacant — Open for ZET nomination',
                            target: holder
                              ? { kind: 'profile', profileId: holder.id }
                              : undefined,
                          },
                        ],
                      }}
                    >
                      {isOccupied ? 'Active' : isPending ? '⏳ Pending' : 'Vacant'}
                    </EntityTagButton>
                  </div>
                </div>

                <p className="text-xs text-[#53565A]/75 leading-relaxed line-clamp-2">
                  {portfolio.description}
                </p>

                {/* Minimalist State 1: Occupied */}
                {holder && (
                  <div
                    className="flex flex-wrap items-center gap-1.5 pt-0.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <EntityTagButton
                      variant="emerald"
                      size="sm"
                      showChevron
                      target={{ kind: 'profile', profileId: holder.id }}
                    >
                      {formatProfileDirectoryName(holder)}
                    </EntityTagButton>
                    <EntityTagButton
                      variant="slate"
                      target={{ kind: 'profile', profileId: holder.id }}
                    >
                      {holder.homeParish || 'Diocese of Parañaque'}
                    </EntityTagButton>
                  </div>
                )}

                {/* Minimalist State 2: Pending Invitation */}
                {isPending && pendingInvite && (
                  <div
                    className="space-y-2 pt-0.5 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <EntityTagButton
                        variant="amber"
                        size="sm"
                        showChevron
                        target={{
                          kind: 'profile',
                          profileId: pendingInvite.profileId,
                          displayName: pendingInvite.coupleDisplayName,
                        }}
                      >
                        {pendingInvite.coupleDisplayName}
                      </EntityTagButton>
                      <EntityTagButton
                        variant={pendingInvite.qualificationSnapshot.isFullyQualified ? 'emerald' : 'yellow'}
                        target={{
                          kind: 'info',
                          category: 'discernment advisory',
                          title: pendingInvite.qualificationSnapshot.isFullyQualified
                            ? 'Fully Qualified'
                            : 'Pastoral Prerogative',
                          subtitle: pendingInvite.coupleDisplayName,
                          summary:
                            pendingInvite.qualificationSnapshot.advisoryMessage ||
                            `Invitation sent on ${new Date(pendingInvite.createdAt).toLocaleDateString()}.`,
                        }}
                      >
                        {pendingInvite.qualificationSnapshot.isFullyQualified
                          ? 'Qualified'
                          : 'Pastoral Prerogative'}
                      </EntityTagButton>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/invitations/board/${pendingInvite.invitationToken}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CB333B]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#CB333B] hover:bg-red-50"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Preview Link
                      </Link>
                      {pendingInvite.acceptUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            copyLink(pendingInvite.acceptUrl!, pendingInvite.id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD]"
                        >
                          <Copy className="h-3 w-3" />
                          {copiedId === pendingInvite.id ? 'Copied!' : 'Copy'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Action Footer */}
              <div
                className="mt-4 border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                {holder ? (
                  isZET ? (
                    <div className="flex flex-wrap items-center gap-2 w-full">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setAssignRole(portfolio.role)}
                        className="flex-1"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Modify / Reassign
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Relieve ${formatProfileDirectoryName(holder)} from ${portfolio.label}? The seat will return to vacant.`
                            )
                          ) {
                            relieveBoardMember(holder.id, undefined, portfolio.role);
                          }
                        }}
                        className="border-red-200 text-[#CB333B] hover:bg-red-50"
                      >
                        <UserMinus className="h-3.5 w-3.5" />
                        Relieve
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] text-[#53565A]/60">
                        Managed by Zone Ecclesial Team
                      </span>
                      <CardViewDetailsCue label="View portfolio" />
                    </div>
                  )
                ) : isPending && pendingInvite ? (
                  isZET ? (
                    <div className="flex flex-wrap items-center gap-2 w-full">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleResendEmail(pendingInvite)}
                        className="flex-1"
                      >
                        <Mail className="h-3.5 w-3.5 text-[#00A3AD]" />
                        Resend Email
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => rescindBoardInvitation(pendingInvite.id)}
                        className="border-red-200 text-[#CB333B] hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Rescind
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] text-[#7A5800]">
                        {isPriestSeat
                          ? 'Awaiting priest acceptance'
                          : 'Awaiting couple acceptance'}
                      </span>
                      <CardViewDetailsCue label="View details" />
                    </div>
                  )
                ) : isZET ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => setAssignRole(portfolio.role)}
                    className="w-full bg-[#CB333B] text-white hover:bg-[#B02A31]"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                    {isPriestSeat
                      ? 'Invite Priest to ZET Board'
                      : 'Nominate Couple to Board'}
                  </Button>
                ) : (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-[11px] text-[#53565A]/60">
                      Vacant — ZET nomination required
                    </span>
                    <CardViewDetailsCue label="View portfolio" />
                  </div>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Recent Board Invitation Responses */}
      {recentResponses.length > 0 && (
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="text-base">
              Recent Board Discernment Responses
            </CardTitle>
            <CardDescription>
              Record of accepted and declined Zone Board invitations with pastoral notes shared with the ZET.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentResponses.slice(0, 8).map((inv) => {
              const meta = getZoneBoardPortfolioMeta(inv.role);
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <EntityTagButton
                      variant="red"
                      size="sm"
                      showChevron
                      target={{
                        kind: 'profile',
                        profileId: inv.profileId,
                        displayName: inv.coupleDisplayName,
                      }}
                    >
                      {inv.coupleDisplayName}
                    </EntityTagButton>
                    <span className="text-[11px] text-[#53565A]/80">
                      {meta.icon} {meta.label}
                    </span>
                  </div>
                  <EntityTagButton
                    variant={inv.status === 'accepted' ? 'emerald' : 'crimson'}
                    target={{
                      kind: 'info',
                      category: 'board discernment response',
                      title: `${inv.status === 'accepted' ? '🕊️ Accepted' : 'Declined'} — ${meta.label}`,
                      subtitle: inv.coupleDisplayName,
                      summary:
                        inv.responseNotes ||
                        `Responded ${inv.respondedAt ? new Date(inv.respondedAt).toLocaleString() : ''}.`,
                    }}
                  >
                    {inv.status === 'accepted' ? '🕊️ Accepted' : 'Declined'}
                  </EntityTagButton>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Real-World Readiness & Cloud Sync Status (ZET Only) */}
      <CloudReadinessCard />

      {/* ZET-Only RA 10173 Legacy PII Sanitization Utility */}
      {isZET && (
        <Card accentStrip="teal">
          <CardHeader>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-5 w-5 text-[#00A3AD]" />
                  RA 10173 Legacy PII Sanitization
                </CardTitle>
                <CardDescription>
                  Scans community records and Firestore <code>/private/details</code> to purge any unconsented residential addresses (<code>userProvidedAddress !== true</code>) or phone numbers (<code>userProvidedPhone !== true</code>). Only non-PII counts are logged.
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="teal"
                disabled={sanitizingLegacy}
                onClick={handleSanitizeLegacyPii}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {sanitizingLegacy ? 'Scanning & Sanitizing...' : 'Sanitize Legacy PII Now'}
              </Button>
            </div>
          </CardHeader>
          {sanitizeSummary && (
            <CardContent className="text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-emerald-950">
                <span>
                  Sanitization complete: <strong>{sanitizeSummary.sanitizedCount}</strong> local/cloud profile(s) &amp;{' '}
                  <strong>{sanitizeSummary.firestoreCount}</strong> Firestore record(s) swept —{' '}
                  <strong>{sanitizeSummary.phonesRemoved}</strong> unconsented phone field(s) and{' '}
                  <strong>{sanitizeSummary.addressesRemoved}</strong> unconsented address(es) deleted (zero PII logged).
                </span>
                <Link
                  href="/audit-log"
                  className="font-semibold text-[#007a82] underline hover:text-[#CB333B]"
                >
                  View Audit Log
                </Link>
              </div>
            </CardContent>
          )}
        </Card>
      )}

      {/* Tailorable Multi-Channel Notification Preferences for All ZET Board Members */}
      <BoardNotificationSettingsCard />

      {/* Universal Pop-Up for Zone Board Portfolio Details */}
      {(() => {
        const holder = selectedPortfolio ? findPortfolioHolder(selectedPortfolio.role) : undefined;
        const pendingInvite = selectedPortfolio
          ? boardInvitations.find(
              (inv) => inv.role === selectedPortfolio.role && inv.status === 'pending'
            )
          : undefined;
        const isPriestSeat = selectedPortfolio?.role === 'zet_priest';

        return (
          <UniversalCardModal
            open={Boolean(selectedPortfolio)}
            onOpenChange={(open) => !open && setActivePortfolioRole(null)}
            modalType="board_portfolio"
            entityId={selectedPortfolio?.role}
            entityCategory={`Zone Board • ${selectedPortfolio?.pillarGroup ?? 'Diocese of Parañaque'}`}
            title={selectedPortfolio ? `${selectedPortfolio.icon} ${selectedPortfolio.label}` : 'board portfolio'}
            subtitle={selectedPortfolio?.description}
            canEdit={boardPerms.canEdit}
            onStartEdit={
              selectedPortfolio
                ? () => {
                    const targetRole = selectedPortfolio.role;
                    setActivePortfolioRole(null);
                    setAssignRole(targetRole);
                  }
                : undefined
            }
            editLabel={holder ? 'Modify / Reassign' : isPriestSeat ? 'Invite Priest' : 'Nominate Couple'}
            headerBadges={
              selectedPortfolio && (
                <>
                  <EntityTagButton
                    variant={holder ? 'emerald' : pendingInvite ? 'amber' : 'slate'}
                    target={{
                      kind: 'info',
                      category: 'seat status',
                      title: holder ? 'Active Portfolio' : pendingInvite ? 'Pending Acceptance' : 'Vacant Seat',
                      summary: boardPerms.roleSummary,
                    }}
                  >
                    {holder ? 'Active Seat' : pendingInvite ? 'Pending Discernment' : 'Vacant Seat'}
                  </EntityTagButton>
                  <EntityTagButton
                    variant="slate"
                    target={{
                      kind: 'info',
                      category: 'stewardship access',
                      title: boardPerms.roleSummary,
                      summary: boardPerms.canEdit
                        ? 'ZET can nominate, invite, reassign, or relieve servant leaders for this portfolio.'
                        : 'Read-only directory view. Board nominations are stewarded by the Zone Ecclesial Team.',
                    }}
                  >
                    {boardPerms.roleSummary}
                  </EntityTagButton>
                </>
              )
            }
          >
            {selectedPortfolio && (
              <div className="space-y-4 text-xs">
                {holder ? (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                      Current Servant Leader
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <EntityTagButton
                        variant="emerald"
                        size="sm"
                        showChevron
                        target={{ kind: 'profile', profileId: holder.id }}
                      >
                        {formatProfileDirectoryName(holder)}
                      </EntityTagButton>
                      <span className="text-[#53565A]/80">
                        {holder.homeParish || 'Diocese of Parañaque'}
                      </span>
                    </div>
                    {boardPerms.canEdit && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-200/70">
                        <Button
                          size="sm"
                          variant="teal"
                          onClick={() => {
                            const roleToAssign = selectedPortfolio.role;
                            setActivePortfolioRole(null);
                            setAssignRole(roleToAssign);
                          }}
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Reassign Servant Leader
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (
                              window.confirm(
                                `Relieve ${formatProfileDirectoryName(holder)} from ${selectedPortfolio.label}?`
                              )
                            ) {
                              relieveBoardMember(holder.id, undefined, selectedPortfolio.role);
                            }
                          }}
                          className="border-red-200 text-[#CB333B] hover:bg-red-50"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Relieve Seat
                        </Button>
                      </div>
                    )}
                  </div>
                ) : pendingInvite ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-900">
                      Pending Discernment Invitation
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <EntityTagButton
                        variant="amber"
                        size="sm"
                        showChevron
                        target={{
                          kind: 'profile',
                          profileId: pendingInvite.profileId,
                          displayName: pendingInvite.coupleDisplayName,
                        }}
                      >
                        {pendingInvite.coupleDisplayName}
                      </EntityTagButton>
                      <span className="text-[11px] text-[#53565A]/80">
                        Sent {new Date(pendingInvite.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {boardPerms.canEdit && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200/70">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleResendEmail(pendingInvite)}
                        >
                          <Mail className="h-3.5 w-3.5 text-[#00A3AD]" />
                          Resend Email
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => rescindBoardInvitation(pendingInvite.id)}
                          className="border-red-200 text-[#CB333B] hover:bg-red-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Rescind Invite
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-[#FAFAF8] p-4 space-y-3">
                    <p className="text-xs text-[#53565A]/80">
                      This Zone Board portfolio is currently open for prayerful discernment and nomination by the Zone Ecclesial Team.
                    </p>
                    {boardPerms.canEdit && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          const roleToAssign = selectedPortfolio.role;
                          setActivePortfolioRole(null);
                          setAssignRole(roleToAssign);
                        }}
                      >
                        <Plus className="h-3.5 w-3.5 text-[#F0B323]" />
                        {isPriestSeat ? 'Invite Priest to ZET Board' : 'Nominate Couple to Board'}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </UniversalCardModal>
        );
      })()}

      {/* Board Assignment & Advisory Qualification Modal */}
      <AssignBoardModal
        open={Boolean(assignRole)}
        onClose={() => setAssignRole(null)}
        role={assignRole}
        onInvitationSent={(inv, note) => {
          setFeedbackBanner({
            message: note,
            acceptUrl: inv.acceptUrl,
          });
        }}
        onDirectAssigned={(memberName, roleLabel) => {
          setFeedbackBanner({
            message: `${memberName} has been assigned directly as ${roleLabel} on the ZET & Zone Board.`,
          });
        }}
      />
    </div>
  );
}
