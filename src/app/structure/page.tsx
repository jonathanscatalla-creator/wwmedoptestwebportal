'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Coins,
  Eye,
  FolderSync,
  Lock,
  ShieldCheck,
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
import { MASKED_VALUE, useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { HistoricalMandatesCsvImportCard } from '@/components/leadership/HistoricalMandatesCsvImportCard';
import { GovernanceSatellitesAndReportCard } from '@/components/structure/GovernanceSatellitesAndReportCard';

export default function PillarStructurePage() {
  const { canEditPillar, canAccessConfidentialVault } = usePermissions();
  const canManage = canEditPillar('pillar_structure');
  const financePerms = useEntityPermissions('financial_transaction');
  const docPerms = useEntityPermissions('board_document');

  const [activeStructureModal, setActiveStructureModal] = useUrlModalState('structure');

  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);

  const openActions = actionItems.filter((a) => !a.completed).length;
  const pendingFinanceAudits = weekendFinancialReports.filter(
    (r) => r.status === 'submitted'
  ).length;
  const netBalance = ledgerEntries.reduce(
    (sum, e) => sum + (e.entryType === 'income' ? e.amount : -e.amount),
    0
  );
  const passedAudits = safeguardingAudits.filter((a) => a.isCompliant).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-7">
        <WwmeWatermark className="absolute -right-6 -top-8 h-52 w-52" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                variant="amber"
                size="sm"
                icon={<Building2 className="h-3.5 w-3.5" />}
                target={{
                  kind: 'info',
                  category: 'canonical pillar',
                  title: 'Pillar 4: Structure ("The Way We Organize Our Love")',
                  subtitle: 'Diocese of Parañaque • Servant Leadership, Stewardship & Care',
                  summary:
                    'Supports Zone Board service, faithful financial stewardship, secretariat archives, and RA 10173 safe environment care.',
                }}
              >
                Pillar 4: Structure (&ldquo;The Way We Organize Our Love&rdquo;)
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
                    subtitle: 'Managed by Pillar 4 (Structure) & ZET',
                    summary:
                      'You can inspect Zone Board stewardship, summaries, and change history. Editing actions require Pillar 4 or ZET credentials.',
                  }}
                >
                  View-Only Mode
                </EntityTagButton>
              )}
            </div>
            <h1 className="mt-2 font-heading text-2xl font-montserrat-medium lowercase text-[#53565A] sm:text-3xl">
              board stewardship, finance &amp; safe environment
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[#53565A]/80">
              Diocesan home for Zone Board service, faithful financial stewardship &amp; ledgers, Secretariat &amp; Outline Library, and Safe Environment care. Tap any card to open its full details.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {financePerms.canViewSensitive && (
              <Link href="/structure/finance/weekends">
                <Button variant="teal" size="sm">
                  <Coins className="h-3.5 w-3.5" />
                  Finance Stewardship
                  {pendingFinanceAudits > 0 && (
                    <span className="ml-1 rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-900">
                      {pendingFinanceAudits}
                    </span>
                  )}
                </Button>
              </Link>
            )}
            <Link href="/leadership/hall-of-servants">
              <Button variant="outline" size="sm">
                Hall of Servants <ArrowRight className="h-3.5 w-3.5 text-[#CB333B]" />
              </Button>
            </Link>
            <Link href="/audit-log">
              <Button variant="primary" size="sm">
                Change History <ArrowRight className="h-4 w-4 text-[#F0B323]" />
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
      </Card>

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
          value={
            financePerms.canViewSensitive
              ? `₱${netBalance.toLocaleString('en-PH')}`
              : MASKED_VALUE
          }
          subtext={
            financePerms.canViewSensitive
              ? `${ledgerEntries.length} ledger entries recorded`
              : 'Restricted to Finance & ZET'
          }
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
          label="Safe Environment Reviews"
          value={`${passedAudits}/${safeguardingAudits.length}`}
          subtext="RA 10173 & venue care"
          accent="red"
          icon={<ShieldCheck className="h-5 w-5" />}
        />
      </div>

      {/* 4 Consolidated Structure Domains — All Clickable Pop-Up Dossiers */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Card
          accentStrip="yellow"
          role="button"
          tabIndex={0}
          onClick={() => setActiveStructureModal('governance')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveStructureModal('governance');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderSync className="h-4 w-4 text-[#9A7000]" />
              1. Zone Board Stewardship &amp; Minutes
            </CardTitle>
            <CardDescription>
              Board meeting schedules, agendas, minutes archives, and action item tracking.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {boardMeetings.length} meetings archived • {openActions} open action items.
            </span>
            <Link href="/scheduler" onClick={(e) => e.stopPropagation()} className="shrink-0">
              <Button size="sm" variant="primary">
                Master Calendar <ArrowRight className="h-3.5 w-3.5 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card
          accentStrip="teal"
          role="button"
          tabIndex={0}
          onClick={() => setActiveStructureModal('finance')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveStructureModal('finance');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Coins className="h-4 w-4 text-[#00A3AD]" />
              2. Financial Stewardship &amp; Ledger
              {!financePerms.canViewSensitive && (
                <Lock className="h-3.5 w-3.5 text-[#53565A]/50" />
              )}
            </CardTitle>
            <CardDescription>
              Annual operating budget, Weekend P&amp;L closeouts, voluntary love offerings, and diocesan stewardship.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {financePerms.canViewSensitive ? (
                <>
                  <strong>{weekendFinancialReports.length}</strong> Weekend reports collated
                  {pendingFinanceAudits > 0 ? ` • ${pendingFinanceAudits} pending audit` : ''} • Net
                  ledger: <strong>₱{netBalance.toLocaleString('en-PH')}</strong>
                </>
              ) : (
                <>
                  Current recorded net balance: <strong>{MASKED_VALUE}</strong> (Restricted to
                  Finance &amp; ZET).
                </>
              )}
            </span>
            <Link
              href="/structure/finance/weekends"
              onClick={(e) => e.stopPropagation()}
              className="shrink-0"
            >
              <Button size="sm" variant="teal">
                Weekend Collation <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card
          accentStrip="orange"
          role="button"
          tabIndex={0}
          onClick={() => setActiveStructureModal('secretariat')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveStructureModal('secretariat');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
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
            <div className="flex flex-wrap gap-2" onClick={(e) => e.stopPropagation()}>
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

        <Card
          accentStrip="red"
          role="button"
          tabIndex={0}
          onClick={() => setActiveStructureModal('safeguarding')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setActiveStructureModal('safeguarding');
            }
          }}
          className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#CB333B]" />
              4. Safe Environment &amp; Change History
              {!canAccessConfidentialVault && (
                <Lock className="h-3.5 w-3.5 text-[#53565A]/50" />
              )}
            </CardTitle>
            <CardDescription>
              Diocesan/Asian Secretariat safeguarding protocols, venue safe-environment reviews, RA 10173 data privacy care, and verified change history.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#53565A]/80">
              {passedAudits} of {safeguardingAudits.length} venue checklists verified.
            </span>
            <Link href="/audit-log" onClick={(e) => e.stopPropagation()} className="shrink-0">
              <Button size="sm" variant="primary">
                Open Change History <ArrowRight className="h-3.5 w-3.5 text-[#F0B323]" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* 90-Day Mandate Expiration Watcher, Satellite Units & Biannual NET Report */}
      <GovernanceSatellitesAndReportCard canManage={canManage} />

      {/* Retroactive NET, ZET & Pillar Leadership CSV Bulk Import */}
      <HistoricalMandatesCsvImportCard canManage={canManage} />

      {/* UNIVERSAL POP-UP DOSSIERS */}
      <UniversalCardModal
        open={activeStructureModal === 'governance'}
        onOpenChange={(open) => !open && setActiveStructureModal(null)}
        modalType="structure"
        entityId="governance"
        entityCategory="Pillar 4 • Secretariat & Stewardship"
        title="zone board stewardship & minutes"
        subtitle={`${boardMeetings.length} archived meetings • ${openActions} open action items`}
        headerBadges={
          <EntityTagButton
            variant="yellow"
            target={{
              kind: 'info',
              category: 'permission summary',
              title: 'Stewardship Document Rights',
              summary: docPerms.roleSummary,
            }}
          >
            {docPerms.roleSummary}
          </EntityTagButton>
        }
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Archived Board Meetings
            </p>
            {boardMeetings.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                No Board meetings archived yet.
              </p>
            ) : (
              boardMeetings.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-sm font-semibold text-[#53565A]">{m.title}</p>
                    <EntityTagButton
                      variant="yellow"
                      target={{
                        kind: 'info',
                        category: 'board meeting minutes',
                        title: m.title,
                        subtitle: `${m.meetingDate} • ${m.venue}`,
                        summary: m.agenda,
                      }}
                    >
                      {m.meetingDate}
                    </EntityTagButton>
                  </div>
                  <p className="text-xs text-[#53565A]/80">
                    {m.venue} • {m.agenda}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Board Action Items ({openActions} Open)
            </p>
            {actionItems.map((a) => (
              <div
                key={a.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className={a.completed ? 'line-through text-slate-400' : 'font-semibold text-[#53565A]'}>
                    {a.description}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Owner: {a.ownerPillar} • Due: {a.dueDate}
                  </p>
                </div>
                <EntityTagButton
                  variant={a.completed ? 'emerald' : 'amber'}
                  target={{
                    kind: 'info',
                    category: 'board action item',
                    title: a.description,
                    subtitle: `${a.ownerPillar} • Due ${a.dueDate}`,
                    summary: a.completed
                      ? 'Completed and verified by Zone Board.'
                      : 'Open action item assigned for upcoming Board review.',
                  }}
                >
                  {a.completed ? 'Done' : 'Open'}
                </EntityTagButton>
              </div>
            ))}
          </div>
        </div>
      </UniversalCardModal>

      <UniversalCardModal
        open={activeStructureModal === 'finance'}
        onOpenChange={(open) => !open && setActiveStructureModal(null)}
        modalType="structure"
        entityId="finance"
        entityCategory="Pillar 4 • Finance Stewardship"
        title="financial stewardship & ledger"
        subtitle={
          financePerms.canViewSensitive
            ? `Net Recorded Balance: ₱${netBalance.toLocaleString('en-PH')} across ${ledgerEntries.length} entries`
            : 'Field-level amounts are masked for non-Finance roles'
        }
        headerBadges={
          <EntityTagButton
            variant={financePerms.canViewSensitive ? 'teal' : 'amber'}
            target={{
              kind: 'info',
              category: 'finance visibility',
              title: 'Stewardship Visibility',
              summary: financePerms.roleSummary,
            }}
          >
            {financePerms.roleSummary}
          </EntityTagButton>
        }
      >
        <div className="space-y-4">
          {!financePerms.canViewSensitive && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#CB333B]" />
              <span>
                Financial voucher amounts are protected under WWME Finance Stewardship rules. Authorized Finance / Structure officers and ZET see full figures.
              </span>
            </div>
          )}

          <div className="space-y-2">
            {ledgerEntries.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-3 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-[#53565A]">{entry.description}</p>
                  <p className="text-[11px] text-slate-500">
                    {entry.recordedAt} • {entry.category.replace(/_/g, ' ')}
                  </p>
                </div>
                <span
                  className={`font-mono text-sm font-bold tabular-nums ${
                    !financePerms.canViewSensitive
                      ? 'text-slate-400'
                      : entry.entryType === 'income'
                        ? 'text-emerald-700'
                        : 'text-[#CB333B]'
                  }`}
                >
                  {financePerms.canViewSensitive
                    ? `${entry.entryType === 'income' ? '+' : '-'}₱${entry.amount.toLocaleString('en-PH')}`
                    : MASKED_VALUE}
                </span>
              </div>
            ))}
          </div>
        </div>
      </UniversalCardModal>

      <UniversalCardModal
        open={activeStructureModal === 'secretariat'}
        onOpenChange={(open) => !open && setActiveStructureModal(null)}
        modalType="structure"
        entityId="secretariat"
        entityCategory="Pillar 4 • Secretariat & Archive"
        title="secretariat & outline library"
        subtitle={`${libraryDocuments.length} official WWME outlines, policies, and formation guides indexed`}
      >
        <div className="space-y-2.5">
          {libraryDocuments.slice(0, 12).map((doc) => (
            <div
              key={doc.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-3 text-xs"
            >
              <div className="min-w-0">
                <p className="font-semibold text-[#53565A]">{doc.title}</p>
                <p className="text-[11px] text-slate-500">{doc.category.replace(/_/g, ' ')}</p>
              </div>
              <Link href="/library">
                <Button size="sm" variant="outline">
                  Open in Library
                </Button>
              </Link>
            </div>
          ))}
        </div>
      </UniversalCardModal>

      <UniversalCardModal
        open={activeStructureModal === 'safeguarding'}
        onOpenChange={(open) => !open && setActiveStructureModal(null)}
        modalType="structure"
        entityId="safeguarding"
        entityCategory="Pillar 4 • Safe Environment & RA 10173"
        title="safe environment & venue reviews"
        subtitle={`${passedAudits} of ${safeguardingAudits.length} retreat venue checklists verified compliant`}
      >
        <div className="space-y-2.5">
          {safeguardingAudits.map((audit) => (
            <div
              key={audit.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#FAFAF8] px-3.5 py-3 text-xs"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-[#53565A] flex items-center gap-1.5">
                  <CheckCircle2
                    className={`h-4 w-4 shrink-0 ${
                      audit.isCompliant ? 'text-emerald-600' : 'text-amber-500'
                    }`}
                  />
                  {audit.venueName} — {audit.checklistItem}
                </p>
                <p className="text-[11px] text-slate-500">
                  Standard: {audit.standardRef}
                  {audit.verifiedBy ? ` • Verified by ${audit.verifiedBy}` : ''}
                </p>
              </div>
              <EntityTagButton
                variant={audit.isCompliant ? 'emerald' : 'amber'}
                target={{
                  kind: 'info',
                  category: 'safe environment audit',
                  title: `${audit.venueName} — ${audit.checklistItem}`,
                  subtitle: `Standard: ${audit.standardRef}`,
                  summary: audit.isCompliant
                    ? `Verified compliant${audit.verifiedBy ? ` by ${audit.verifiedBy}` : ''}.`
                    : 'Pending safe-environment checklist verification.',
                }}
              >
                {audit.isCompliant ? 'Compliant' : 'Pending'}
              </EntityTagButton>
            </div>
          ))}
        </div>
      </UniversalCardModal>
    </div>
  );
}
