'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Coins,
  Eye,
  FolderSync,
  Lock,
  ShieldCheck,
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
import { HistoricalMandatesCsvImportCard } from '@/components/leadership/HistoricalMandatesCsvImportCard';
import { GovernanceSatellitesAndReportCard } from '@/components/structure/GovernanceSatellitesAndReportCard';

export default function PillarStructurePage() {
  const { canEditPillar, canAccessConfidentialVault } = usePermissions();
  const canManage = canEditPillar('pillar_structure');

  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);

  const openActions = actionItems.filter((a) => !a.completed).length;
  const netBalance = ledgerEntries.reduce(
    (sum, e) => sum + (e.entryType === 'income' ? e.amount : -e.amount),
    0
  );
  const passedAudits = safeguardingAudits.filter((a) => a.isCompliant).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="amber">
                <Building2 className="h-3.5 w-3.5" />
                Pillar 4: Structure (&ldquo;The Way We Organize Our Love&rdquo;)
              </Badge>
              {!canManage && (
                <Badge variant="yellow">
                  <Eye className="h-3.5 w-3.5 text-[#CB333B]" />
                  View-Only Mode: Managed by Pillar 4 (Structure)
                </Badge>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-semibold text-[#53565A] sm:text-3xl">
              Executive Administration, Finance &amp; Compliance
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Consolidated command center for Zone Board governance &amp; potluck tables, financial stewardship &amp; P&amp;L ledgers, Secretariat &amp; Outline Library, and Safe Environment compliance.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/leadership/hall-of-servants">
              <Button variant="outline" size="sm">
                Hall of Servants <ArrowRight className="h-3.5 w-3.5 text-[#CB333B]" />
              </Button>
            </Link>
            <Link href="/audit-log">
              <Button variant="primary" size="sm">
                Audit Log <ArrowRight className="h-4 w-4 text-[#F0B323]" />
              </Button>
            </Link>
            <Link href="/library">
              <Button variant="outline" size="sm">
                <BookOpen className="h-4 w-4 text-[#CB333B]" />
                Outline Library
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Zone Board Meetings"
          value={String(boardMeetings.length)}
          subtext={`${openActions} open board action items`}
          accent="yellow"
          icon={<FolderSync className="h-5 w-5" />}
        />
        <StatCard
          label="Stewardship Net Balance"
          value={`₱${netBalance.toLocaleString('en-PH')}`}
          subtext={`${ledgerEntries.length} ledger entries recorded`}
          accent="emerald"
          icon={<Coins className="h-5 w-5" />}
        />
        <StatCard
          label="Outline & Mentality Library"
          value={String(libraryDocuments.length)}
          subtext="Google Docs & formation archives"
          accent="teal"
          icon={<BookOpen className="h-5 w-5" />}
        />
        <StatCard
          label="Safe Environment Audits"
          value={`${passedAudits}/${safeguardingAudits.length}`}
          subtext="RA 10173 & venue compliance"
          accent="red"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
      </div>

      {/* 4 Consolidated Structure Domains */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card accentStrip="yellow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderSync className="h-4 w-4 text-[#9A7000]" />
              1. Zone Board Governance &amp; Calendar
            </CardTitle>
            <CardDescription>
              Board meeting schedules, agendas, minutes archives, and action item tracking.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {boardMeetings.length} meetings archived • {openActions} open action items.
            </span>
            <Link href="/scheduler" className="shrink-0">
              <Button size="sm" variant="primary">
                Master Calendar <ArrowRight className="h-3.5 w-3.5 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card accentStrip="teal">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-[#00A3AD]" />
              2. Financial Stewardship &amp; Accountability
            </CardTitle>
            <CardDescription>
              Annual operating budget, Weekend P&amp;L closeouts, voluntary love offerings, and diocesan stewardship.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              Current recorded net balance: <strong>₱{netBalance.toLocaleString('en-PH')}</strong> ({ledgerEntries.length} entries).
            </span>
            <Link href="/" className="shrink-0">
              <Button size="sm" variant="outline">
                Overview <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card accentStrip="orange">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-[#D0690D]" />
              3. Secretariat, Roster &amp; Outline Library
            </CardTitle>
            <CardDescription>
              Master community roster vetting, official correspondence, and the Google Docs Outline &amp; Mentality Library.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {libraryDocuments.length} official documents &amp; outlines indexed.
            </span>
            <div className="flex flex-wrap gap-2">
              <Link href="/roster">
                <Button size="sm" variant="outline">
                  Member Roster
                </Button>
              </Link>
              <Link href="/library">
                <Button size="sm" variant="outline">
                  Library
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card accentStrip="red">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#CB333B]" />
              4. Safe Environment &amp; Tamper-Evident Audit Log
              {!canAccessConfidentialVault && (
                <Lock className="h-3.5 w-3.5 text-[#53565A]/50" />
              )}
            </CardTitle>
            <CardDescription>
              Diocesan/Asian Secretariat safeguarding protocols, venue safe-environment audits, RA 10173 data privacy compliance, and cryptographic audit logs.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {passedAudits} of {safeguardingAudits.length} venue checklists verified.
            </span>
            <Link href="/audit-log" className="shrink-0">
              <Button size="sm" variant="primary">
                Open Audit Log <ArrowRight className="h-3.5 w-3.5 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 90-Day Mandate Expiration Watcher, Satellite Units & Biannual NET Report */}
      <GovernanceSatellitesAndReportCard canManage={canManage} />

      {/* Retroactive NET, ZET & Pillar Leadership CSV Bulk Import */}
      <HistoricalMandatesCsvImportCard canManage={canManage} />
    </div>
  );
}
