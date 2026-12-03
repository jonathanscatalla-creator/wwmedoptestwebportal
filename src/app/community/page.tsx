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
import { SundayProgramCard } from '@/components/weekend/SundayProgramCard';
import { BridgingFunnelAndMilestones } from '@/components/community/BridgingFunnelAndMilestones';
import { PastoralCareAlertsCard } from '@/components/community/PastoralCareAlertsCard';
import { CommunityProfileApprovalsQueue } from '@/components/roster/CommunityProfileApprovalsQueue';
import { getNextUpcomingWeekend } from '@/lib/utils';

export default function PillarCommunityPage() {
  const { canEditPillar } = usePermissions();
  const canManage = canEditPillar('pillar_community');

  const loveCircles = useCommunioStore((s) => s.loveCircles);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const communityEvents = useCommunioStore((s) => s.communityEvents);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const weekends = useCommunioStore((s) => s.weekends);

  const upcomingWeekend = getNextUpcomingWeekend(weekends) ?? weekends[0];

  const enrichmentDocs = libraryDocuments.filter(
    (d) => d.category === 'enrichment_module'
  );
  const communityGatherings = communityEvents.filter(
    (e) => e.eventType === 'enrichment_session' || e.eventType === 'family_day'
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emerald">
                <HeartHandshake className="h-3.5 w-3.5" />
                Pillar 3: Community (Sunday Night Couples &amp; Priests)
              </Badge>
              {!canManage && (
                <Badge variant="yellow">
                  <Eye className="h-3.5 w-3.5 text-[#CB333B]" />
                  View-Only Mode: Managed by Pillar 3 (Community)
                </Badge>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Sunday Night Community &amp; Love Circles
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Nurturing encountered couples, priests, and religious through 4th-Night / 1st Reunions, Love Circles (Living Cells), 90-Day Dialogue Journeys, LCDJ enrichments, and diocesan celebrations.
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
      </div>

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
          label="LCDJ Enrichment Modules"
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

      {/* 4 Core Domains of Pillar 3: Community */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card accentStrip="red">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#CB333B]" />
              1. Post-Weekend Accompaniment (4th-Night / 1st Reunion)
            </CardTitle>
            <CardDescription>
              Orchestrate the 4th-Night reunion with the presenting team &amp; priest and launch each batch&apos;s 90-day Dialogue Journey.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              Manage reunion dates, dialogue follow-ups, and batch transition into parish Love Circles.
            </span>
            <Link href="/scheduler" className="shrink-0">
              <Button size="sm" variant="outline">
                Calendar <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card accentStrip="teal">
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
            <div className="flex flex-wrap gap-1.5">
              {loveCircles.slice(0, 6).map((lc) => (
                <Badge key={lc.id} variant="teal">
                  {lc.name}
                </Badge>
              ))}
            </div>
            <div className="flex justify-end">
              <Link href="/roster">
                <Button size="sm" variant="outline">
                  View Community Roster <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#9A7000]" />
              3. Continuing Formation &amp; LCDJ Enrichments
            </CardTitle>
            <CardDescription>
              Diocesan enrichment assemblies, Love Circle Deepen Joint (LCDJ) modules, and dialogue deepening sessions.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {enrichmentDocs.length} enrichment modules available in the Formation Library.
            </span>
            <Link href="/library" className="shrink-0">
              <Button size="sm" variant="outline">
                Open Library <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card accentStrip="orange">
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
            <div className="flex flex-wrap gap-2">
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
    </div>
  );
}
