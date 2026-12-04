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
  Phone,
  Plus,
  RefreshCw,
  ShieldCheck,
  UserMinus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { AssignBoardModal } from '@/components/zet/AssignBoardModal';
import { BoardNotificationSettingsCard } from '@/components/zet/BoardNotificationSettingsCard';
import { CloudReadinessCard } from '@/components/zet/CloudReadinessCard';
import { isMandateCurrentlyActive } from '@/lib/leadership-seed';
import {
  ZONE_BOARD_PORTFOLIOS,
  getZoneBoardPortfolioMeta,
} from '@/lib/zone-board';
import { formatProfileDirectoryName } from '@/lib/utils';
import type { BoardInvitation, ZoneBoardRole } from '@/types/communio';

export function ZoneBoardDashboardView() {
  const { isZET } = usePermissions();
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const boardInvitations = useCommunioStore((s) => s.boardInvitations);
  const rescindBoardInvitation = useCommunioStore((s) => s.rescindBoardInvitation);
  const relieveBoardMember = useCommunioStore((s) => s.relieveBoardMember);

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

  return (
    <div className="space-y-6">
      {/* ZET Executive Header */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="royal">
                <Crown className="h-3.5 w-3.5 text-[#F0B323]" />
                Zone Ecclesial Team (ZET) Executive Board
              </Badge>
              <Badge variant="gold">Diocese of Parañaque Chapter</Badge>
            </div>
            <h1 className="font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Zone Board Composition &amp; Servant Leader Invitations
            </h1>
            <p className="max-w-2xl text-sm text-[#53565A]/80">
              View the active Diocesan Board across the ZET &amp; Four Pillars, invite any priest from the directory as ZET Ecclesial Priest, nominate couples with non-blocking advisories, and modify appointments anytime.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#CB333B]/30 bg-[#CB333B]/[0.06] px-3 py-1 font-semibold text-[#CB333B]">
                👑 ZET Coordinator Couple: {activeZetCoupleName}
              </span>
              <span className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#00A3AD]/30 bg-[#00A3AD]/[0.06] px-3 py-1 font-semibold text-[#006b73]">
                <span>
                  ⛪ ZET Ecclesial Priest:{' '}
                  {zetPriestHolder
                    ? formatProfileDirectoryName(zetPriestHolder)
                    : pendingZetPriestInvite
                    ? `Pending (${pendingZetPriestInvite.coupleDisplayName})`
                    : activeZetPriestName && activeZetPriestName !== 'Fr. Edgar Moron'
                    ? activeZetPriestName
                    : 'Not Yet Assigned'}
                </span>
                {isZET && (
                  <button
                    type="button"
                    onClick={() => setAssignRole('zet_priest')}
                    className="ml-1 cursor-pointer rounded-full border border-[#00A3AD]/40 bg-white px-2 py-0.5 text-[10px] font-bold text-[#007a82] hover:bg-[#00A3AD] hover:text-white transition-colors"
                  >
                    {zetPriestHolder ? 'Modify' : '+ Invite / Set ZET Priest'}
                  </button>
                )}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/zet-approvals">
              <Button size="sm" variant="outline">
                <ClipboardCheck className="h-4 w-4 text-[#CB333B]" />
                ZET Approvals
              </Button>
            </Link>
            <Link href="/roster">
              <Button size="sm" variant="outline">
                <Users className="h-4 w-4 text-[#00A3AD]" />
                Community Roster
              </Button>
            </Link>
          </div>
        </div>
      </Card>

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
              className={`flex flex-col justify-between p-5 ${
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
                    <h2 className="mt-0.5 font-heading text-base font-semibold text-[#53565A] flex items-center gap-1.5">
                      <span>{portfolio.icon}</span>
                      <span>{portfolio.label}</span>
                    </h2>
                  </div>
                  {isOccupied ? (
                    <Badge variant="emerald">Active</Badge>
                  ) : isPending ? (
                    <Badge variant="amber">⏳ Pending</Badge>
                  ) : (
                    <Badge variant="slate">Vacant</Badge>
                  )}
                </div>

                <p className="text-xs text-[#53565A]/75 leading-relaxed">
                  {portfolio.description}
                </p>

                {/* State 1: Occupied */}
                {holder && (
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/45 p-3.5 space-y-1.5 text-xs">
                    <p className="font-heading text-sm font-semibold text-[#53565A]">
                      {formatProfileDirectoryName(holder)}
                    </p>
                    <p className="text-[11px] text-[#53565A]/75">
                      {holder.homeParish || 'Diocese of Parañaque'}
                      {holder.boardAssignedAt
                        ? ` • Appointed ${new Date(holder.boardAssignedAt).toLocaleDateString()}`
                        : ''}
                    </p>
                    {(holder.husbandPhone || holder.wifePhone || holder.clergyPhone) && (
                      <p className="flex items-center gap-1.5 text-[11px] text-[#53565A]/80">
                        <Phone className="h-3 w-3 text-[#00A3AD]" />
                        <span>
                          {holder.husbandPhone || holder.wifePhone || holder.clergyPhone}
                        </span>
                      </p>
                    )}
                    {(holder.husbandEmail || holder.wifeEmail || holder.clergyEmail) && (
                      <p className="flex items-center gap-1.5 text-[11px] text-[#53565A]/80 truncate">
                        <Mail className="h-3 w-3 text-[#00A3AD] shrink-0" />
                        <span className="truncate">
                          {holder.husbandEmail || holder.wifeEmail || holder.clergyEmail}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                {/* State 2: Pending Invitation */}
                {isPending && pendingInvite && (
                  <div className="rounded-xl border border-[#F0B323]/60 bg-[#FFFDF4] p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#7A5800]">
                        ⏳ Invitation Sent (Waiting for Acceptance)
                      </span>
                    </div>
                    <p className="font-heading text-sm font-semibold text-[#53565A]">
                      {pendingInvite.coupleDisplayName}
                    </p>
                    <p className="text-[11px] text-[#53565A]/75">
                      Sent {new Date(pendingInvite.createdAt).toLocaleDateString()} •{' '}
                      {pendingInvite.deliveryChannel === 'in_app'
                        ? '🔔 In-App Only'
                        : pendingInvite.deliveryChannel === 'email'
                        ? '✉️ Email Only'
                        : '🔔✉️ In-App & Email'}{' '}
                      •{' '}
                      {pendingInvite.qualificationSnapshot.isFullyQualified
                        ? '🟢 Fully Qualified'
                        : '🟡 Pastoral Prerogative'}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Link
                        href={`/invitations/board/${pendingInvite.invitationToken}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#CB333B]/30 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#CB333B] hover:bg-red-50"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Preview / Open Link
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
                          {copiedId === pendingInvite.id ? 'Copied!' : 'Copy Link'}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Card Action Footer */}
              <div className="mt-4 border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2">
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
                    <span className="text-[11px] text-[#53565A]/60">
                      Managed by Zone Ecclesial Team
                    </span>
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
                    <span className="text-[11px] text-[#7A5800]">
                      {isPriestSeat
                        ? 'Awaiting priest acceptance'
                        : 'Awaiting couple acceptance'}
                    </span>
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
                  <span className="text-[11px] text-[#53565A]/60">
                    Vacant — ZET nomination required
                  </span>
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
              Audit log of accepted and declined Zone Board invitations with pastoral notes shared with the ZET.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentResponses.slice(0, 8).map((inv) => {
              const meta = getZoneBoardPortfolioMeta(inv.role);
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 text-xs"
                >
                  <div className="space-y-0.5">
                    <p className="font-semibold text-[#53565A]">
                      {inv.coupleDisplayName} • {meta.icon} {meta.label}
                    </p>
                    {inv.responseNotes && (
                      <p className="text-[#53565A]/80 italic">
                        &ldquo;{inv.responseNotes}&rdquo;
                      </p>
                    )}
                    <p className="text-[11px] text-[#53565A]/60">
                      Responded{' '}
                      {inv.respondedAt
                        ? new Date(inv.respondedAt).toLocaleString()
                        : ''}
                    </p>
                  </div>
                  <Badge variant={inv.status === 'accepted' ? 'emerald' : 'crimson'}>
                    {inv.status === 'accepted' ? '🕊️ Accepted' : 'Declined'}
                  </Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Real-World Readiness & Cloud Sync Status (ZET Only) */}
      <CloudReadinessCard />

      {/* Tailorable Multi-Channel Notification Preferences for All ZET Board Members */}
      <BoardNotificationSettingsCard />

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
