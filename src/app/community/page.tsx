'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CalendarHeart,
  Eye,
  HeartHandshake,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  StatCard,
  WwmeWatermark,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { SundayProgramCard } from '@/components/weekend/SundayProgramCard';
import { BridgingFunnelAndMilestones } from '@/components/community/BridgingFunnelAndMilestones';
import { PastoralCareAlertsCard } from '@/components/community/PastoralCareAlertsCard';
import { CommunityProfileApprovalsQueue } from '@/components/roster/CommunityProfileApprovalsQueue';
import { getNextUpcomingWeekend } from '@/lib/utils';

export default function PillarCommunityPage() {
  const { canEditPillar } = usePermissions();
  const canManage = canEditPillar('pillar_community');
  const [activeLoveCircleId, setActiveLoveCircleId] = useUrlModalState('love_circle');
  const [activeDomainModal, setActiveDomainModal] = useUrlModalState('community_domain');

  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const weekends = useCommunioStore((s) => s.weekends);

  const upcomingWeekend = getNextUpcomingWeekend(weekends) ?? weekends[0];
  const selectedLoveCircle =
    loveCircles.find((lc) => lc.id === activeLoveCircleId) ?? null;

  const enrichmentDocs = libraryDocuments.filter(
    (d) => d.category === 'enrichment_module'
  );
  const communityGatherings = communityEvents.filter(
    (e) => e.eventType === 'enrichment_session' || e.eventType === 'family_day'
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="emerald"
                size="sm"
                icon={<HeartHandshake className="h-3.5 w-3.5" />}
                target={{
                  kind: 'info',
                  category: 'canonical pillar',
                  title: 'Pillar 3: Community (Sunday Night Couples & Priests)',
                  subtitle: 'Diocese of Parañaque • Post-Weekend & Love Circles',
                  summary:
                    'Nurtures encountered couples and priests through 4th-Night Reunions, Baby Dialogue Journeys, Love Circles, and diocesan celebrations.',
                }}
              >
                Pillar 3: Community (Sunday Night Couples &amp; Priests)
              </EntityTagButton>
              {!canManage && (
                <EntityTagButton
                  variant="yellow"
                  size="sm"
                  icon={<Eye className="h-3.5 w-3.5 text-[#CB333B]" />}
                  target={{
                    kind: 'info',
                    category: 'access scope',
                    title: 'View-Only Mode',
                    subtitle: 'Managed by Pillar 3 (Community) & ZET',
                    summary:
                      'Community life summaries, Love Circles, and events are viewable by all verified members; editing requires Pillar 3 or ZET credentials.',
                  }}
                >
                  View-Only Mode
                </EntityTagButton>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-montserrat-medium lowercase text-[#53565A] sm:text-3xl">
              sunday night community &amp; love circles
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Nurturing encountered couples, priests, and religious through 4th-Night reunions, Love Circles (Living Cells), 90-Day Dialogue Journeys, LCDJ enrichments, and diocesan celebrations. Tap any card or Love Circle to open its full details.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/library">
              <Button variant="primary" size="sm">
                Enrichment Library <ArrowRight className="h-4 w-4 text-[#F0B323]" />
              </Button>
            </Link>
            <Link href="/roster">
              <Button variant="outline" size="sm">
                <Users className="h-4 w-4 text-[#00A3AD]" />
                Community Roster
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Love Circles"
          value={String(loveCircles.length)}
          subtext="Parish sharing groups & Living Cells"
          accent="emerald"
          icon={<HeartHandshake className="h-5 w-5" />}
        />
        <StatCard
          label="Community Profiles"
          value={String(communityProfiles.length)}
          subtext="Couples, priests & consecrated religious"
          accent="teal"
          icon={<Users className="h-5 w-5" />}
        />
        <StatCard
          label="LCDJ Enrichment Guides"
          value={String(enrichmentDocs.length)}
          subtext="Gifted to Give, 50th Anniversary & more"
          accent="yellow"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Community Gatherings"
          value={String(communityGatherings.length)}
          subtext="Family Day, WMD & Jubilee rallies"
          accent="red"
          icon={<CalendarHeart className="h-5 w-5" />}
        />
      </div>

      {/* Continuity Pillar & ZET Profile Change Approval Queue */}
      <CommunityProfileApprovalsQueue />

      {/* Sunday Twin-Event Engine: Pillar 3 Pre-Salubong Enrichment Ownership */}
      {upcomingWeekend && <SundayProgramCard weekend={upcomingWeekend} compact />}

      {/* 4 Core Domains of Pillar 3: Community — All Clickable Pop-Up Dossiers */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card
          accentStrip="red"
          role="button"
          tabIndex={0}
          onClick={() => setActiveDomainModal('accompaniment')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveDomainModal('accompaniment');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#CB333B]" />
              1. Post-Weekend Accompaniment (4th-Night / 1st Reunion)
            </CardTitle>
            <CardDescription>
              Coordinate the 4th-Night reunion with the presenting team &amp; priest and launch each batch&apos;s 90-day Dialogue Journey.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              Manage reunion dates, dialogue follow-ups, and batch transition into parish Love Circles.
            </span>
            <Link href="/scheduler" onClick={(e) => e.stopPropagation()} className="shrink-0">
              <Button size="sm" variant="outline">
                Calendar <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card
          accentStrip="teal"
          role="button"
          tabIndex={0}
          onClick={() => setActiveDomainModal('love_circles')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveDomainModal('love_circles');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-[#00A3AD]" />
              2. Small Christian Communities (Love Circles / Living Cells)
            </CardTitle>
            <CardDescription>
              Parish sharing groups, group coordinator rosters, and regular monthly dialogue meetings.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5" onClick={(e) => e.stopPropagation()}>
              {loveCircles.slice(0, 6).map((lc) => (
                <EntityTagButton
                  key={lc.id}
                  variant="teal"
                  size="sm"
                  showChevron
                  target={{ kind: 'love_circle', loveCircleId: lc.id, name: lc.name }}
                >
                  {lc.name}
                </EntityTagButton>
              ))}
            </div>
            <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
              <Link href="/roster">
                <Button size="sm" variant="outline">
                  View Community Roster <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card
          accentStrip="yellow"
          role="button"
          tabIndex={0}
          onClick={() => setActiveDomainModal('enrichments')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveDomainModal('enrichments');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#9A7000]" />
              3. Continuing Formation &amp; LCDJ Enrichments
            </CardTitle>
            <CardDescription>
              Diocesan enrichment assemblies, Love Circle Deepen Joint (LCDJ) sessions, and dialogue deepening sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {enrichmentDocs.length} enrichment guides available in the Formation Library.
            </span>
            <Link href="/library" onClick={(e) => e.stopPropagation()} className="shrink-0">
              <Button size="sm" variant="outline">
                Open Library <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card
          accentStrip="orange"
          role="button"
          tabIndex={0}
          onClick={() => setActiveDomainModal('gatherings')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveDomainModal('gatherings');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarHeart className="h-4 w-4 text-[#D0690D]" />
              4. Major Community Gatherings &amp; Roster
            </CardTitle>
            <CardDescription>
              Diocesan Family Day, World Marriage Day celebrations, Jubilee rallies, and anniversary milestones.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              Coordinate diocesan fellowship schedules and maintain encountered couple records.
            </span>
            <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
              <Link href="/scheduler">
                <Button size="sm" variant="outline">
                  Calendar
                </Button>
              </Link>
              <Link href="/roster">
                <Button size="sm" variant="primary">
                  Roster
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bereavement & Pastoral Care Alerts (ZET Priest & Community) */}
      <PastoralCareAlertsCard canManage={canManage} />

      {/* 3-Stage Post-Weekend Bridging Funnel, Milestone Watcher & Baby DJ Cells */}
      <BridgingFunnelAndMilestones canManage={canManage} />

      {/* LIVE LOVE CIRCLE POP-UP DOSSIER */}
      <UniversalCardModal
        open={Boolean(selectedLoveCircle)}
        onOpenChange={(open) => !open && setActiveLoveCircleId(null)}
        modalType="love_circle"
        entityId={selectedLoveCircle?.id}
        entityCategory="Pillar 3 • Love Circle / Living Cell"
        title={selectedLoveCircle?.name ?? 'love circle'}
        subtitle={
          selectedLoveCircle
            ? `${selectedLoveCircle.parishCluster} • ${selectedLoveCircle.meetingCadence}`
            : undefined
        }
        headerBadges={
          selectedLoveCircle && (
            <EntityTagButton
              variant="teal"
              target={{
                kind: 'love_circle',
                loveCircleId: selectedLoveCircle.id,
                name: selectedLoveCircle.name,
              }}
            >
              {selectedLoveCircle.memberCount} Active Members
            </EntityTagButton>
          )
        }
      >
        {selectedLoveCircle && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-1">
                <p className="text-slate-500">Group Coordinator / Host Couple</p>
                <EntityTagButton
                  variant="red"
                  size="sm"
                  showChevron
                  target={{ kind: 'profile', displayName: selectedLoveCircle.leaderCouple }}
                >
                  {selectedLoveCircle.leaderCouple}
                </EntityTagButton>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5">
                <p className="text-slate-500">Current LCDJ Topic</p>
                <p className="mt-1 font-heading text-sm font-semibold text-[#007a82]">
                  {selectedLoveCircle.currentLcdjTopic}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Couples &amp; Priests in this Love Circle
              </p>
              <div className="flex flex-wrap gap-1.5">
                {communityProfiles
                  .filter((p) => p.loveCircleId === selectedLoveCircle.id)
                  .map((m) => (
                    <EntityTagButton
                      key={m.id}
                      variant="slate"
                      size="sm"
                      showChevron
                      target={{ kind: 'profile', profileId: m.id }}
                    >
                      {m.displayName}
                    </EntityTagButton>
                  ))}
                {communityProfiles.filter((p) => p.loveCircleId === selectedLoveCircle.id)
                  .length === 0 && (
                  <p className="text-xs text-slate-500">
                    {selectedLoveCircle.memberCount} members actively sharing in {selectedLoveCircle.parishCluster}.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </UniversalCardModal>

      {/* COMMUNITY DOMAIN POP-UP DOSSIER */}
      <UniversalCardModal
        open={Boolean(activeDomainModal)}
        onOpenChange={(open) => !open && setActiveDomainModal(null)}
        modalType="community_domain"
        entityId={activeDomainModal}
        entityCategory="Pillar 3 • Community Life"
        title={
          activeDomainModal === 'accompaniment'
            ? 'post-weekend accompaniment'
            : activeDomainModal === 'love_circles'
              ? 'parish love circles directory'
              : activeDomainModal === 'enrichments'
                ? 'continuing formation & lcdj sessions'
                : 'major community gatherings'
        }
      >
        {activeDomainModal === 'love_circles' && (
          <div className="space-y-2.5">
            {loveCircles.map((lc) => (
              <div
                key={lc.id}
                onClick={() => {
                  setActiveDomainModal(null);
                  setActiveLoveCircleId(lc.id);
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveDomainModal(null);
                    setActiveLoveCircleId(lc.id);
                  }
                }}
                className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-4 py-3 text-left transition-colors hover:border-[#00A3AD] hover:bg-white"
              >
                <div>
                  <p className="font-heading text-sm font-semibold text-[#53565A]">{lc.name}</p>
                  <p className="text-xs text-slate-500">
                    {lc.parishCluster} • Coordinator: {lc.leaderCouple}
                  </p>
                </div>
                <EntityTagButton
                  variant="teal"
                  target={{ kind: 'love_circle', loveCircleId: lc.id, name: lc.name }}
                >
                  {lc.meetingCadence}
                </EntityTagButton>
              </div>
            ))}
          </div>
        )}
        {activeDomainModal === 'enrichments' && (
          <div className="space-y-2.5">
            {enrichmentDocs.map((doc) => (
              <div
                key={doc.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#53565A]">{doc.title}</p>
                  <p className="text-[11px] text-slate-500">{doc.description}</p>
                </div>
                <Link href="/library">
                  <Button size="sm" variant="outline">
                    Open Guide
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        )}
        {activeDomainModal === 'gatherings' && (
          <div className="space-y-2.5">
            {communityGatherings.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-slate-200 bg-[#FAFAF8] px-4 py-3 text-xs space-y-1"
              >
                <p className="font-heading text-sm font-semibold text-[#53565A]">{ev.title}</p>
                <p className="text-slate-500">
                  {ev.venueName} • {ev.startDatetime.slice(0, 10)}
                </p>
              </div>
            ))}
          </div>
        )}
        {activeDomainModal === 'accompaniment' && (
          <div className="space-y-3 text-sm text-[#53565A]">
            <p className="leading-relaxed">
              Every newly encountered couple and priest is warmly companioned through our 3-stage Post-Weekend Accompaniment Journey:
            </p>
            <ol className="list-decimal space-y-2 pl-5 text-xs sm:text-sm">
              <li>
                <strong>4th-Night / 1st Reunion:</strong> Hosted within 2–3 weeks of the Weekend with the Presenting Team &amp; Priest to celebrate the 90-Day Guarantee Dialogue Journey.
              </li>
              <li>
                <strong>Baby Dialogue Journey (Baby DJ) Cell:</strong> Weekly or bi-weekly sharing circles for the new batch during their first 90 days.
              </li>
              <li>
                <strong>Parish Love Circle Integration:</strong> Joyful welcome into their home parish&apos;s ongoing Small Christian Community.
              </li>
            </ol>
          </div>
        )}
      </UniversalCardModal>
    </div>
  );
}
