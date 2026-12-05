'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Coins,
  Eye,
  FolderSync,
  Lock,
  Pencil,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  UniversalCardModal,
  useUrlModalState,
} from '@/components/ui/UniversalCardModal';
import { MASKED_VALUE, useEntityPermissions } from '@/hooks/useEntityPermissions';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { HistoricalMandatesCsvImportCard } from '@/components/leadership/HistoricalMandatesCsvImportCard';
import { GovernanceSatellitesAndReportCard } from '@/components/structure/GovernanceSatellitesAndReportCard';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import type { BoardMeeting, WeekendLedgerEntry } from '@/types/communio';

export default function PillarStructurePage() {
  const { canEditPillar, canAccessConfidentialVault } = usePermissions();
  const canManage = canEditPillar('pillar_structure');
  const financePerms = useEntityPermissions('financial_transaction');
  const docPerms = useEntityPermissions('board_document');

  const [activeStructureModal, setActiveStructureModal] = useUrlModalState('structure');

  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const updateBoardMeeting = useCommunioStore((s) => s.updateBoardMeeting);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const updateLedgerEntry = useCommunioStore((s) => s.updateLedgerEntry);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);

  // Inline editing state for Board Meetings (Secretariat / ZET)
  const [editingMeetingId, setEditingMeetingId] = useState<string | null>(null);
  const [meetTitle, setMeetTitle] = useState('');
  const [meetDate, setMeetDate] = useState('');
  const [meetVenue, setMeetVenue] = useState('');
  const [meetAgenda, setMeetAgenda] = useState('');

  // Inline editing state for Financial Ledger Entries (Finance / ZET)
  const [editingLedgerId, setEditingLedgerId] = useState<string | null>(null);
  const [ledDesc, setLedDesc] = useState('');
  const [ledAmount, setLedAmount] = useState('');
  const [ledType, setLedType] = useState<'income' | 'expense'>('income');
  const [ledCategory, setLedCategory] = useState<WeekendLedgerEntry['category']>('love_offering');
  const [ledDate, setLedDate] = useState('');

  const startEditMeeting = (m: BoardMeeting) => {
    setEditingMeetingId(m.id);
    setMeetTitle(m.title);
    setMeetDate(m.meetingDate);
    setMeetVenue(m.venue);
    setMeetAgenda(m.agenda);
  };

  const handleSaveMeeting = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMeetingId) return;
    updateBoardMeeting(editingMeetingId, {
      title: meetTitle.trim(),
      meetingDate: meetDate,
      venue: meetVenue.trim(),
      agenda: meetAgenda.trim(),
    });
    setEditingMeetingId(null);
  };

  const startEditLedger = (entry: WeekendLedgerEntry) => {
    setEditingLedgerId(entry.id);
    setLedDesc(entry.description);
    setLedAmount(String(entry.amount));
    setLedType(entry.entryType);
    setLedCategory(entry.category);
    setLedDate(entry.recordedAt);
  };

  const handleSaveLedger = (e: FormEvent) => {
    e.preventDefault();
    if (!editingLedgerId) return;
    const parsed = Number(ledAmount);
    updateLedgerEntry(editingLedgerId, {
      description: ledDesc.trim(),
      amount: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0,
      entryType: ledType,
      category: ledCategory,
      recordedAt: ledDate,
    });
    setEditingLedgerId(null);
  };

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
      {/* Shared RoleDashboardHero: Original Weekend Banner + Pillar 4 Stewardship Pulse + 10/10 DQ Generator */}
      <RoleDashboardHero
        ariaLabel="Pillar 4 Structure Secretariat and Finance Dashboard Hero"
        leftSlot={
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                  Pillar 4 · Structure (Secretariat &amp; Finance)
                </p>
                {!canManage && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#53565A]/70">
                    <Eye className="h-3.5 w-3.5 text-[#CB333B]" />
                    View-only · Managed by Pillar 4 &amp; ZET
                  </span>
                )}
              </div>
              <h1 className="font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                board stewardship, finance &amp; safe environment
              </h1>
              <p className="text-xs leading-relaxed text-[#53565A]/80">
                Diocesan home for Zone Board service, faithful financial stewardship &amp; ledgers,
                Secretariat &amp; Outline Library, and RA 10173 Safe Environment care.
              </p>
            </div>

            {/* 4-Metric Stewardship Pulse Grid */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setActiveStructureModal('governance')}
                className="cursor-pointer rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#F0B323] hover:bg-amber-50/40"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/75">Zone Board Meetings</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#9A7000] tabular-nums">
                  {boardMeetings.length}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  {openActions} open board action items
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveStructureModal('finance')}
                className="cursor-pointer rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-emerald-300 hover:bg-emerald-50/40"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/75">Stewardship Net Balance</p>
                <p className="mt-1 font-heading text-2xl font-bold text-emerald-700 tabular-nums truncate">
                  {financePerms.canViewSensitive
                    ? `₱${netBalance.toLocaleString('en-PH')}`
                    : MASKED_VALUE}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  {financePerms.canViewSensitive
                    ? `${ledgerEntries.length} ledger entries recorded`
                    : 'Restricted to Finance & ZET'}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveStructureModal('secretariat')}
                className="cursor-pointer rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#00A3AD]/50 hover:bg-teal-50/40"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/75">Outline Library</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#007a82] tabular-nums">
                  {libraryDocuments.length}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">
                  Google Docs &amp; formation archives
                </p>
              </button>
              <button
                type="button"
                onClick={() => setActiveStructureModal('safeguarding')}
                className="cursor-pointer rounded-xl border border-gray-200/80 bg-[#FAFAF8] p-3 text-left transition-colors hover:border-[#CB333B]/40 hover:bg-red-50/40"
              >
                <p className="text-[11px] font-semibold text-[#53565A]/75">Safe Environment</p>
                <p className="mt-1 font-heading text-2xl font-bold text-[#CB333B] tabular-nums">
                  {passedAudits}/{safeguardingAudits.length}
                </p>
                <p className="text-[11px] text-[#53565A]/65 truncate">RA 10173 &amp; venue care</p>
              </button>
            </div>

            {/* Quick Stewardship Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {financePerms.canViewSensitive && (
                <Link href="/structure/finance/weekends">
                  <Button variant="teal" size="sm">
                    <Coins className="h-3.5 w-3.5" />
                    Finance Stewardship
                    {pendingFinanceAudits > 0 && (
                      <span className="ml-1 rounded-full bg-[#F0B323] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-900 tabular-nums">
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
                  Change History <ArrowRight className="h-3.5 w-3.5 text-[#F0B323]" />
                </Button>
              </Link>
              <Link href="/library">
                <Button variant="outline" size="sm">
                  <BookOpen className="h-3.5 w-3.5 text-[#CB333B]" />
                  Outline Library
                </Button>
              </Link>
            </div>
          </div>
        }
      />

      {/* 4 Consolidated Structure Domains — All Clickable Pop-Up Views */}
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
          className={`group ${CLICKABLE_CARD_CLASS}`}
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
            <div className="space-y-1">
              <span className="block text-xs text-[#53565A]/80">
                {boardMeetings.length} meetings archived • {openActions} open action items.
              </span>
              <CardViewDetailsCue label="Open minutes & actions" />
            </div>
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
          className={`group ${CLICKABLE_CARD_CLASS}`}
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
              Annual operating budget, Weekend financial reports, voluntary love offerings, and diocesan stewardship.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <span className="block text-xs text-[#53565A]/80">
                {financePerms.canViewSensitive ? (
                  <>
                    <strong>{weekendFinancialReports.length}</strong> Weekend reports recorded
                    {pendingFinanceAudits > 0 ? ` • ${pendingFinanceAudits} awaiting review` : ''} • Net
                    ledger: <strong>₱{netBalance.toLocaleString('en-PH')}</strong>
                  </>
                ) : (
                  <>
                    Current recorded net balance: <strong>{MASKED_VALUE}</strong> (Restricted to
                    Finance &amp; ZET).
                  </>
                )}
              </span>
              <CardViewDetailsCue label="Open stewardship ledger" />
            </div>
            <Link
              href="/structure/finance/weekends"
              onClick={(e) => e.stopPropagation()}
              className="shrink-0"
            >
              <Button size="sm" variant="teal">
                Weekend Finance <ArrowRight className="h-3.5 w-3.5" />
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
          className={`group ${CLICKABLE_CARD_CLASS}`}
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
            <div className="space-y-1">
              <span className="block text-xs text-[#53565A]/80">
                {libraryDocuments.length} official documents &amp; outlines indexed.
              </span>
              <CardViewDetailsCue label="Browse archive index" />
            </div>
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
          className={`group ${CLICKABLE_CARD_CLASS}`}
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
            <div className="space-y-1">
              <span className="block text-xs text-[#53565A]/80">
                {passedAudits} of {safeguardingAudits.length} venue checklists verified.
              </span>
              <CardViewDetailsCue label="Review venue care" />
            </div>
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

      {/* UNIVERSAL POP-UP MODALS */}
      <UniversalCardModal
        open={activeStructureModal === 'governance'}
        onOpenChange={(open) => {
          if (!open) {
            setEditingMeetingId(null);
            setActiveStructureModal(null);
          }
        }}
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
              boardMeetings.map((m) =>
                editingMeetingId === m.id && docPerms.canEdit ? (
                  <form
                    key={m.id}
                    onSubmit={handleSaveMeeting}
                    className="rounded-xl border border-[#00A3AD]/50 bg-white p-3.5 space-y-2.5 text-xs shadow-xs"
                  >
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="space-y-1">
                        <label htmlFor="meet-title" className="block text-[11px] font-semibold text-[#53565A]">Meeting Title</label>
                        <Input
                          id="meet-title"
                          required
                          value={meetTitle}
                          onChange={(e) => setMeetTitle(e.target.value)}
                        />
                      </div>
                      <div className="space-y-1">
                        <label htmlFor="meet-date" className="block text-[11px] font-semibold text-[#53565A]">Meeting Date</label>
                        <Input
                          id="meet-date"
                          type="date"
                          required
                          value={meetDate}
                          onChange={(e) => setMeetDate(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="meet-venue" className="block text-[11px] font-semibold text-[#53565A]">Venue / Parish</label>
                      <Input
                        id="meet-venue"
                        required
                        value={meetVenue}
                        onChange={(e) => setMeetVenue(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="meet-agenda" className="block text-[11px] font-semibold text-[#53565A]">Agenda &amp; Approved Minutes Summary</label>
                      <Textarea
                        id="meet-agenda"
                        rows={2}
                        value={meetAgenda}
                        onChange={(e) => setMeetAgenda(e.target.value)}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingMeetingId(null)}
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                      <Button type="submit" size="sm" variant="teal">
                        <Check className="h-3.5 w-3.5" />
                        Save Minutes
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div
                    key={m.id}
                    className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-heading text-sm font-semibold text-[#53565A]">{m.title}</p>
                      <div className="flex items-center gap-1.5">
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
                        {docPerms.canEdit && (
                          <button
                            type="button"
                            onClick={() => startEditMeeting(m)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82]"
                          >
                            <Pencil className="h-3 w-3" />
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#53565A]/80">
                      {m.venue} • {m.agenda}
                    </p>
                  </div>
                )
              )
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
        onOpenChange={(open) => {
          if (!open) {
            setEditingLedgerId(null);
            setActiveStructureModal(null);
          }
        }}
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
            {ledgerEntries.map((entry) =>
              editingLedgerId === entry.id && financePerms.canEdit ? (
                <form
                  key={entry.id}
                  onSubmit={handleSaveLedger}
                  className="rounded-xl border border-[#00A3AD]/50 bg-white p-3.5 space-y-2.5 text-xs shadow-xs"
                >
                  <div className="space-y-1">
                    <label htmlFor="led-desc" className="block text-[11px] font-semibold text-[#53565A]">Voucher Description</label>
                    <Input
                      id="led-desc"
                      required
                      value={ledDesc}
                      onChange={(e) => setLedDesc(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <div className="space-y-1">
                      <label htmlFor="led-type" className="block text-[11px] font-semibold text-[#53565A]">Type</label>
                      <Select
                        id="led-type"
                        value={ledType}
                        onChange={(e) => setLedType(e.target.value as 'income' | 'expense')}
                      >
                        <option value="income">Income (+)</option>
                        <option value="expense">Expense (-)</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="led-amt" className="block text-[11px] font-semibold text-[#53565A]">Amount (₱)</label>
                      <Input
                        id="led-amt"
                        type="number"
                        min={0}
                        required
                        value={ledAmount}
                        onChange={(e) => setLedAmount(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="led-cat" className="block text-[11px] font-semibold text-[#53565A]">Category</label>
                      <Select
                        id="led-cat"
                        value={ledCategory}
                        onChange={(e) =>
                          setLedCategory(e.target.value as WeekendLedgerEntry['category'])
                        }
                      >
                        <option value="registration_fee">Registration Fee</option>
                        <option value="love_offering">Love Offering</option>
                        <option value="venue">Venue</option>
                        <option value="materials">Materials</option>
                        <option value="stipend">Stipend</option>
                        <option value="fundraising">Fundraising</option>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="led-date" className="block text-[11px] font-semibold text-[#53565A]">Date</label>
                      <Input
                        id="led-date"
                        type="date"
                        required
                        value={ledDate}
                        onChange={(e) => setLedDate(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setEditingLedgerId(null)}
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" variant="teal">
                      <Check className="h-3.5 w-3.5" />
                      Save Entry
                    </Button>
                  </div>
                </form>
              ) : (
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
                  <div className="flex items-center gap-2">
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
                    {financePerms.canEdit && (
                      <button
                        type="button"
                        onClick={() => startEditLedger(entry)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82]"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit
                      </button>
                    )}
                  </div>
                </div>
              )
            )}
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
