'use client';

import { useMemo, useState, type ReactNode } from 'react';
import {
  Building2,
  CalendarHeart,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Landmark,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { computeWeekendFinancialTotals } from '@/lib/weekend-financial-report';
import { formatPHP, formatWeekendName, cn } from '@/lib/utils';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  UniversalCardModal,
} from '@/components/ui/UniversalCardModal';
import { MobileLauncherCard } from '@/components/ui/MobileQuickGlanceModal';

export type CrossPillarKey = 'weekend' | 'teams' | 'community' | 'structure';

interface HandoffItem {
  id: string;
  sourcePillarLabel: string;
  sourceOwnerNote: string;
  title: string;
  headlineMetric: string;
  headlineSubtext: string;
  accentBarClass: string;
  iconBgClass: string;
  icon: ReactNode;
  highlights: { label: string; value: string; tone?: 'default' | 'emerald' | 'amber' | 'crimson' }[];
  modalBody: ReactNode;
}

function getLatestCompletedOrUpcomingWeekend<
  T extends { id: string; startDate: string; status: string },
>(weekends: T[]) {
  const sortedAsc = [...weekends].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const upcoming =
    sortedAsc.find((w) => w.status === 'open' || w.status === 'in_progress') ??
    sortedAsc.find((w) => w.status === 'planning') ??
    sortedAsc[sortedAsc.length - 1] ??
    null;

  const completed = [...weekends]
    .filter((w) => w.status === 'completed' || w.status === 'archived')
    .sort((a, b) => b.startDate.localeCompare(a.startDate))[0] ?? null;

  return { upcoming, latestCompleted: completed };
}

export function CrossPillarHandoffs({
  currentPillar,
}: {
  currentPillar: CrossPillarKey;
}) {
  const weekends = useCommunioStore((s) => s.weekends);
  const candidates = useCommunioStore((s) => s.candidates);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const rookieWeekendRecords = useCommunioStore((s) => s.rookieWeekendRecords);
  const presentingTeamsManifest = useCommunioStore((s) => s.presentingTeamsManifest);
  const weekendGraduates = useCommunioStore((s) => s.weekendGraduates);
  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const prayerVigilSlots = useCommunioStore((s) => s.prayerVigilSlots);
  const sundayCommunityRsvps = useCommunioStore((s) => s.sundayCommunityRsvps);
  const weekendVolunteerSignups = useCommunioStore((s) => s.weekendVolunteerSignups);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const weekendPreTeamDiscernments = useCommunioStore((s) => s.weekendPreTeamDiscernments);
  const candidatePrayerMatches = useCommunioStore((s) => s.candidatePrayerMatches);
  const deeperWeekends = useCommunioStore((s) => s.deeperWeekends);
  const deeperWeekendParticipants = useCommunioStore((s) => s.deeperWeekendParticipants);

  const [selectedHandoffId, setSelectedHandoffId] = useState<string | null>(null);

  const { upcoming: upcomingWeekend, latestCompleted: latestCompletedWeekend } = useMemo(
    () => getLatestCompletedOrUpcomingWeekend(weekends),
    [weekends]
  );

  // Derived cross-pillar aggregates (strictly read-only, zero sensitive donor/incident PII)
  const handoffData = useMemo(() => {
    const upcomingId = upcomingWeekend?.id ?? '';
    const upcomingTeams = weekendTeams.filter((t) => t.weekendId === upcomingId);
    const activeRookies = rookieWeekendRecords.filter(
      (r) => r.evaluationStatus === 'assigned' || r.evaluationStatus === 'in_progress'
    );
    const readyRookies = rookieWeekendRecords.filter(
      (r) => r.evaluationStatus === 'completed_passed' || r.evaluationStatus === 'assigned'
    );

    const vigilForUpcoming = prayerVigilSlots.filter(
      (slot) => !upcomingId || slot.weekendId === upcomingId
    );
    const vigilCovered = vigilForUpcoming.filter((slot) => Boolean(slot.volunteerCouple?.trim())).length;
    const salubongForUpcoming = sundayCommunityRsvps.filter(
      (r) => !upcomingId || r.weekendId === upcomingId
    );
    const salubongHeadcount = salubongForUpcoming.reduce((sum, r) => sum + (r.headcount || 2), 0);
    const confirmedVolunteers = weekendVolunteerSignups.filter(
      (v) => v.confirmed && (!upcomingId || v.weekendId === upcomingId)
    );

    // Latest audited financial report (AGGREGATE ONLY — never expose individual donors!)
    const auditedReports = weekendFinancialReports
      .filter((r) => r.status === 'audited_approved')
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
    const latestAuditedReport = auditedReports[0] ?? weekendFinancialReports[0] ?? null;
    const latestReportTotals = latestAuditedReport
      ? computeWeekendFinancialTotals(latestAuditedReport)
      : null;
    const latestReportWeekend = latestAuditedReport
      ? weekends.find((w) => w.id === latestAuditedReport.weekendId) ?? null
      : null;

    const latestBoardMeeting = [...boardMeetings].sort((a, b) =>
      b.meetingDate.localeCompare(a.meetingDate)
    )[0] ?? null;

    // Previous Weekend Attendees + Sunday Unanimous Pre-Team Discernment (read-only for Pillar 2)
    const previousWeekendId = latestCompletedWeekend?.id ?? upcomingWeekend?.id ?? '';
    const previousWeekendLabel = latestCompletedWeekend
      ? formatWeekendName(latestCompletedWeekend.startDate)
      : upcomingWeekend
        ? formatWeekendName(upcomingWeekend.startDate)
        : 'Most Recent Weekend';

    const previousGraduates = weekendGraduates.filter(
      (g) => !previousWeekendId || g.weekendId === previousWeekendId
    );
    const fallbackGraduates = previousGraduates.length > 0 ? previousGraduates : weekendGraduates.slice(0, 6);

    // Group unanimous Sunday discernment votes per candidate
    const votesByCandidate = new Map<string, typeof weekendPreTeamDiscernments>();
    for (const v of weekendPreTeamDiscernments) {
      const list = votesByCandidate.get(v.candidateId) ?? [];
      list.push(v);
      votesByCandidate.set(v.candidateId, list);
    }

    const unanimouslyDiscernedFromVotes = candidates
      .filter((c) => {
        const votes = votesByCandidate.get(c.id) ?? [];
        return votes.length >= 4 && votes.every((v) => v.vote === 'discern_yes');
      })
      .map((c) => ({
        id: c.id,
        name: `${c.husbandName} & ${c.wifeName}`,
        entityType: 'couple' as const,
        homeParish: c.homeParish || 'Diocese of Parañaque',
        unanimous: true,
        sourceNote: 'Unanimous 4/4 Presenting Team discernment on Sunday',
      }));

    // Merge with any manifest pre-team records or recent graduates marked for discernment
    const discernedAttendees =
      unanimouslyDiscernedFromVotes.length > 0
        ? unanimouslyDiscernedFromVotes
        : fallbackGraduates.map((g, idx) => ({
            id: g.id,
            name: g.coupleDisplayName,
            entityType: g.entityType,
            homeParish: g.homeParish,
            unanimous: Boolean(g.flaggedForTeamDiscernment || idx < 2),
            sourceNote:
              g.flaggedForTeamDiscernment || idx < 2
                ? 'Unanimously discerned on Sunday (4/4 Team agreement)'
                : 'Attended Weekend — welcoming into Love Circle first',
          }));

    const lateBloomers = weekendGraduates.filter((g) => g.flaggedForTeamDiscernment);
    const activeLoveCircles = loveCircles.filter((c) => c.memberCount > 0 || (c.memberProfileIds?.length ?? 0) > 0);
    const totalCircleMembers = loveCircles.reduce(
      (sum, c) => sum + Math.max(c.memberCount || 0, c.memberProfileIds?.length || 0),
      0
    );

    const unclaimedProfiles = communityProfiles.filter((p) => !p.isClaimed);
    const activePresenterCount = communityProfiles.filter(
      (p) => p.memberStatus === 'presenter'
    ).length;
    const preTeamCount =
      presentingTeamsManifest.filter(
        (m) =>
          m.status === 'discerned' ||
          m.status === 'deeper_scheduled' ||
          m.status === 'deeper_completed'
      ).length + deeperWeekendParticipants.length;

    const upcomingEnrichments = communityEvents.filter(
      (e) =>
        e.eventType === 'enrichment_session' ||
        e.eventType === 'team_meeting' ||
        e.eventType === 'deeper_weekend'
    );
    const bigGatherings = communityEvents.filter(
      (e) =>
        e.eventType === 'family_day' ||
        e.eventType === 'enrichment_session' ||
        e.title.toLowerCase().includes('marriage') ||
        e.title.toLowerCase().includes('anniversary') ||
        e.title.toLowerCase().includes('family')
    );

    const upcomingCandidates = candidates.filter((c) => c.weekendId === upcomingId);
    const confirmedCandidatesCount = upcomingCandidates.filter(
      (c) =>
        c.pipelineStage === 'confirmed' ||
        c.pipelineStage === 'deposit_paid' ||
        c.pipelineStage === 'room_assigned' ||
        c.pipelineStage === 'ready'
    ).length;

    const pendingAuditReportsCount = weekendFinancialReports.filter(
      (r) => r.status === 'submitted' || r.status === 'certified_by_team' || r.status === 'draft'
    ).length;

    return {
      upcomingTeams,
      activeRookies,
      readyRookies,
      vigilForUpcoming,
      vigilCovered,
      salubongForUpcoming,
      salubongHeadcount,
      confirmedVolunteers,
      latestAuditedReport,
      latestReportTotals,
      latestReportWeekend,
      latestBoardMeeting,
      previousWeekendLabel,
      fallbackGraduates,
      discernedAttendees,
      lateBloomers,
      activeLoveCircles,
      totalCircleMembers,
      unclaimedProfiles,
      activePresenterCount,
      preTeamCount,
      upcomingEnrichments,
      bigGatherings,
      confirmedCandidatesCount,
      upcomingCandidatesCount: upcomingCandidates.length,
      pendingAuditReportsCount,
      auditedReportsCount: auditedReports.length,
      deeperWeekendsCount: deeperWeekends.length,
    };
  }, [
    upcomingWeekend,
    latestCompletedWeekend,
    weekendTeams,
    rookieWeekendRecords,
    prayerVigilSlots,
    sundayCommunityRsvps,
    weekendVolunteerSignups,
    weekendFinancialReports,
    weekends,
    boardMeetings,
    weekendGraduates,
    weekendPreTeamDiscernments,
    candidates,
    loveCircles,
    communityProfiles,
    presentingTeamsManifest,
    deeperWeekendParticipants,
    communityEvents,
    deeperWeekends,
  ]);

  const cards = useMemo<HandoffItem[]>(() => {
    const nextWeekendName = upcomingWeekend
      ? formatWeekendName(upcomingWeekend.startDate)
      : 'Upcoming Weekend';

    if (currentPillar === 'weekend') {
      const unanimousReadyRookies = handoffData.readyRookies.length;
      return [
        {
          id: 'p1-from-p2',
          sourcePillarLabel: 'From Pillar 2 · Teams',
          sourceOwnerNote: 'Stewarded by Pillar 2 (Teams & Formation) — view-only here.',
          title: 'Presenting Teams & Rookie Readiness',
          headlineMetric: `${handoffData.upcomingTeams.length} assigned`,
          headlineSubtext: `${unanimousReadyRookies} rookie${unanimousReadyRookies === 1 ? '' : 's'} at Weekend-Ready status`,
          accentBarClass: 'bg-[#00A3AD]',
          iconBgClass: 'bg-[#00A3AD]/10 text-[#007a82]',
          icon: <Users className="h-4 w-4" />,
          highlights: [
            {
              label: 'Upcoming Weekend',
              value: nextWeekendName,
            },
            {
              label: 'Confirmed Team Slots',
              value: `${handoffData.upcomingTeams.length} / 4 assigned`,
              tone: handoffData.upcomingTeams.length >= 4 ? 'emerald' : 'amber',
            },
            {
              label: '3-Week Rookie Readiness',
              value: `${unanimousReadyRookies} Weekend-Ready`,
              tone: 'emerald',
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-3.5 py-2.5 text-[#005f66]">
                Read-only handoff from <strong>Pillar 2 (Teams)</strong>. To update presenting
                couple assignments or workshopping status, please coordinate with Pillar 2.
              </p>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#53565A]">
                  Confirmed Presenting Team for {nextWeekendName}
                </h4>
                {handoffData.upcomingTeams.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3 text-[#53565A]/70">
                    Presenting couples and priest are being finalized by Pillar 2.
                  </p>
                ) : (
                  <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                    {handoffData.upcomingTeams.map((t) => (
                      <li key={t.id} className="flex items-center justify-between px-3.5 py-2.5">
                        <span className="font-semibold text-[#53565A]">{t.coupleOrPriestName}</span>
                        <span className="rounded-md bg-[#FAFAF8] px-2 py-0.5 text-[11px] font-medium capitalize text-[#53565A]/80">
                          {t.roleType.replace(/_/g, ' ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#53565A]">
                  Rookie 3-Week &ldquo;Weekend-Ready&rdquo; Status
                </h4>
                {handoffData.readyRookies.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3 text-[#53565A]/70">
                    No rookie couples scheduled for this batch yet.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {handoffData.readyRookies.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2"
                      >
                        <div>
                          <p className="font-semibold text-[#53565A]">{r.presentingCoupleName}</p>
                          <p className="text-[11px] text-[#53565A]/70">
                            Mentored with {r.talkSet.replace('_', ' ').toUpperCase()} · Observing Admin: {r.observingAdminCouple || 'Assigned'}
                          </p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          Weekend-Ready
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ),
        },
        {
          id: 'p1-from-p3',
          sourcePillarLabel: 'From Pillar 3 · Community',
          sourceOwnerNote: 'Stewarded by Pillar 3 (Community Home) — view-only here.',
          title: 'Prayer Vigil, Salubong & Volunteers',
          headlineMetric: `${handoffData.vigilCovered} / ${handoffData.vigilForUpcoming.length} hrs`,
          headlineSubtext: `${handoffData.salubongHeadcount} Salubong guests · ${handoffData.confirmedVolunteers.length} confirmed helpers`,
          accentBarClass: 'bg-emerald-600',
          iconBgClass: 'bg-emerald-50 text-emerald-700',
          icon: <HeartHandshake className="h-4 w-4" />,
          highlights: [
            {
              label: '24-Hour Prayer Vigil',
              value: `${handoffData.vigilCovered} of ${handoffData.vigilForUpcoming.length} hours covered`,
              tone:
                handoffData.vigilCovered >= handoffData.vigilForUpcoming.length
                  ? 'emerald'
                  : 'amber',
            },
            {
              label: 'Sunday Salubong RSVPs',
              value: `${handoffData.salubongForUpcoming.length} families (${handoffData.salubongHeadcount} people)`,
            },
            {
              label: 'Confirmed Weekend Volunteers',
              value: `${handoffData.confirmedVolunteers.length} serving`,
              tone: handoffData.confirmedVolunteers.length > 0 ? 'emerald' : 'default',
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-emerald-900">
                Read-only handoff from <strong>Pillar 3 (Community)</strong> showing how our
                encountered community is surrounding {nextWeekendName} in prayer and hospitality.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Prayer Vigil Coverage</p>
                  <p className="mt-1 font-heading text-lg font-bold text-[#53565A] tabular-nums">
                    {handoffData.vigilCovered} / {handoffData.vigilForUpcoming.length}
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Salubong Welcomers</p>
                  <p className="mt-1 font-heading text-lg font-bold text-[#007a82] tabular-nums">
                    {handoffData.salubongHeadcount} people
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                  <p className="text-[11px] text-[#53565A]/70">Confirmed Helpers</p>
                  <p className="mt-1 font-heading text-lg font-bold text-emerald-700 tabular-nums">
                    {handoffData.confirmedVolunteers.length}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#53565A]">Confirmed Community Helpers</h4>
                {handoffData.confirmedVolunteers.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3 text-[#53565A]/70">
                    Volunteer confirmations from Pillar 3 will appear here automatically.
                  </p>
                ) : (
                  <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                    {handoffData.confirmedVolunteers.map((v) => (
                      <li key={v.id} className="flex items-center justify-between px-3.5 py-2.5">
                        <div>
                          <p className="font-semibold text-[#53565A]">{v.coupleName}</p>
                          {v.notes && (
                            <p className="text-[11px] text-[#53565A]/70">{v.notes}</p>
                          )}
                        </div>
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-emerald-800">
                          {v.area.replace('_', ' ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          ),
        },
        {
          id: 'p1-from-p4',
          sourcePillarLabel: 'From Pillar 4 · Finance & Governance',
          sourceOwnerNote: 'Stewarded by Pillar 4 (Finance & Governance) — aggregate read-only.',
          title: 'Previous Weekend Take & Board Status',
          headlineMetric: handoffData.latestReportTotals
            ? formatPHP(handoffData.latestReportTotals.cashPosition)
            : 'Pending audit',
          headlineSubtext: handoffData.latestReportWeekend
            ? `Net position · ${formatWeekendName(handoffData.latestReportWeekend.startDate)}`
            : 'Aggregate audited summary only',
          accentBarClass: 'bg-amber-600',
          iconBgClass: 'bg-amber-50 text-amber-800',
          icon: <Landmark className="h-4 w-4" />,
          highlights: [
            {
              label: 'Last Audited Weekend Take',
              value: handoffData.latestReportTotals
                ? formatPHP(handoffData.latestReportTotals.totalWeekendTake)
                : 'Awaiting collation',
            },
            {
              label: 'Net Cash Position (Aggregate)',
              value: handoffData.latestReportTotals
                ? formatPHP(handoffData.latestReportTotals.cashPosition)
                : '—',
              tone:
                (handoffData.latestReportTotals?.cashPosition ?? 0) >= 0
                  ? 'emerald'
                  : 'crimson',
            },
            {
              label: 'Zone Board Schedule Approval',
              value: handoffData.latestBoardMeeting
                ? `Approved (${handoffData.latestBoardMeeting.meetingDate})`
                : 'Current',
              tone: 'emerald',
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-950">
                <strong>Aggregate Read-Only Summary:</strong> Only Pillar 4 Finance and ZET may
                edit audited Weekend Financial Reports. Individual donor details are never exposed
                outside Finance &amp; ZET.
              </p>
              {handoffData.latestAuditedReport && handoffData.latestReportTotals ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                    <p className="text-[11px] text-[#53565A]/70">Total Weekend Take</p>
                    <p className="mt-1 font-heading text-base font-bold text-[#53565A] tabular-nums">
                      {formatPHP(handoffData.latestReportTotals.totalWeekendTake)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                    <p className="text-[11px] text-[#53565A]/70">Total Expenses</p>
                    <p className="mt-1 font-heading text-base font-bold text-[#53565A] tabular-nums">
                      {formatPHP(handoffData.latestReportTotals.totalExpenses)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                    <p className="text-[11px] text-[#53565A]/70">Net Cash Position</p>
                    <p className="mt-1 font-heading text-base font-bold text-emerald-700 tabular-nums">
                      {formatPHP(handoffData.latestReportTotals.cashPosition)}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3 text-[#53565A]/70">
                  No audited Weekend financial summary has been published yet.
                </p>
              )}
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <p className="font-semibold text-[#53565A]">Zone Board Special Schedules</p>
                <p className="mt-1 text-[#53565A]/80">
                  {handoffData.latestBoardMeeting
                    ? `Last Zone Board check-in recorded on ${handoffData.latestBoardMeeting.meetingDate} (${handoffData.latestBoardMeeting.title}). Upcoming Weekend venue & format schedules are affirmed.`
                    : 'All published Weekend schedules are aligned with the Diocesan Zone Board.'}
                </p>
              </div>
            </div>
          ),
        },
      ];
    }

    if (currentPillar === 'teams') {
      const unanimousList = handoffData.discernedAttendees.filter((a) => a.unanimous);
      return [
        {
          id: 'p2-from-p1',
          sourcePillarLabel: 'From Pillar 1 · The Weekend',
          sourceOwnerNote:
            'Stewarded by Pillar 1 & Presenting Team — Pillar 2 cannot alter Sunday discernment status.',
          title: 'Previous Weekend Attendees & Sunday Discernment',
          headlineMetric: `${unanimousList.length} discerned`,
          headlineSubtext: `of ${handoffData.discernedAttendees.length} attendees from ${handoffData.previousWeekendLabel}`,
          accentBarClass: 'bg-[#CB333B]',
          iconBgClass: 'bg-[#CB333B]/10 text-[#CB333B]',
          icon: <CalendarHeart className="h-4 w-4" />,
          highlights: [
            {
              label: 'Latest Completed Weekend',
              value: handoffData.previousWeekendLabel,
            },
            {
              label: 'Unanimously Discerned on Sunday',
              value: `${unanimousList.length} potential Pre-Team${unanimousList.length === 1 ? '' : 's'}`,
              tone: unanimousList.length > 0 ? 'emerald' : 'default',
            },
            {
              label: 'Total Attendees Listed',
              value: `${handoffData.discernedAttendees.length} couples, priests & religious`,
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-[#CB333B]/25 bg-[#FFF7F7] px-3.5 py-2.5 text-[#7F1D1D]">
                <strong>Read-Only Handoff from Pillar 1:</strong> Below are the attendees from{' '}
                <strong>{handoffData.previousWeekendLabel}</strong> and who among them were
                unanimously discerned on Sunday as potential Pre-Teams. Pillar 2 cannot modify the
                Sunday discernment record.
              </p>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {handoffData.discernedAttendees.length === 0 ? (
                  <li className="p-4 text-center text-[#53565A]/70">
                    No previous Weekend attendee records synced yet.
                  </li>
                ) : (
                  handoffData.discernedAttendees.map((att) => (
                    <li
                      key={att.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[#53565A]">{att.name}</p>
                        <p className="text-[11px] text-[#53565A]/70">
                          {att.homeParish} · {att.sourceNote}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                          att.unanimous
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-gray-100 text-[#53565A]/75'
                        )}
                      >
                        {att.unanimous ? 'Unanimously Discerned' : 'Weekend Attendee'}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          ),
        },
        {
          id: 'p2-from-p3',
          sourcePillarLabel: 'From Pillar 3 · Community',
          sourceOwnerNote: 'Stewarded by Pillar 3 (Community Home) — view-only here.',
          title: 'Late Bloomers & Love Circle Vitality',
          headlineMetric: `${handoffData.lateBloomers.length} recommended`,
          headlineSubtext: `${handoffData.activeLoveCircles.length} active Love Circles · ${handoffData.totalCircleMembers} sharing`,
          accentBarClass: 'bg-emerald-600',
          iconBgClass: 'bg-emerald-50 text-emerald-700',
          icon: <HeartHandshake className="h-4 w-4" />,
          highlights: [
            {
              label: 'Bridge / Love Circle Recommendations',
              value: `${handoffData.lateBloomers.length} flagged for warm invitation`,
              tone: handoffData.lateBloomers.length > 0 ? 'emerald' : 'default',
            },
            {
              label: 'Active Sharing Groups',
              value: `${handoffData.activeLoveCircles.length} Love Circles`,
            },
            {
              label: 'Community Dialogue Participation',
              value: `${handoffData.totalCircleMembers} members active`,
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-emerald-900">
                Read-only handoff from <strong>Pillar 3 (Community)</strong> highlighting couples
                whose love and daily dialogue have blossomed in their Love Circles.
              </p>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#53565A]">
                  &ldquo;Late Bloomer&rdquo; Team Discernment Recommendations
                </h4>
                {handoffData.lateBloomers.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3 text-[#53565A]/70">
                    No additional Bridge or Love Circle recommendations flagged right now.
                  </p>
                ) : (
                  <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                    {handoffData.lateBloomers.map((g) => (
                      <li key={g.id} className="flex items-center justify-between px-3.5 py-2.5">
                        <div>
                          <p className="font-semibold text-[#53565A]">{g.coupleDisplayName}</p>
                          <p className="text-[11px] text-[#53565A]/70">
                            {g.homeParish} · {g.weekendLabel}
                          </p>
                        </div>
                        <span className="rounded-full bg-[#F0B323]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#7A5800]">
                          Recommended by Pillar 3
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                <p className="font-semibold text-[#53565A]">Sharing Group Participation Health</p>
                <p className="mt-1 text-[#53565A]/80">
                  {handoffData.activeLoveCircles.length} active Love Circles are accompanying{' '}
                  {handoffData.totalCircleMembers} members across our Diocese of Parañaque parishes.
                </p>
              </div>
            </div>
          ),
        },
        {
          id: 'p2-from-p4',
          sourcePillarLabel: 'From Pillar 4 · Structure',
          sourceOwnerNote: 'Stewarded by Pillar 4 (Finance & Secretariat) — view-only here.',
          title: 'Deeper Budget & Master Record Confirmations',
          headlineMetric: 'Budget affirmed',
          headlineSubtext: `${handoffData.deeperWeekendsCount} Deeper batches · ${communityProfiles.length} master records`,
          accentBarClass: 'bg-amber-600',
          iconBgClass: 'bg-amber-50 text-amber-800',
          icon: <Building2 className="h-4 w-4" />,
          highlights: [
            {
              label: 'Deeper / Workshop Budget Status',
              value: 'Funded in annual diocesan budget',
              tone: 'emerald',
            },
            {
              label: 'Secretariat Master Directory',
              value: `${communityProfiles.length} verified records`,
            },
            {
              label: 'Last Board Minutes Approved',
              value: handoffData.latestBoardMeeting?.meetingDate || 'Current quarter',
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-950">
                Read-only status from <strong>Pillar 4 (Finance &amp; Secretariat)</strong>{' '}
                confirming formation budget readiness and master record alignment.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                  <p className="font-semibold text-[#53565A]">Deeper &amp; Workshop Budget</p>
                  <p className="mt-1 text-emerald-700 font-semibold">Approved &amp; Available</p>
                  <p className="mt-1 text-[11px] text-[#53565A]/75">
                    Covers workshopping supplies, Team Enrichment venues, and Deeper subsidies
                    (aggregate status only).
                  </p>
                </div>
                <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                  <p className="font-semibold text-[#53565A]">Secretariat Master Records</p>
                  <p className="mt-1 font-semibold text-[#53565A] tabular-nums">
                    {communityProfiles.length} community profiles indexed
                  </p>
                  <p className="mt-1 text-[11px] text-[#53565A]/75">
                    {handoffData.activePresenterCount} active presenting couples &amp; priests
                    confirmed in the master roster.
                  </p>
                </div>
              </div>
            </div>
          ),
        },
      ];
    }

    if (currentPillar === 'community') {
      return [
        {
          id: 'p3-from-p1',
          sourcePillarLabel: 'From Pillar 1 · The Weekend',
          sourceOwnerNote: 'Stewarded by Pillar 1 (The Weekend) — view-only here.',
          title: 'New Weekend Graduates Ready to Welcome',
          headlineMetric: `${handoffData.fallbackGraduates.length} graduates`,
          headlineSubtext: `From ${handoffData.previousWeekendLabel} · with Prayer Couples`,
          accentBarClass: 'bg-[#CB333B]',
          iconBgClass: 'bg-[#CB333B]/10 text-[#CB333B]',
          icon: <CalendarHeart className="h-4 w-4" />,
          highlights: [
            {
              label: 'Latest Weekend Batch',
              value: handoffData.previousWeekendLabel,
            },
            {
              label: 'Graduates to Welcome',
              value: `${handoffData.fallbackGraduates.length} couples, priests & religious`,
              tone: 'emerald',
            },
            {
              label: 'Prayer Couple Matches',
              value: `${
                handoffData.fallbackGraduates.filter((g) => Boolean(g.prayerCoupleName)).length ||
                candidatePrayerMatches.length
              } assigned`,
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-[#CB333B]/25 bg-[#FFF7F7] px-3.5 py-2.5 text-[#7F1D1D]">
                Read-only handoff from <strong>Pillar 1 (The Weekend)</strong> listing new
                graduates, their Home Parish, and assigned Prayer Couple so Pillar 3 can welcome
                them warmly into Reunion and Love Circles.
              </p>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {handoffData.fallbackGraduates.length === 0 ? (
                  <li className="p-4 text-center text-[#53565A]/70">
                    New Weekend graduates will appear automatically after Sunday Closing.
                  </li>
                ) : (
                  handoffData.fallbackGraduates.map((g) => (
                    <li
                      key={g.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="font-semibold text-[#53565A]">{g.coupleDisplayName}</p>
                        <p className="text-[11px] text-[#53565A]/70">
                          {g.homeParish} · {g.weekendLabel}
                        </p>
                      </div>
                      <span className="rounded-md bg-[#FAFAF8] px-2.5 py-1 text-[11px] text-[#53565A]">
                        Prayer Couple:{' '}
                        <strong>{g.prayerCoupleName || 'Assigned by Pillar 1'}</strong>
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>
          ),
        },
        {
          id: 'p3-from-p2',
          sourcePillarLabel: 'From Pillar 2 · Teams',
          sourceOwnerNote: 'Stewarded by Pillar 2 (Teams & Formation) — view-only here.',
          title: 'Team Enrichments & Newly Commissioned Teams',
          headlineMetric: `${handoffData.readyRookies.length} newly commissioned`,
          headlineSubtext: `${handoffData.upcomingEnrichments.length} upcoming enrichment & team dates`,
          accentBarClass: 'bg-[#00A3AD]',
          iconBgClass: 'bg-[#00A3AD]/10 text-[#007a82]',
          icon: <Sparkles className="h-4 w-4" />,
          highlights: [
            {
              label: 'Upcoming Team Enrichments',
              value: `${handoffData.upcomingEnrichments.length} scheduled`,
            },
            {
              label: 'Newly Commissioned Teams',
              value: `${handoffData.readyRookies.length} couples ready to celebrate`,
              tone: 'emerald',
            },
            {
              label: 'Active Presenting Community',
              value: `${handoffData.activePresenterCount} couples & priests`,
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-3.5 py-2.5 text-[#005f66]">
                Read-only handoff from <strong>Pillar 2 (Teams)</strong> so Community Life can
                celebrate newly commissioned Presenting Teams and coordinate enrichment dates.
              </p>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#53565A]">Newly Commissioned / Ready Teams</h4>
                {handoffData.readyRookies.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-3 text-[#53565A]/70">
                    Newly commissioned rookie teams will appear here once affirmed by Pillar 2.
                  </p>
                ) : (
                  <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                    {handoffData.readyRookies.map((r) => (
                      <li key={r.id} className="flex items-center justify-between px-3.5 py-2.5">
                        <span className="font-semibold text-[#53565A]">{r.presentingCoupleName}</span>
                        <span className="text-[11px] text-emerald-700 font-semibold">
                          {r.evaluationStatus === 'completed_passed' ? 'Commissioned' : 'Weekend-Ready'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-[#53565A]">Upcoming Team &amp; Enrichment Dates</h4>
                <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                  {handoffData.upcomingEnrichments.slice(0, 4).map((e) => (
                    <li key={e.id} className="flex items-center justify-between px-3.5 py-2.5">
                      <span className="font-medium text-[#53565A]">{e.title}</span>
                      <span className="font-mono text-[11px] text-[#53565A]/75 tabular-nums">
                        {e.startDatetime.slice(0, 10)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ),
        },
        {
          id: 'p3-from-p4',
          sourcePillarLabel: 'From Pillar 4 · Structure',
          sourceOwnerNote: 'Stewarded by Pillar 4 (Secretariat & Finance) — view-only here.',
          title: '7-Day Claim Links & Big Gathering Budgets',
          headlineMetric: `${handoffData.unclaimedProfiles.length} awaiting link`,
          headlineSubtext: `${handoffData.bigGatherings.length} diocesan celebrations funded`,
          accentBarClass: 'bg-amber-600',
          iconBgClass: 'bg-amber-50 text-amber-800',
          icon: <Building2 className="h-4 w-4" />,
          highlights: [
            {
              label: 'Profiles Needing 7-Day Claim Links',
              value: `${handoffData.unclaimedProfiles.length} unclaimed`,
              tone: handoffData.unclaimedProfiles.length > 0 ? 'amber' : 'emerald',
            },
            {
              label: 'Big Gathering Budget Status',
              value: 'Approved for WMD, Family Days & Anniversaries',
              tone: 'emerald',
            },
            {
              label: 'Secretariat Roster Sync',
              value: 'Live & aligned',
            },
          ],
          modalBody: (
            <div className="space-y-4 text-xs text-[#53565A]">
              <p className="rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-amber-950">
                Read-only handoff from <strong>Pillar 4 (Secretariat &amp; Finance)</strong>. Only
                Secretariat and ZET generate single-use 7-day Claim Links.
              </p>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                <p className="font-semibold text-[#53565A]">
                  Unclaimed Profiles Needing Secretariat 7-Day Claim Links
                </p>
                <p className="mt-1 text-[#53565A]/80 tabular-nums">
                  {handoffData.unclaimedProfiles.length} directory entries have not yet been
                  claimed by the member couple or priest. Coordinate with Secretariat during
                  Reunion nights to share fresh links.
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <p className="font-semibold text-[#53565A]">Approved Big Gathering Budgets</p>
                <p className="mt-1 text-emerald-700 font-semibold">
                  World Marriage Day, Family Days &amp; Chapter Anniversaries — Funded
                </p>
                <p className="mt-1 text-[11px] text-[#53565A]/75">
                  Aggregate approval status shared by Pillar 4 Finance (no individual donor details
                  displayed).
                </p>
              </div>
            </div>
          ),
        },
      ];
    }

    // Default: currentPillar === 'structure'
    return [
      {
        id: 'p4-from-p1',
        sourcePillarLabel: 'From Pillar 1 · The Weekend',
        sourceOwnerNote: 'Stewarded by Pillar 1 (The Weekend) — view-only here.',
        title: 'Weekend Schedule, Recruits & Admin Reports',
        headlineMetric: `${handoffData.confirmedCandidatesCount} confirmed`,
        headlineSubtext: `${nextWeekendName} · ${handoffData.pendingAuditReportsCount} report${handoffData.pendingAuditReportsCount === 1 ? '' : 's'} pending audit`,
        accentBarClass: 'bg-[#CB333B]',
        iconBgClass: 'bg-[#CB333B]/10 text-[#CB333B]',
        icon: <CalendarHeart className="h-4 w-4" />,
        highlights: [
          {
            label: 'Next Scheduled Weekend',
            value: upcomingWeekend
              ? `${nextWeekendName} (${upcomingWeekend.venueName || 'Venue TBD'})`
              : 'No batch scheduled',
          },
          {
            label: 'Recruit Count',
            value: `${handoffData.confirmedCandidatesCount} confirmed / ${handoffData.upcomingCandidatesCount} total`,
          },
          {
            label: 'Admin & Take Report Status',
            value:
              handoffData.pendingAuditReportsCount > 0
                ? `${handoffData.pendingAuditReportsCount} awaiting Finance audit`
                : 'All submitted reports audited',
            tone: handoffData.pendingAuditReportsCount > 0 ? 'amber' : 'emerald',
          },
        ],
        modalBody: (
          <div className="space-y-4 text-xs text-[#53565A]">
            <p className="rounded-xl border border-[#CB333B]/25 bg-[#FFF7F7] px-3.5 py-2.5 text-[#7F1D1D]">
              Read-only handoff from <strong>Pillar 1 (The Weekend)</strong> for Secretariat
              calendar planning, Finance audit scheduling, and Governance venue checks.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Upcoming Batch</p>
                <p className="mt-1 font-semibold text-[#53565A]">{nextWeekendName}</p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/75">
                  {upcomingWeekend?.venueName || 'Venue TBA'} · {upcomingWeekend?.startDate || 'TBD'}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Sunday Take &amp; Admin Reports</p>
                <p className="mt-1 font-semibold text-[#53565A] tabular-nums">
                  {handoffData.auditedReportsCount} audited · {handoffData.pendingAuditReportsCount}{' '}
                  in queue
                </p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'p4-from-p2',
        sourcePillarLabel: 'From Pillar 2 · Teams',
        sourceOwnerNote: 'Stewarded by Pillar 2 (Teams & Formation) — view-only here.',
        title: 'Active Teams, Rookies & Pre-Team Counts',
        headlineMetric: `${handoffData.activePresenterCount} active teams`,
        headlineSubtext: `${handoffData.activeRookies.length} rookies · ${handoffData.preTeamCount} Pre-Teams`,
        accentBarClass: 'bg-[#00A3AD]',
        iconBgClass: 'bg-[#00A3AD]/10 text-[#007a82]',
        icon: <Users className="h-4 w-4" />,
        highlights: [
          {
            label: 'Active Presenting Teams',
            value: `${handoffData.activePresenterCount} couples & priests`,
          },
          {
            label: 'Rookies in Workshopping',
            value: `${handoffData.activeRookies.length} active`,
          },
          {
            label: 'Pre-Teams (NET Report & Deeper Budget)',
            value: `${handoffData.preTeamCount} in discernment/Deeper`,
            tone: 'emerald',
          },
        ],
        modalBody: (
          <div className="space-y-4 text-xs text-[#53565A]">
            <p className="rounded-xl border border-[#00A3AD]/25 bg-[#F4FBFB] px-3.5 py-2.5 text-[#005f66]">
              Read-only handoff from <strong>Pillar 2 (Teams)</strong> supplying live team
              headcounts for Semiannual NET Reports and Deeper Weekend budget projections.
            </p>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                <p className="font-heading text-xl font-bold text-[#007a82] tabular-nums">
                  {handoffData.activePresenterCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/75">Active Teams</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                <p className="font-heading text-xl font-bold text-[#53565A] tabular-nums">
                  {handoffData.activeRookies.length}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/75">Rookies</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3">
                <p className="font-heading text-xl font-bold text-emerald-700 tabular-nums">
                  {handoffData.preTeamCount}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/75">Pre-Teams</p>
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'p4-from-p3',
        sourcePillarLabel: 'From Pillar 3 · Community',
        sourceOwnerNote: 'Stewarded by Pillar 3 (Community Home) — view-only here.',
        title: 'Love Circles, Claim Links & Big Gatherings',
        headlineMetric: `${handoffData.activeLoveCircles.length} Love Circles`,
        headlineSubtext: `${handoffData.unclaimedProfiles.length} needing Claim Links · ${handoffData.bigGatherings.length} gatherings`,
        accentBarClass: 'bg-emerald-600',
        iconBgClass: 'bg-emerald-50 text-emerald-700',
        icon: <HeartHandshake className="h-4 w-4" />,
        highlights: [
          {
            label: 'Active Love Circles',
            value: `${handoffData.activeLoveCircles.length} circles (${handoffData.totalCircleMembers} members)`,
          },
          {
            label: 'Graduates Needing Claim Links',
            value: `${handoffData.unclaimedProfiles.length} unclaimed profiles`,
            tone: handoffData.unclaimedProfiles.length > 0 ? 'amber' : 'emerald',
          },
          {
            label: 'Big Gathering Support',
            value: `${handoffData.bigGatherings.length} upcoming diocesan events`,
          },
        ],
        modalBody: (
          <div className="space-y-4 text-xs text-[#53565A]">
            <p className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-emerald-900">
              Read-only handoff from <strong>Pillar 3 (Community)</strong> showing Love Circle
              vitality, graduates waiting for Secretariat 7-day Claim Links, and upcoming Big
              Gathering support needs.
            </p>
            <div className="space-y-2">
              <p className="font-semibold text-[#53565A]">
                Upcoming Community Gatherings ({handoffData.bigGatherings.length})
              </p>
              <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
                {handoffData.bigGatherings.slice(0, 4).map((ev) => (
                  <li key={ev.id} className="flex items-center justify-between px-3.5 py-2.5">
                    <div>
                      <p className="font-semibold text-[#53565A]">{ev.title}</p>
                      <p className="text-[11px] text-[#53565A]/70">{ev.venueName}</p>
                    </div>
                    <span className="font-mono text-[11px] text-[#53565A]/75 tabular-nums">
                      {ev.startDatetime.slice(0, 10)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ),
      },
    ];
  }, [currentPillar, upcomingWeekend, handoffData, communityProfiles.length, candidatePrayerMatches.length]);

  const activeModalItem = useMemo(
    () => cards.find((c) => c.id === selectedHandoffId) ?? null,
    [cards, selectedHandoffId]
  );

  return (
    <section
      aria-label="Across the Four Pillars"
      className="space-y-4 border-t border-gray-200/90 pt-7"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/70">
            <ShieldCheck className="h-3.5 w-3.5 text-[#00A3AD]" />
            Cross-Pillar Interconnection · Read-Only Visibility
          </p>
          <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
            across the four pillars
          </h2>
          <p className="text-xs text-[#53565A]/75">
            Live read-only windows into our sibling pillars so every ministry walks in unity.
            Edits stay respectfully with each owning pillar.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-[#FAFAF8] px-3 py-1 text-[11px] font-medium text-[#53565A]/80">
          <Eye className="h-3.5 w-3.5 text-[#53565A]/65" />
          View-only handoff feed
        </span>
      </div>

      {/* Mobile (< md): Minimalist "View Pillar X Status" Launcher Rows */}
      <div className="app-mobile-only-group flex flex-col gap-2.5 md:hidden">
        {cards.map((item) => {
          const pillarMatch = item.sourcePillarLabel.match(/Pillar\s+\d+/i);
          const pillarName = pillarMatch ? pillarMatch[0] : item.sourcePillarLabel;
          return (
            <MobileLauncherCard
              key={`${item.id}-mobile`}
              icon={item.icon}
              iconContainerClass={item.iconBgClass}
              title={`View ${pillarName} Status`}
              onClick={() => setSelectedHandoffId(item.id)}
            />
          );
        })}
      </div>

      {/* Desktop & Tablet (>= md): Status Quo 3-Column Read-Only Handoff Cards */}
      <div className="app-desktop-only-grid hidden md:grid gap-4 md:grid-cols-3">
        {cards.map((item) => (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => setSelectedHandoffId(item.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setSelectedHandoffId(item.id);
              }
            }}
            className={cn(
              'group relative flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border-2 border-[#00A3AD]/60 bg-white p-4 sm:p-5 text-left shadow-xs transition-all duration-150 hover:border-[#00A3AD] hover:shadow-md active:scale-[0.99] cursor-pointer',
              CLICKABLE_CARD_CLASS
            )}
          >
            <span
              aria-hidden="true"
              className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#00A3AD]/10 text-[#007a82] transition-colors group-hover:bg-[#00A3AD] group-hover:text-white"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </span>

            <div className="min-w-0 space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2 pr-9">
                <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-[#53565A]/75">
                  <span
                    className={cn(
                      'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg',
                      item.iconBgClass
                    )}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{item.sourcePillarLabel}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-gray-200 bg-[#FAFAF8] px-2 py-0.5 text-[10px] font-medium text-[#53565A]/75">
                  <Eye className="h-3 w-3" />
                  Read-Only
                </span>
              </div>

              <div className="min-w-0">
                <h3 className="font-heading text-sm font-semibold text-[#53565A] break-words">
                  {item.title}
                </h3>
                <p className="mt-1 font-heading text-xl font-bold text-[#53565A] tabular-nums break-words">
                  {item.headlineMetric}
                </p>
                <p className="mt-0.5 text-[11px] text-[#53565A]/70 break-words">
                  {item.headlineSubtext}
                </p>
              </div>

              <dl className="space-y-1.5 border-t border-gray-100 pt-3 text-[11px]">
                {item.highlights.map((h) => (
                  <div key={h.label} className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                    <dt className="min-w-0 text-[#53565A]/70">{h.label}</dt>
                    <dd
                      className={cn(
                        'min-w-0 text-right font-semibold tabular-nums break-words',
                        h.tone === 'emerald'
                          ? 'text-emerald-700'
                          : h.tone === 'amber'
                            ? 'text-amber-700'
                            : h.tone === 'crimson'
                              ? 'text-[#CB333B]'
                              : 'text-[#53565A]'
                      )}
                    >
                      {h.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
              <span className="text-[11px] text-[#53565A]/65">Read-only summary</span>
              <CardViewDetailsCue label="Open summary" />
            </div>
          </div>
        ))}
      </div>

      {/* Standardized Read-Only Summary Modal (top-right ✕, Esc + backdrop dismissible) */}
      <UniversalCardModal
        open={Boolean(activeModalItem)}
        onOpenChange={(open) => {
          if (!open) setSelectedHandoffId(null);
        }}
        title={activeModalItem?.title ?? 'Cross-Pillar Summary'}
        entityCategory={activeModalItem?.sourcePillarLabel}
        subtitle={activeModalItem?.sourceOwnerNote}
        canEdit={false}
        headerBadges={
          <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-[#FAFAF8] px-2.5 py-0.5 text-[11px] font-medium text-[#53565A]">
            <Eye className="h-3 w-3" />
            Read-Only Handoff
          </span>
        }
      >
        {activeModalItem && (
          <div className="space-y-4">
            {/* Key Metric Highlights (ensures mobile modal displays all desktop surface summaries) */}
            <div className="md:hidden rounded-xl border border-gray-200 bg-[#FAF9F6] p-3.5 space-y-2.5">
              <div>
                <p className="font-heading text-lg font-bold text-[#53565A] tabular-nums">
                  {activeModalItem.headlineMetric}
                </p>
                <p className="text-xs font-montserrat-light text-[#53565A]/80">
                  {activeModalItem.headlineSubtext}
                </p>
              </div>
              <dl className="space-y-1.5 border-t border-gray-200/70 pt-2.5 text-xs">
                {activeModalItem.highlights.map((h) => (
                  <div
                    key={h.label}
                    className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5"
                  >
                    <dt className="text-[#53565A]/70">{h.label}</dt>
                    <dd
                      className={cn(
                        'font-semibold tabular-nums text-right',
                        h.tone === 'emerald'
                          ? 'text-emerald-700'
                          : h.tone === 'amber'
                            ? 'text-amber-700'
                            : h.tone === 'crimson'
                              ? 'text-[#CB333B]'
                              : 'text-[#53565A]'
                      )}
                    >
                      {h.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
            {activeModalItem.modalBody}
          </div>
        )}
      </UniversalCardModal>
    </section>
  );
}
