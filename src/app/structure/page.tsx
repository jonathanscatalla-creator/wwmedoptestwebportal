'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ClipboardList,
  Coins,
  Eye,
  FileCheck2,
  HeartHandshake,
  Landmark,
  Lock,
  Pencil,
  Plus,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Card, Button, Input, Select, Textarea } from '@/components/ui/primitives';
import {
  CLICKABLE_CARD_CLASS,
  CardViewDetailsCue,
  UniversalCardModal,
} from '@/components/ui/UniversalCardModal';
import { RoleDashboardHero } from '@/components/RoleDashboardHero';
import { AdaptiveWidgetCard } from '@/components/AdaptiveWidgetCard';
import { PillarFlaggedEffortsStrip } from '@/components/sustain/PillarFlaggedEffortsStrip';
import { CrossPillarHandoffs } from '@/components/CrossPillarHandoffs';
import { HistoricalMandatesCsvImportCard } from '@/components/leadership/HistoricalMandatesCsvImportCard';
import { GovernanceSatellitesAndReportCard } from '@/components/structure/GovernanceSatellitesAndReportCard';
import { useCommunioStore } from '@/store/useCommunioStore';
import { usePermissions } from '@/hooks/usePermissions';
import { isMandateCurrentlyActive } from '@/lib/leadership-seed';
import { formatPHP, cn } from '@/lib/utils';
import type {
  BoardMeeting,
  StructurePortfolio,
  WeekendLedgerEntry,
} from '@/types/communio';

interface AdHocCommittee {
  id: string;
  name: string;
  leadCouple: string;
  purpose: string;
  status: 'Active' | 'Discerning' | 'Completed';
}

interface BishopLiaisonNote {
  id: string;
  date: string;
  subject: string;
  contactOffice: string;
  summary: string;
}

interface ComplianceFiling {
  id: string;
  title: string;
  authority: string;
  dueDate: string;
  status: 'Current' | 'Preparing' | 'Scheduled';
}

const INITIAL_ADHOC_COMMITTEES: AdHocCommittee[] = [
  {
    id: 'adhoc-1',
    name: 'Diocesan Family Day Hospitality Circle',
    leadCouple: 'Rico & Tess Mendoza',
    purpose: 'Coordinating parish welcoming booths and Eucharistic celebration logistics.',
    status: 'Active',
  },
  {
    id: 'adhoc-2',
    name: '2026 Leadership Transmission Preparation',
    leadCouple: 'Allan & Bettina Santos',
    purpose: 'Gentle accompaniment and handover checklists for incoming Pillar coordinators.',
    status: 'Active',
  },
];

const INITIAL_BISHOP_LIAISON_LOGS: BishopLiaisonNote[] = [
  {
    id: 'liaison-1',
    date: '2026-02-18',
    subject: 'Annual WWME DOP Schedule & Priest Invitations',
    contactOffice: 'Diocese of Parañaque Chancery · Family & Life Ministry',
    summary:
      'Shared 2026 Marriage Encounter Weekend dates and requested pastoral endorsement for parish pulpit witness announcements.',
  },
  {
    id: 'liaison-2',
    date: '2026-01-24',
    subject: 'World Marriage Day Diocesan Mass Coordination',
    contactOffice: 'Cathedral Parish of St. Andrew',
    summary:
      'Confirmed liturgical roles, renewal of marriage vows, and diocesan priest participation.',
  },
];

const INITIAL_COMPLIANCE_FILINGS: ComplianceFiling[] = [
  {
    id: 'comp-1',
    title: 'Annual SEC / Non-Stock Information Sheet',
    authority: 'Civil Registry / SEC',
    dueDate: '2026-05-31',
    status: 'Current',
  },
  {
    id: 'comp-2',
    title: 'Diocesan Commission on Family & Life Financial Report',
    authority: 'Diocese of Parañaque Chancery',
    dueDate: '2026-06-30',
    status: 'Preparing',
  },
  {
    id: 'comp-3',
    title: 'WWME Philippines National Treasury Remittance',
    authority: 'National Ecclesial Team (NET)',
    dueDate: '2026-07-15',
    status: 'Scheduled',
  },
];

type ReadOnlySummaryKind = 'secretariat' | 'finance' | 'governance' | null;

export default function PillarStructurePage() {
  const {
    isZET,
    role,
    profile,
    structurePortfolio,
    canEditStructurePortfolio,
    canAccessConfidentialVault,
  } = usePermissions();

  const canEditSecretariat = canEditStructurePortfolio('secretariat');
  const canEditFinance = canEditStructurePortfolio('finance');
  const canEditGovernance = canEditStructurePortfolio('governance');

  const boardMeetings = useCommunioStore((s) => s.boardMeetings);
  const updateBoardMeeting = useCommunioStore((s) => s.updateBoardMeeting);
  const actionItems = useCommunioStore((s) => s.actionItems);
  const toggleActionItem = useCommunioStore((s) => s.toggleActionItem);
  const addActionItem = useCommunioStore((s) => s.addActionItem);
  const ledgerEntries = useCommunioStore((s) => s.ledgerEntries);
  const addLedgerEntry = useCommunioStore((s) => s.addLedgerEntry);
  const updateLedgerEntry = useCommunioStore((s) => s.updateLedgerEntry);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const libraryDocuments = useCommunioStore((s) => s.libraryDocuments);
  const safeguardingAudits = useCommunioStore((s) => s.safeguardingAudits);
  const toggleAuditCompliance = useCommunioStore((s) => s.toggleAuditCompliance);
  const safeguardingIncidents = useCommunioStore((s) => s.safeguardingIncidents);
  const addSafeguardingIncident = useCommunioStore((s) => s.addSafeguardingIncident);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);

  // Local Governance & Finance stewardship lists
  const [adHocCommittees, setAdHocCommittees] = useState<AdHocCommittee[]>(
    INITIAL_ADHOC_COMMITTEES
  );
  const [bishopLogs, setBishopLogs] = useState<BishopLiaisonNote[]>(INITIAL_BISHOP_LIAISON_LOGS);
  const [complianceFilings, setComplianceFilings] = useState<ComplianceFiling[]>(
    INITIAL_COMPLIANCE_FILINGS
  );

  // Modals: Read-Only Sibling Pop-Up & Editable Modals
  const [readOnlySummaryModal, setReadOnlySummaryModal] = useState<ReadOnlySummaryKind>(null);
  const [editingMeeting, setEditingMeeting] = useState<BoardMeeting | null>(null);
  const [meetTitle, setMeetTitle] = useState('');
  const [meetDate, setMeetDate] = useState('');
  const [meetVenue, setMeetVenue] = useState('');
  const [meetAgenda, setMeetAgenda] = useState('');

  const [newActionText, setNewActionText] = useState('');
  const [newActionOwner, setNewActionOwner] = useState('');

  // Finance Ledger Add/Edit Modal
  const [ledgerModalOpen, setLedgerModalOpen] = useState(false);
  const [editingLedgerId, setEditingLedgerId] = useState<string | null>(null);
  const [ledDesc, setLedDesc] = useState('');
  const [ledAmount, setLedAmount] = useState('');
  const [ledType, setLedType] = useState<'income' | 'expense'>('income');
  const [ledCategory, setLedCategory] = useState<WeekendLedgerEntry['category']>('love_offering');
  const [ledDate, setLedDate] = useState('2026-03-15');

  // Governance Modals (Ad Hoc Committee, Bishop Liaison, Confidential Safeguarding Vault)
  const [committeeModalOpen, setCommitteeModalOpen] = useState(false);
  const [commName, setCommName] = useState('');
  const [commLead, setCommLead] = useState('');
  const [commPurpose, setCommPurpose] = useState('');

  const [liaisonModalOpen, setLiaisonModalOpen] = useState(false);
  const [liaisonDate, setLiaisonDate] = useState('2026-03-15');
  const [liaisonSubject, setLiaisonSubject] = useState('');
  const [liaisonOffice, setLiaisonOffice] = useState('Diocese of Parañaque Chancery');
  const [liaisonSummary, setLiaisonSummary] = useState('');

  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [incTitle, setIncTitle] = useState('');
  const [incSummary, setIncSummary] = useState('');
  const [incSeverity, setIncSeverity] = useState<'advisory' | 'moderate' | 'urgent'>('advisory');

  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Ordered portfolios so the signed-in couple's own stewardship renders FIRST
  const orderedPortfolios = useMemo<StructurePortfolio[]>(() => {
    if (structurePortfolio === 'finance') {
      return ['finance', 'secretariat', 'governance'];
    }
    if (structurePortfolio === 'governance') {
      return ['governance', 'secretariat', 'finance'];
    }
    return ['secretariat', 'finance', 'governance'];
  }, [structurePortfolio]);

  // Derived shared status metrics (strictly non-sensitive aggregates for siblings)
  const metrics = useMemo(() => {
    const sortedMeetings = [...boardMeetings].sort((a, b) =>
      b.meetingDate.localeCompare(a.meetingDate)
    );
    const latestMeeting = sortedMeetings[0] ?? null;
    const openActionCount = actionItems.filter((a) => !a.completed).length;
    const unclaimedProfilesCount = communityProfiles.filter((p) => !p.isClaimed).length;

    const totalIncome = ledgerEntries
      .filter((e) => e.entryType === 'income')
      .reduce((sum, e) => sum + e.amount, 0);
    const totalExpense = ledgerEntries
      .filter((e) => e.entryType === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);
    const netBalance = totalIncome - totalExpense;
    const treasuryHealthLabel =
      netBalance >= 50000
        ? 'Healthy & balanced'
        : netBalance >= 0
          ? 'Balanced — steady reserve'
          : 'Needs gentle review';

    const auditedWeekendReports = weekendFinancialReports.filter(
      (r) => r.status === 'audited_approved'
    ).length;
    const pendingWeekendReports = weekendFinancialReports.filter(
      (r) => r.status !== 'audited_approved'
    ).length;

    const compliantAudits = safeguardingAudits.filter((a) => a.isCompliant).length;
    const overdueReviews = safeguardingAudits.length - compliantAudits;
    const activeMandates = ecclesialMandates.filter((m) => isMandateCurrentlyActive(m));
    const activeCommitteeCount = adHocCommittees.filter((c) => c.status === 'Active').length;
    const openIncidentsCount = safeguardingIncidents.filter(
      (i) => i.status !== 'resolved_archived'
    ).length;

    return {
      latestMeeting,
      openActionCount,
      unclaimedProfilesCount,
      totalIncome,
      totalExpense,
      netBalance,
      treasuryHealthLabel,
      auditedWeekendReports,
      pendingWeekendReports,
      compliantAudits,
      overdueReviews,
      activeMandates,
      activeCommitteeCount,
      openIncidentsCount,
    };
  }, [
    boardMeetings,
    actionItems,
    communityProfiles,
    ledgerEntries,
    weekendFinancialReports,
    safeguardingAudits,
    ecclesialMandates,
    adHocCommittees,
    safeguardingIncidents,
  ]);

  // Handlers
  const openEditMeetingModal = (m: BoardMeeting) => {
    if (!canEditSecretariat) return;
    setEditingMeeting(m);
    setMeetTitle(m.title);
    setMeetDate(m.meetingDate);
    setMeetVenue(m.venue);
    setMeetAgenda(m.agenda);
  };

  const handleSaveMeeting = (e: FormEvent) => {
    e.preventDefault();
    if (!editingMeeting || !canEditSecretariat) return;
    updateBoardMeeting(editingMeeting.id, {
      title: meetTitle.trim(),
      meetingDate: meetDate,
      venue: meetVenue.trim(),
      agenda: meetAgenda.trim(),
    });
    setEditingMeeting(null);
    showToast('Zone Board agenda & minutes updated.');
  };

  const handleAddActionItem = (e: FormEvent) => {
    e.preventDefault();
    if (!canEditSecretariat || !newActionText.trim()) return;
    addActionItem({
      meetingId: metrics.latestMeeting?.id ?? 'bm-1',
      description: newActionText.trim(),
      ownerPillar: newActionOwner.trim() || 'Secretariat',
      dueDate: new Date().toISOString().slice(0, 10),
      completed: false,
    });
    setNewActionText('');
    setNewActionOwner('');
    showToast('Board follow-up item added.');
  };

  const openNewLedgerModal = () => {
    if (!canEditFinance) return;
    setEditingLedgerId(null);
    setLedDesc('');
    setLedAmount('');
    setLedType('income');
    setLedCategory('love_offering');
    setLedDate(new Date().toISOString().slice(0, 10));
    setLedgerModalOpen(true);
  };

  const openEditLedgerModal = (entry: WeekendLedgerEntry) => {
    if (!canEditFinance) return;
    setEditingLedgerId(entry.id);
    setLedDesc(entry.description);
    setLedAmount(String(entry.amount));
    setLedType(entry.entryType);
    setLedCategory(entry.category);
    setLedDate(entry.recordedAt);
    setLedgerModalOpen(true);
  };

  const handleSaveLedger = (e: FormEvent) => {
    e.preventDefault();
    if (!canEditFinance || !ledDesc.trim()) return;
    const parsed = Number(ledAmount);
    const amount = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    if (editingLedgerId) {
      updateLedgerEntry(editingLedgerId, {
        description: ledDesc.trim(),
        amount,
        entryType: ledType,
        category: ledCategory,
        recordedAt: ledDate,
      });
      showToast('Treasury ledger entry updated.');
    } else {
      addLedgerEntry({
        weekendId: 'diocesan-treasury',
        description: ledDesc.trim(),
        amount,
        entryType: ledType,
        category: ledCategory,
        recordedAt: ledDate,
      });
      showToast('New treasury ledger entry recorded.');
    }
    setLedgerModalOpen(false);
    setEditingLedgerId(null);
  };

  const handleAddCommittee = (e: FormEvent) => {
    e.preventDefault();
    if (!canEditGovernance || !commName.trim()) return;
    setAdHocCommittees((prev) => [
      {
        id: `adhoc-${Date.now()}`,
        name: commName.trim(),
        leadCouple: commLead.trim() || 'Discerning Couple',
        purpose: commPurpose.trim() || 'Supporting diocesan mission and pastoral care.',
        status: 'Active',
      },
      ...prev,
    ]);
    setCommName('');
    setCommLead('');
    setCommPurpose('');
    setCommitteeModalOpen(false);
    showToast('Ad Hoc Committee added to Board roster.');
  };

  const handleAddLiaisonLog = (e: FormEvent) => {
    e.preventDefault();
    if (!canEditGovernance || !liaisonSubject.trim()) return;
    setBishopLogs((prev) => [
      {
        id: `liaison-${Date.now()}`,
        date: liaisonDate,
        subject: liaisonSubject.trim(),
        contactOffice: liaisonOffice.trim() || 'Diocese of Parañaque Chancery',
        summary: liaisonSummary.trim(),
      },
      ...prev,
    ]);
    setLiaisonSubject('');
    setLiaisonSummary('');
    setLiaisonModalOpen(false);
    showToast('Parish / Bishop liaison note recorded.');
  };

  const handleLogSafeguardingEntry = (e: FormEvent) => {
    e.preventDefault();
    if (!canEditGovernance || !canAccessConfidentialVault || !incTitle.trim()) return;
    const summaryText = `${incTitle.trim()} — ${incSummary.trim()}`;
    addSafeguardingIncident({
      caseReference: `SG-${new Date().getFullYear()}-${String(safeguardingIncidents.length + 1).padStart(3, '0')}`,
      reportedDate: new Date().toISOString().slice(0, 10),
      reportedBy: profile.coupleNickname || 'Governance & Care Couple',
      severity: incSeverity,
      encryptedPayload: btoa(unescape(encodeURIComponent(summaryText))),
      encryptionIv: 'wwme-dop-care-iv',
      decryptedPreview: summaryText,
      status: 'open_triage',
    });
    setIncTitle('');
    setIncSummary('');
    setIncSeverity('advisory');
    showToast('Confidential safeguarding care record logged for ZET & Governance review.');
  };

  const cycleComplianceStatus = (id: string) => {
    if (!canEditFinance) return;
    const order: ComplianceFiling['status'][] = ['Scheduled', 'Preparing', 'Current'];
    setComplianceFilings((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const next = order[(order.indexOf(c.status) + 1) % order.length];
        return { ...c, status: next };
      })
    );
  };

  const activePortfolioLabel =
    role === 'pillar_structure_secretariat'
      ? 'Secretariat Couple'
      : role === 'pillar_structure_finance'
        ? 'Finance Couple'
        : role === 'pillar_structure_governance'
          ? 'Governance & Care Couple'
          : isZET
            ? 'Zone Ecclesial Team (Full Stewardship)'
            : 'Pillar 4 Structure Coordinator';

  const renderPortfolioBadge = (editable: boolean) =>
    editable ? (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800">
        <Pencil className="h-3 w-3" />
        Editable — Your Stewardship
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-[#FAFAF8] px-3 py-1 text-[11px] font-medium text-[#53565A]/80">
        <Eye className="h-3.5 w-3.5 text-[#53565A]/65" />
        👁️ Read-Only Status
      </span>
    );

  // ============================================================================
  // PORTFOLIO RENDERERS (Editable Own Section vs. Strictly Read-Only Sibling)
  // ============================================================================
  const renderSecretariatSection = (isPrimary: boolean) => {
    const editable = canEditSecretariat;

    if (!editable) {
      // STRICTLY READ-ONLY SHARED STATUS FOR SIBLING COUPLES
      return (
        <AdaptiveWidgetCard
          key="secretariat"
          title="secretariat shared status"
          category="Pillar 4 · Secretariat (Read-Only)"
          subtitle="Board follow-ups & 7-day Claim Link status"
          icon={<ScrollText className="h-5 w-5" />}
          iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
          accent="gold"
          metrics={[
            { value: metrics.openActionCount, label: 'Follow-Ups', tone: 'gold' },
            { value: metrics.unclaimedProfilesCount, label: 'Unclaimed', tone: 'teal' },
          ]}
          modalMaxWidthClass="sm:max-w-2xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card
          aria-label="Secretariat Shared Status"
          className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
                Pillar 4 · Secretariat Couple
              </p>
              <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
                secretariat shared status
              </h2>
            </div>
            {renderPortfolioBadge(false)}
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setReadOnlySummaryModal('secretariat')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setReadOnlySummaryModal('secretariat');
              }
            }}
            className={cn(
              'group grid grid-cols-1 gap-3 rounded-xl border-2 border-[#00A3AD]/65 bg-[#FAFAF8] p-4 shadow-xs transition-all hover:border-[#00A3AD] hover:shadow-md active:scale-[0.99] sm:grid-cols-3',
              CLICKABLE_CARD_CLASS
            )}
          >
            <div>
              <p className="text-[11px] text-[#53565A]/70">Last Approved Board Minutes</p>
              <p className="mt-1 font-heading text-base font-bold text-[#53565A] tabular-nums">
                {metrics.latestMeeting?.meetingDate || 'Current quarter'}
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/70 truncate">
                {metrics.latestMeeting?.title || 'Zone Board Meeting'}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#53565A]/70">Semiannual NET Report</p>
              <p className="mt-1 font-heading text-base font-bold text-emerald-700">
                Ready for collation
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/70">
                {metrics.openActionCount} open Board follow-ups
              </p>
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-[11px] text-[#53565A]/70">Unclaimed Profiles (7-Day Links)</p>
                <p className="mt-1 font-heading text-base font-bold text-amber-800 tabular-nums">
                  {metrics.unclaimedProfilesCount} awaiting link
                </p>
              </div>
              <div className="mt-2 flex justify-end">
                <CardViewDetailsCue label="View read-only summary" />
              </div>
            </div>
          </div>
        </Card>
        </AdaptiveWidgetCard>
      );
    }

    // FULL EDITABLE SECRETARIAT STEWARDSHIP
    return (
      <AdaptiveWidgetCard
        key="secretariat"
        id="portfolio-secretariat"
        title="board minutes, net reports, roster & archives"
        category="Pillar 4 · Secretariat Stewardship"
        subtitle="Zone Board agendas & minutes, Semiannual NET reports, and diocesan archives"
        icon={<ScrollText className="h-5 w-5" />}
        iconContainerClass="bg-[#F0B323]/20 text-[#8C6400]"
        accent="gold"
        metrics={[
          { value: boardMeetings.length, label: 'Minutes', tone: 'gold' },
          { value: metrics.activeMandates.length, label: 'Active Roles', tone: 'teal' },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName={cn(
          'border shadow-none',
          isPrimary ? 'border-[#F0B323] ring-1 ring-[#F0B323]/30 shadow-xs' : 'border-gray-200'
        )}
      >
      <section
        aria-label="Secretariat Stewardship"
        className="p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
              Pillar 4 · Secretariat Stewardship
            </p>
            <h2 className="font-heading text-xl font-medium lowercase text-[#53565A]">
              board minutes, net reports, roster &amp; archives
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Keeping our diocesan memory faithful—Zone Board agendas &amp; minutes, Semiannual
              Zone Reports to the NET, Master Roster 7-day Claim Links, and Outlines/Archives.
            </p>
          </div>
          {renderPortfolioBadge(true)}
        </div>

        {/* 4 Secretariat Quick Tiles */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Card 1: Zone Board Agendas & Minutes */}
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                <ScrollText className="h-4 w-4 text-amber-700" />
                Zone Board Agendas &amp; Minutes
              </h3>
              <span className="text-[11px] font-semibold text-[#53565A]/70 tabular-nums">
                {boardMeetings.length} recorded
              </span>
            </div>

            <div className="space-y-2">
              {boardMeetings.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-gray-200 bg-white p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#53565A]">{m.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/70 tabular-nums">
                      {m.meetingDate} · {m.venue}
                    </p>
                    <p className="mt-1 text-[11px] text-[#53565A]/80 line-clamp-2">{m.agenda}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => openEditMeetingModal(m)}
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </Button>
                </div>
              ))}
            </div>

            {/* Action Items */}
            <div className="space-y-2 border-t border-gray-200/80 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]/65">
                Board Action Follow-Ups ({metrics.openActionCount} open)
              </p>
              <div className="space-y-1.5">
                {actionItems.slice(0, 4).map((item) => (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-start gap-2 rounded-lg bg-white px-2.5 py-2 text-xs border border-gray-100"
                  >
                    <input
                      type="checkbox"
                      checked={item.completed}
                      onChange={() => toggleActionItem(item.id)}
                      className="mt-0.5 h-3.5 w-3.5 accent-amber-700"
                    />
                    <span
                      className={cn(
                        'flex-1 text-[#53565A]',
                        item.completed && 'line-through text-[#53565A]/50'
                      )}
                    >
                      {item.description}{' '}
                      <span className="text-[11px] text-[#53565A]/60">({item.ownerPillar})</span>
                    </span>
                  </label>
                ))}
              </div>
              <form onSubmit={handleAddActionItem} className="flex flex-wrap gap-2 pt-1">
                <Input
                  value={newActionText}
                  onChange={(e) => setNewActionText(e.target.value)}
                  placeholder="Add a Board follow-up item..."
                  className="flex-1 min-w-[180px] text-xs"
                />
                <Input
                  value={newActionOwner}
                  onChange={(e) => setNewActionOwner(e.target.value)}
                  placeholder="Steward"
                  className="w-32 text-xs"
                />
                <Button type="submit" size="sm" variant="outline">
                  <Plus className="h-3.5 w-3.5" />
                  Add
                </Button>
              </form>
            </div>
          </div>

          {/* Card 2: Master Roster, 7-Day Claim Links & Outlines Archive */}
          <div className="space-y-4">
            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                    <Users className="h-4 w-4 text-[#CB333B]" />
                    Master Roster &amp; 7-Day Claim Links
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#53565A]/75">
                    Issue single-use 7-day Claim Links so newly encountered couples and priests
                    can claim and care for their own profile.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-gray-200 bg-white p-3">
                  <p className="text-[11px] text-[#53565A]/70">Total Directory Records</p>
                  <p className="mt-1 font-heading text-xl font-bold text-[#53565A] tabular-nums">
                    {communityProfiles.length}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-[11px] text-amber-900/80">Unclaimed Profiles</p>
                  <p className="mt-1 font-heading text-xl font-bold text-amber-800 tabular-nums">
                    {metrics.unclaimedProfilesCount}
                  </p>
                </div>
              </div>
              <Link
                href="/roster"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#CB333B] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#b22931]"
              >
                Open Master Roster &amp; Claim Links
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                <BookOpen className="h-4 w-4 text-[#00A3AD]" />
                Outlines &amp; Diocesan Archives
              </h3>
              <p className="text-xs text-[#53565A]/75">
                {libraryDocuments.length} indexed outlines, enrichment materials, and diocesan
                archive documents stewarded for our community.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/library"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD]"
                >
                  Open Outlines &amp; Library
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/leadership/hall-of-servants"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#53565A] hover:border-[#F0B323]"
                >
                  Hall of Servants
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Semiannual Zone Report to NET & Historical Mandates Import */}
        <div className="space-y-4 border-t border-gray-100 pt-4">
          <GovernanceSatellitesAndReportCard canManage={editable} />
          <HistoricalMandatesCsvImportCard canManage={editable} />
        </div>
      </section>
      </AdaptiveWidgetCard>
    );
  };

  const renderFinanceSection = (isPrimary: boolean) => {
    const editable = canEditFinance;

    if (!editable) {
      // STRICTLY READ-ONLY AGGREGATE STATUS FOR SIBLING COUPLES (ZERO INDIVIDUAL DONOR DETAILS!)
      return (
        <AdaptiveWidgetCard
          key="finance"
          title="finance shared status"
          category="Pillar 4 · Finance (Read-Only)"
          subtitle="Aggregate diocesan treasury health & Weekend audits"
          icon={<Coins className="h-5 w-5" />}
          iconContainerClass="bg-emerald-50 text-emerald-700"
          accent="teal"
          metrics={[
            { value: metrics.treasuryHealthLabel, label: 'Treasury', tone: 'emerald' },
            { value: metrics.auditedWeekendReports, label: 'Audited', tone: 'teal' },
          ]}
          modalMaxWidthClass="sm:max-w-2xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card
          aria-label="Finance Shared Status"
          className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                Pillar 4 · Finance Couple
              </p>
              <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
                finance shared status
              </h2>
            </div>
            {renderPortfolioBadge(false)}
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setReadOnlySummaryModal('finance')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setReadOnlySummaryModal('finance');
              }
            }}
            className={cn(
              'group grid grid-cols-1 gap-3 rounded-xl border-2 border-[#00A3AD]/65 bg-[#FAFAF8] p-4 shadow-xs transition-all hover:border-[#00A3AD] hover:shadow-md active:scale-[0.99] sm:grid-cols-3',
              CLICKABLE_CARD_CLASS
            )}
          >
            <div>
              <p className="text-[11px] text-[#53565A]/70">Aggregate Treasury Health</p>
              <p className="mt-1 font-heading text-base font-bold text-emerald-700">
                {metrics.treasuryHealthLabel}
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                Donor details private to Finance &amp; ZET
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#53565A]/70">Weekend Financial Reports</p>
              <p className="mt-1 font-heading text-base font-bold text-[#53565A] tabular-nums">
                {metrics.auditedWeekendReports} audited · {metrics.pendingWeekendReports} pending
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/70">
                Including Sunday Talk 12 Take Reports
              </p>
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-[11px] text-[#53565A]/70">Annual Budget Status</p>
                <p className="mt-1 font-heading text-base font-bold text-emerald-700">
                  On track for 2026
                </p>
              </div>
              <div className="mt-2 flex justify-end">
                <CardViewDetailsCue label="View aggregate summary" />
              </div>
            </div>
          </div>
        </Card>
        </AdaptiveWidgetCard>
      );
    }

    // FULL EDITABLE FINANCE STEWARDSHIP
    return (
      <AdaptiveWidgetCard
        key="finance"
        id="portfolio-finance"
        title="treasury ledger, love offerings & weekend finances"
        category="Pillar 4 · Finance Stewardship"
        subtitle="Manage diocesan ledger entries, Talk 12 Love Offerings, and Weekend financial reports"
        icon={<Coins className="h-5 w-5" />}
        iconContainerClass="bg-emerald-50 text-emerald-700"
        accent="teal"
        metrics={[
          { value: formatPHP(metrics.netBalance), label: 'Net Balance', tone: 'emerald' },
          { value: ledgerEntries.length, label: 'Entries', tone: 'teal' },
        ]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName={cn(
          'border shadow-none',
          isPrimary ? 'border-emerald-500 ring-1 ring-emerald-500/25 shadow-xs' : 'border-gray-200'
        )}
      >
      <section
        aria-label="Finance Stewardship"
        className="p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              Pillar 4 · Finance Stewardship
            </p>
            <h2 className="font-heading text-xl font-medium lowercase text-[#53565A]">
              diocesan treasury, budget, weekend audits &amp; filings
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Faithful financial stewardship of our Diocesan Treasury Ledger, Annual Operating
              Budget, Weekend Financial Reports (including Sunday Talk 12 Take), and civil/canonical
              filings.
            </p>
          </div>
          {renderPortfolioBadge(true)}
        </div>

        {/* Treasury Summary Strip */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
            <p className="text-[11px] font-semibold text-emerald-900/80">Net Treasury Balance</p>
            <p className="mt-1 font-heading text-xl font-bold text-emerald-800 tabular-nums">
              {formatPHP(metrics.netBalance)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
            <p className="text-[11px] text-[#53565A]/70">Total Inflows Recorded</p>
            <p className="mt-1 font-heading text-lg font-bold text-[#53565A] tabular-nums">
              {formatPHP(metrics.totalIncome)}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
            <p className="text-[11px] text-[#53565A]/70">Total Disbursements</p>
            <p className="mt-1 font-heading text-lg font-bold text-[#53565A] tabular-nums">
              {formatPHP(metrics.totalExpense)}
            </p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
            <p className="text-[11px] text-amber-900/80">Weekend Audits</p>
            <p className="mt-1 font-heading text-lg font-bold text-amber-800 tabular-nums">
              {metrics.auditedWeekendReports} audited · {metrics.pendingWeekendReports} pending
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Diocesan Treasury Ledger */}
          <div className="lg:col-span-7 rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                <Coins className="h-4 w-4 text-emerald-700" />
                Diocesan Treasury Ledger
              </h3>
              <Button type="button" size="sm" variant="primary" onClick={openNewLedgerModal}>
                <Plus className="h-3.5 w-3.5" />
                Record Entry
              </Button>
            </div>

            <div className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
              {ledgerEntries.length === 0 ? (
                <p className="p-4 text-center text-xs text-[#53565A]/65">
                  No ledger entries recorded yet.
                </p>
              ) : (
                ledgerEntries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#53565A]">{entry.description}</p>
                      <p className="text-[11px] text-[#53565A]/65 tabular-nums">
                        {entry.recordedAt} · {entry.category.replace('_', ' ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span
                        className={cn(
                          'font-heading text-sm font-bold tabular-nums',
                          entry.entryType === 'income' ? 'text-emerald-700' : 'text-[#CB333B]'
                        )}
                      >
                        {entry.entryType === 'income' ? '+' : '-'}
                        {formatPHP(entry.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditLedgerModal(entry)}
                        className="cursor-pointer rounded-lg border border-gray-200 p-1.5 text-[#53565A] hover:border-emerald-400 hover:text-emerald-800"
                        aria-label={`Edit ${entry.description}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Weekend Financial Reports Collation + Annual Budget & Compliance Filings */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                <Landmark className="h-4 w-4 text-emerald-700" />
                Weekend Audits &amp; Sunday Talk 12 Take
              </h3>
              <p className="text-xs text-[#53565A]/75">
                Review Presenting Team certified Weekend Financial Reports, reconcile checks &amp;
                pledges, and publish aggregate Take summaries for Pillar 1.
              </p>
              <Link
                href="/structure/finance/weekends"
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                Open Weekend Financial Collation
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                <FileCheck2 className="h-4 w-4 text-amber-700" />
                Annual Budget &amp; Civil / Canonical Filings
              </h3>
              <div className="space-y-2">
                {complianceFilings.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#53565A]">{f.title}</p>
                      <p className="text-[11px] text-[#53565A]/65 tabular-nums">
                        {f.authority} · Due {f.dueDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => cycleComplianceStatus(f.id)}
                      className={cn(
                        'cursor-pointer shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
                        f.status === 'Current'
                          ? 'bg-emerald-100 text-emerald-800'
                          : f.status === 'Preparing'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-[#53565A]'
                      )}
                      title="Click to cycle status"
                    >
                      {f.status}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      </AdaptiveWidgetCard>
    );
  };

  const renderGovernanceSection = (isPrimary: boolean) => {
    const editable = canEditGovernance;

    if (!editable) {
      // STRICTLY READ-ONLY AGGREGATE STATUS FOR SIBLING COUPLES (NEVER EXPOSE INCIDENTS OR CASE NOTES!)
      return (
        <AdaptiveWidgetCard
          key="governance"
          title="governance & care shared status"
          category="Pillar 4 · Governance & Care (Read-Only)"
          subtitle="Venue readiness, committees, and active mandates"
          icon={<ShieldCheck className="h-5 w-5" />}
          iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
          accent="red"
          metrics={[
            { value: metrics.activeMandates.length, label: 'Mandates', tone: 'teal' },
            {
              value: metrics.overdueReviews === 0 ? 'All Current' : `${metrics.overdueReviews} Due`,
              label: 'Reviews',
              tone: metrics.overdueReviews === 0 ? 'emerald' : 'red',
            },
          ]}
          modalMaxWidthClass="sm:max-w-2xl"
          inlineClassName="border-0 bg-transparent shadow-none"
        >
        <Card
          aria-label="Governance and Care Shared Status"
          className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#53565A]">
                Pillar 4 · Governance &amp; Care Couple
              </p>
              <h2 className="font-heading text-lg font-medium lowercase text-[#53565A]">
                governance &amp; care shared status
              </h2>
            </div>
            {renderPortfolioBadge(false)}
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setReadOnlySummaryModal('governance')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setReadOnlySummaryModal('governance');
              }
            }}
            className={cn(
              'group grid grid-cols-1 gap-3 rounded-xl border-2 border-[#00A3AD]/65 bg-[#FAFAF8] p-4 shadow-xs transition-all hover:border-[#00A3AD] hover:shadow-md active:scale-[0.99] sm:grid-cols-3',
              CLICKABLE_CARD_CLASS
            )}
          >
            <div>
              <p className="text-[11px] text-[#53565A]/70">Safeguarding &amp; Privacy Readiness</p>
              <p className="mt-1 font-heading text-base font-bold text-emerald-700">
                {metrics.overdueReviews === 0
                  ? 'Protocols current; 0 overdue reviews'
                  : `${metrics.overdueReviews} venue / privacy review${metrics.overdueReviews === 1 ? '' : 's'} due`}
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/65">
                Confidential vault shared strictly with ZET
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#53565A]/70">Active Ad Hoc Committees</p>
              <p className="mt-1 font-heading text-base font-bold text-[#53565A] tabular-nums">
                {metrics.activeCommitteeCount} serving
              </p>
              <p className="mt-0.5 text-[11px] text-[#53565A]/70">
                {adHocCommittees[0]?.name || 'Diocesan committees'}
              </p>
            </div>
            <div className="flex flex-col justify-between">
              <div>
                <p className="text-[11px] text-[#53565A]/70">Leadership Transmission</p>
                <p className="mt-1 font-heading text-base font-bold text-[#53565A] tabular-nums">
                  {metrics.activeMandates.length} active mandates
                </p>
              </div>
              <div className="mt-2 flex justify-end">
                <CardViewDetailsCue label="View readiness status" />
              </div>
            </div>
          </div>
        </Card>
        </AdaptiveWidgetCard>
      );
    }

    // FULL EDITABLE GOVERNANCE & CARE STEWARDSHIP (SHARED SAFEGUARDING VAULT WITH ZET ONLY)
    return (
      <AdaptiveWidgetCard
        key="governance"
        id="portfolio-governance"
        title="governance, safeguarding & pastoral care"
        category="Pillar 4 · Governance & Care Stewardship"
        subtitle="Safeguarding vault, RA 10173 compliance, satellites, and canonical care"
        icon={<ShieldCheck className="h-5 w-5" />}
        iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
        accent="red"
        metrics={[{ value: 'ZET + Gov', label: 'Role-Locked', tone: 'red' }]}
        modalMaxWidthClass="sm:max-w-3xl"
        inlineClassName={cn(
          'border shadow-none',
          isPrimary ? 'border-[#CB333B]/70 ring-1 ring-[#CB333B]/20 shadow-xs' : 'border-gray-200'
        )}
      >
      <section
        aria-label="Governance and Care Stewardship"
        className="p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
              Pillar 4 · Governance &amp; Care Stewardship
            </p>
            <h2 className="font-heading text-xl font-medium lowercase text-[#53565A]">
              board care, safeguarding vault, ra 10173 privacy &amp; bishop liaison
            </h2>
            <p className="text-xs text-[#53565A]/75">
              Caring for the dignity, safety, and unity of our diocesan community—Board &amp; Ad
              Hoc Committees, confidential Good Treatment &amp; Care vault (with ZET only), RA
              10173 privacy reviews, Bishop liaison, and Leadership Transmission readiness.
            </p>
          </div>
          {renderPortfolioBadge(true)}
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column: Safeguarding Vault (ZET & Governance ONLY) + RA 10173 Checks */}
          <div className="lg:col-span-6 space-y-4">
            {canAccessConfidentialVault && (
              <div className="rounded-xl border border-[#CB333B]/30 bg-[#FFF8F8] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#8A1C22]">
                    <Lock className="h-4 w-4 text-[#CB333B]" />
                    Safeguarding / Good Treatment &amp; Care Vault
                  </h3>
                  <span className="rounded-full bg-[#CB333B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#8A1C22]">
                    Governance &amp; ZET Only
                  </span>
                </div>
                <p className="text-xs text-[#53565A]/85">
                  Strictly confidential space shared exclusively with the Zone Ecclesial Team.
                  Secretariat, Finance, and other pillars only ever see aggregate readiness status.
                </p>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#CB333B]/20 bg-white px-3.5 py-2.5 text-xs">
                  <span className="text-[#53565A]">
                    Confidential care files:{' '}
                    <strong className="tabular-nums">{safeguardingIncidents.length}</strong> (
                    <strong className="tabular-nums">{metrics.openIncidentsCount}</strong> active)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => setVaultModalOpen(true)}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Open Confidential Vault
                  </Button>
                </div>
              </div>
            )}

            {/* RA 10173 Data Privacy & Safe Environment Checklist */}
            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <ShieldCheck className="h-4 w-4 text-emerald-700" />
                  RA 10173 Data Privacy &amp; Venue Care Checks
                </h3>
                <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                  {metrics.compliantAudits} / {safeguardingAudits.length} current
                </span>
              </div>
              <div className="space-y-2">
                {safeguardingAudits.map((audit) => (
                  <label
                    key={audit.id}
                    className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-gray-200 bg-white p-3 text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={audit.isCompliant}
                      onChange={() =>
                        toggleAuditCompliance(
                          audit.id,
                          profile.coupleNickname || 'Governance & Care'
                        )
                      }
                      className="mt-0.5 h-4 w-4 accent-emerald-700"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-[#53565A]">{audit.venueName}</p>
                      <p className="mt-0.5 text-[11px] text-[#53565A]/75">{audit.checklistItem}</p>
                      {audit.verifiedBy && (
                        <p className="mt-1 text-[10px] text-emerald-700">
                          Verified by {audit.verifiedBy}
                        </p>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Board & Ad Hoc Committees + Parish/Bishop Liaison + Leadership Transmission */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <ClipboardList className="h-4 w-4 text-[#00A3AD]" />
                  Zone Board &amp; Ad Hoc Committees
                </h3>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setCommitteeModalOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Committee
                </Button>
              </div>
              <div className="space-y-2">
                {adHocCommittees.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-gray-200 bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#53565A]">{c.name}</p>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        {c.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#53565A]/75">
                      Led by <strong>{c.leadCouple}</strong>
                    </p>
                    <p className="mt-1 text-[11px] text-[#53565A]/70">{c.purpose}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <HeartHandshake className="h-4 w-4 text-[#CB333B]" />
                  Parish &amp; Diocesan Bishop Liaison Logs
                </h3>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setLiaisonModalOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Log Visit / Note
                </Button>
              </div>
              <div className="space-y-2">
                {bishopLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-gray-200 bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-[#53565A]">{log.subject}</p>
                      <span className="font-mono text-[10px] text-[#53565A]/65 tabular-nums">
                        {log.date}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-[#007a82]">
                      {log.contactOffice}
                    </p>
                    <p className="mt-1 text-[11px] text-[#53565A]/80">{log.summary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-heading text-sm font-semibold text-[#53565A]">
                  <Award className="h-4 w-4 text-[#F0B323]" />
                  Leadership Transmission Handover Readiness
                </h3>
                <p className="mt-0.5 text-xs text-[#53565A]/75 tabular-nums">
                  {metrics.activeMandates.length} active diocesan mandates documented for smooth
                  transmission.
                </p>
              </div>
              <Link
                href="/leadership/hall-of-servants"
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#53565A] hover:border-[#CB333B]"
              >
                Open Hall of Servants
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>
      </AdaptiveWidgetCard>
    );
  };

  return (
    <div className="space-y-7">
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 text-[#F0B323]" />
          {toast}
        </div>
      )}

      {/* Top Hero: Original Weekend Banner + [Edit My Profile] + 10/10 DQ Generator */}
      <RoleDashboardHero
        ariaLabel="Pillar 4 Shared Home Dashboard Hero"
        heroGridClassName="p1-hero-grid"
        sustainBorderedWidget
        leftSlot={
          <AdaptiveWidgetCard
            title={
              activeRole === 'pillar_structure_secretariat'
                ? 'secretariat & board stewardship'
                : activeRole === 'pillar_structure_finance'
                  ? 'treasury & weekend audits'
                  : activeRole === 'pillar_structure_governance'
                    ? 'safeguarding & ra 10173 care'
                    : 'organizing our love — together'
            }
            category={`Pillar 4 · ${activePortfolioLabel}`}
            subtitle={
              activeRole === 'pillar_structure_secretariat'
                ? 'Zone Board agenda, 7-day Claim Links & NET reports'
                : activeRole === 'pillar_structure_finance'
                  ? 'Diocesan treasury health & per-Weekend financial audits'
                  : activeRole === 'pillar_structure_governance'
                    ? 'Safeguarding vault, RA 10173 readiness & active mandates'
                    : 'Secretariat, Finance, and Governance & Care stewardship'
            }
            icon={
              activeRole === 'pillar_structure_secretariat' ? (
                <ScrollText className="h-5 w-5" />
              ) : activeRole === 'pillar_structure_finance' ? (
                <Coins className="h-5 w-5" />
              ) : activeRole === 'pillar_structure_governance' ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <Building2 className="h-5 w-5" />
              )
            }
            iconContainerClass="bg-[#CB333B]/10 text-[#CB333B]"
            accent={
              activeRole === 'pillar_structure_secretariat'
                ? 'gold'
                : activeRole === 'pillar_structure_finance'
                  ? 'teal'
                  : 'red'
            }
            metrics={
              activeRole === 'pillar_structure_secretariat'
                ? [
                    { value: metrics.openActionCount, label: 'Follow-Ups', tone: 'gold' },
                    { value: metrics.unclaimedProfilesCount, label: 'Claim Links', tone: 'teal' },
                    { value: boardMeetings.length, label: 'Minutes', tone: 'default' },
                  ]
                : activeRole === 'pillar_structure_finance'
                  ? [
                      { value: formatPHP(metrics.netBalance), label: 'Balance', tone: 'emerald' },
                      { value: metrics.pendingWeekendReports, label: 'Audits Due', tone: 'gold' },
                      { value: metrics.auditedWeekendReports, label: 'Audited', tone: 'teal' },
                    ]
                  : activeRole === 'pillar_structure_governance'
                    ? [
                        { value: `${metrics.compliantAudits}/${safeguardingAudits.length}`, label: 'RA 10173', tone: 'emerald' },
                        { value: metrics.overdueReviews, label: 'Reviews Due', tone: metrics.overdueReviews > 0 ? 'red' : 'teal' },
                        { value: metrics.activeMandates.length, label: 'Mandates', tone: 'gold' },
                      ]
                    : [
                        { value: metrics.treasuryHealthLabel, label: 'Treasury', tone: 'emerald' },
                        { value: metrics.unclaimedProfilesCount, label: 'Claim Links', tone: 'gold' },
                        { value: metrics.overdueReviews, label: 'Reviews Due', tone: 'teal' },
                      ]
            }
            modalMaxWidthClass="sm:max-w-2xl"
            inlineClassName="border-0 bg-transparent shadow-none"
          >
          <Card className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#CB333B]">
                  <Building2 className="h-3.5 w-3.5" />
                  Pillar 4 · Shared Home for Structure
                </p>
                <span className="rounded-full border border-gray-200 bg-[#FAFAF8] px-2.5 py-0.5 text-[11px] font-semibold text-[#53565A]">
                  {activePortfolioLabel}
                </span>
              </div>
              <h1 className="font-heading text-xl font-medium tracking-tight text-[#53565A] lowercase sm:text-2xl">
                organizing our love — together
              </h1>
              <p className="text-xs leading-relaxed text-[#53565A]/80">
                One shared home for our three Pillar 4 couples—<strong>Secretariat</strong>,{' '}
                <strong>Finance</strong>, and <strong>Governance &amp; Care</strong>. Your own
                stewardship appears first with full editing care, while your sibling portfolios
                share calm read-only status updates below.
              </p>
            </div>

            {/* 3-Couple Portfolio Status Bar */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
              <div
                className={cn(
                  'rounded-xl border p-3',
                  canEditSecretariat
                    ? 'border-[#F0B323] bg-[#FFFDF7]'
                    : 'border-gray-200 bg-[#FAFAF8]'
                )}
              >
                <p className="text-[11px] font-semibold text-amber-900">Secretariat</p>
                <p className="mt-1 font-semibold text-[#53565A] tabular-nums">
                  {metrics.unclaimedProfilesCount} unclaimed links
                </p>
                <p className="mt-0.5 text-[10px] text-[#53565A]/70">
                  {canEditSecretariat ? 'Editable' : 'Read-only status'}
                </p>
              </div>
              <div
                className={cn(
                  'rounded-xl border p-3',
                  canEditFinance
                    ? 'border-emerald-400 bg-emerald-50/50'
                    : 'border-gray-200 bg-[#FAFAF8]'
                )}
              >
                <p className="text-[11px] font-semibold text-emerald-900">Finance</p>
                <p className="mt-1 font-semibold text-[#53565A]">
                  {canEditFinance
                    ? formatPHP(metrics.netBalance)
                    : metrics.treasuryHealthLabel}
                </p>
                <p className="mt-0.5 text-[10px] text-[#53565A]/70">
                  {canEditFinance ? 'Editable' : 'Read-only aggregate'}
                </p>
              </div>
              <div
                className={cn(
                  'rounded-xl border p-3',
                  canEditGovernance
                    ? 'border-[#CB333B]/50 bg-[#FFF8F8]'
                    : 'border-gray-200 bg-[#FAFAF8]'
                )}
              >
                <p className="text-[11px] font-semibold text-[#8A1C22]">Governance &amp; Care</p>
                <p className="mt-1 font-semibold text-[#53565A] tabular-nums">
                  {metrics.overdueReviews === 0
                    ? 'Protocols current'
                    : `${metrics.overdueReviews} review due`}
                </p>
                <p className="mt-0.5 text-[10px] text-[#53565A]/70">
                  {canEditGovernance ? 'Editable' : 'Read-only status'}
                </p>
              </div>
            </div>
          </Card>
          </AdaptiveWidgetCard>
        }
      />

      {(canEditFinance || isZET) && (
        <PillarFlaggedEffortsStrip pillar="pillar_structure_finance" />
      )}

      {/* Three Distinct Portfolios — Own Stewardship FIRST, Siblings Read-Only Below */}
      <div className="p1-below-grid space-y-6 lg:block">
        {orderedPortfolios.map((portfolioKey, idx) => {
          const isPrimary = idx === 0;
          if (portfolioKey === 'secretariat') return renderSecretariatSection(isPrimary);
          if (portfolioKey === 'finance') return renderFinanceSection(isPrimary);
          return renderGovernanceSection(isPrimary);
        })}
      </div>

      {/* Cross-Pillar Interconnection (Strictly Read-Only) */}
      <CrossPillarHandoffs currentPillar="structure" />

      {/* ===================================================================== */}
      {/* READ-ONLY SIBLING SUMMARY MODAL (top-right ✕, Esc + backdrop)         */}
      {/* ===================================================================== */}
      <UniversalCardModal
        open={Boolean(readOnlySummaryModal)}
        onOpenChange={(open) => {
          if (!open) setReadOnlySummaryModal(null);
        }}
        title={
          readOnlySummaryModal === 'secretariat'
            ? 'Secretariat — Shared Status Summary'
            : readOnlySummaryModal === 'finance'
              ? 'Finance — Aggregate Stewardship Summary'
              : 'Governance & Care — Readiness Summary'
        }
        entityCategory="Pillar 4 Sibling Portfolio"
        subtitle="Read-only visibility across Pillar 4 couples. Editing remains with the stewarding couple and ZET."
        canEdit={false}
        headerBadges={
          <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-[#FAFAF8] px-2.5 py-0.5 text-[11px] font-medium text-[#53565A]">
            <Eye className="h-3 w-3" />
            Read-Only Status
          </span>
        }
      >
        {readOnlySummaryModal === 'secretariat' && (
          <div className="space-y-3 text-xs text-[#53565A]">
            <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
              <p className="text-[11px] text-[#53565A]/70">Last Approved Zone Board Minutes</p>
              <p className="mt-1 font-semibold text-[#53565A]">
                {metrics.latestMeeting?.title || 'Zone Board Meeting'} ·{' '}
                {metrics.latestMeeting?.meetingDate || 'Current quarter'}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Semiannual NET Report</p>
                <p className="mt-1 font-semibold text-emerald-700">Ready for ZET review</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Unclaimed Profiles</p>
                <p className="mt-1 font-semibold text-amber-800 tabular-nums">
                  {metrics.unclaimedProfilesCount} awaiting 7-day Claim Link
                </p>
              </div>
            </div>
          </div>
        )}

        {readOnlySummaryModal === 'finance' && (
          <div className="space-y-3 text-xs text-[#53565A]">
            <p className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-emerald-950">
              To honor donor privacy, individual gift details and raw ledger entries are visible
              only to the Finance Couple and ZET. Below is the shared diocesan health status.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Aggregate Treasury Health</p>
                <p className="mt-1 font-semibold text-emerald-700">{metrics.treasuryHealthLabel}</p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Weekend Reports</p>
                <p className="mt-1 font-semibold text-[#53565A] tabular-nums">
                  {metrics.auditedWeekendReports} audited · {metrics.pendingWeekendReports} pending
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-[#FAFAF8] p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Annual Budget</p>
                <p className="mt-1 font-semibold text-emerald-700">Approved &amp; on track</p>
              </div>
            </div>
          </div>
        )}

        {readOnlySummaryModal === 'governance' && (
          <div className="space-y-3 text-xs text-[#53565A]">
            <p className="rounded-xl border border-gray-200 bg-[#FAFAF8] px-3.5 py-2.5 text-[#53565A]">
              Confidential Safeguarding / Good Treatment &amp; Care records are strictly protected
              and shared only between Governance &amp; Care and ZET.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Safeguarding &amp; RA 10173 Status</p>
                <p className="mt-1 font-semibold text-emerald-800">
                  {metrics.overdueReviews === 0
                    ? 'Protocols current; 0 overdue reviews'
                    : `${metrics.overdueReviews} periodic venue review(s) scheduled`}
                </p>
              </div>
              <div className="rounded-xl border border-gray-200 bg-white p-3.5">
                <p className="text-[11px] text-[#53565A]/70">Active Ad Hoc Committees</p>
                <ul className="mt-1 space-y-1">
                  {adHocCommittees.map((c) => (
                    <li key={c.id} className="font-medium text-[#53565A]">
                      • {c.name}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </UniversalCardModal>

      {/* ===================================================================== */}
      {/* EDITABLE MODALS (Strictly Role-Guarded)                               */}
      {/* ===================================================================== */}
      <UniversalCardModal
        open={Boolean(editingMeeting)}
        onOpenChange={(open) => {
          if (!open) setEditingMeeting(null);
        }}
        title="Edit Zone Board Agenda & Minutes"
        entityCategory="Pillar 4 · Secretariat"
        canEdit={false}
      >
        <form onSubmit={handleSaveMeeting} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Meeting Title</label>
            <Input
              required
              value={meetTitle}
              onChange={(e) => setMeetTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Meeting Date</label>
              <Input
                type="date"
                required
                value={meetDate}
                onChange={(e) => setMeetDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Venue / Host</label>
              <Input
                required
                value={meetVenue}
                onChange={(e) => setMeetVenue(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">
              Agenda &amp; Approved Minutes Summary
            </label>
            <Textarea
              rows={4}
              value={meetAgenda}
              onChange={(e) => setMeetAgenda(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditingMeeting(null)}>
              <X className="h-3.5 w-3.5" />
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <Check className="h-3.5 w-3.5" />
              Save Minutes
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={ledgerModalOpen}
        onOpenChange={setLedgerModalOpen}
        title={editingLedgerId ? 'Edit Treasury Ledger Entry' : 'Record Treasury Ledger Entry'}
        entityCategory="Pillar 4 · Finance"
        canEdit={false}
      >
        <form onSubmit={handleSaveLedger} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Description</label>
            <Input
              required
              value={ledDesc}
              onChange={(e) => setLedDesc(e.target.value)}
              placeholder="e.g., March Weekend Retreat House Balance"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Entry Type</label>
              <Select
                value={ledType}
                onChange={(e) => setLedType(e.target.value as 'income' | 'expense')}
              >
                <option value="income">Inflow (Offering / Registration)</option>
                <option value="expense">Outflow (Venue / Ministry Expense)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Amount (PHP)</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                required
                value={ledAmount}
                onChange={(e) => setLedAmount(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Category</label>
              <Select
                value={ledCategory}
                onChange={(e) =>
                  setLedCategory(e.target.value as WeekendLedgerEntry['category'])
                }
              >
                <option value="love_offering">Love Offering</option>
                <option value="candidate_fees">Candidate Registration Fees</option>
                <option value="hotel_venue">Retreat House / Venue</option>
                <option value="supplies">Supplies &amp; Hospitality</option>
                <option value="liturgy">Liturgy &amp; Worship</option>
                <option value="misc">Other Ministry Support</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Date</label>
              <Input
                type="date"
                required
                value={ledDate}
                onChange={(e) => setLedDate(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setLedgerModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              <Check className="h-3.5 w-3.5" />
              Save Entry
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={committeeModalOpen}
        onOpenChange={setCommitteeModalOpen}
        title="Add Ad Hoc Committee"
        entityCategory="Pillar 4 · Governance & Care"
        canEdit={false}
      >
        <form onSubmit={handleAddCommittee} className="space-y-3 text-xs">
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Committee Name</label>
            <Input
              required
              value={commName}
              onChange={(e) => setCommName(e.target.value)}
              placeholder="e.g., World Marriage Day Organizing Circle"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Lead Couple / Priest</label>
            <Input
              required
              value={commLead}
              onChange={(e) => setCommLead(e.target.value)}
              placeholder="e.g., Jay & Ana Mangussad"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Pastoral Purpose</label>
            <Textarea
              rows={3}
              value={commPurpose}
              onChange={(e) => setCommPurpose(e.target.value)}
              placeholder="How this circle serves our diocese..."
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCommitteeModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Save Committee
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      <UniversalCardModal
        open={liaisonModalOpen}
        onOpenChange={setLiaisonModalOpen}
        title="Log Parish / Diocesan Bishop Liaison"
        entityCategory="Pillar 4 · Governance & Care"
        canEdit={false}
      >
        <form onSubmit={handleAddLiaisonLog} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Date</label>
              <Input
                type="date"
                required
                value={liaisonDate}
                onChange={(e) => setLiaisonDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-[#53565A]">Parish / Office</label>
              <Input
                required
                value={liaisonOffice}
                onChange={(e) => setLiaisonOffice(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Subject</label>
            <Input
              required
              value={liaisonSubject}
              onChange={(e) => setLiaisonSubject(e.target.value)}
              placeholder="e.g., Courtesy Visit with Bishop Jesse Mercado"
            />
          </div>
          <div>
            <label className="mb-1 block font-semibold text-[#53565A]">Pastoral Notes</label>
            <Textarea
              rows={3}
              required
              value={liaisonSummary}
              onChange={(e) => setLiaisonSummary(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setLiaisonModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Record Liaison Note
            </Button>
          </div>
        </form>
      </UniversalCardModal>

      {canAccessConfidentialVault && (
        <UniversalCardModal
          open={vaultModalOpen}
          onOpenChange={setVaultModalOpen}
          title="Safeguarding / Good Treatment & Care Vault"
          entityCategory="Strictly Confidential · Governance & ZET Only"
          subtitle="Never visible to Secretariat, Finance, or other pillars."
          canEdit={false}
        >
          <div className="space-y-4 text-xs text-[#53565A]">
            <div className="space-y-2">
              <p className="font-semibold text-[#8A1C22]">
                Recorded Care Files ({safeguardingIncidents.length})
              </p>
              {safeguardingIncidents.length === 0 ? (
                <p className="rounded-xl border border-dashed border-gray-200 bg-[#FAFAF8] p-4 text-center text-[#53565A]/70">
                  No open safeguarding concerns recorded.
                </p>
              ) : (
                <div className="space-y-2">
                  {safeguardingIncidents.map((inc) => (
                    <div
                      key={inc.id}
                      className="rounded-xl border border-[#CB333B]/20 bg-[#FFF8F8] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-[#53565A]">{inc.caseReference}</p>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[#8A1C22] border border-[#CB333B]/20">
                          {inc.severity} · {inc.status.replace('_', ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-[#53565A]/85">
                        {inc.decryptedPreview || 'Encrypted confidential care file'}
                      </p>
                      <p className="mt-1 text-[10px] text-[#53565A]/65 tabular-nums">
                        Logged {inc.reportedDate} by {inc.reportedBy}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {canEditGovernance && (
              <form
                onSubmit={handleLogSafeguardingEntry}
                className="space-y-2.5 border-t border-gray-200 pt-4"
              >
                <p className="font-semibold text-[#53565A]">
                  Log Confidential Good Treatment &amp; Care Note
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <Input
                    required
                    value={incTitle}
                    onChange={(e) => setIncTitle(e.target.value)}
                    placeholder="Context / Venue"
                    className="sm:col-span-2"
                  />
                  <Select
                    value={incSeverity}
                    onChange={(e) =>
                      setIncSeverity(
                        e.target.value as 'advisory' | 'moderate' | 'urgent'
                      )
                    }
                  >
                    <option value="advisory">Advisory</option>
                    <option value="moderate">Moderate</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                </div>
                <Textarea
                  rows={3}
                  required
                  value={incSummary}
                  onChange={(e) => setIncSummary(e.target.value)}
                  placeholder="Confidential pastoral care & follow-up summary..."
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="primary">
                    Log to Confidential Vault
                  </Button>
                </div>
              </form>
            )}
          </div>
        </UniversalCardModal>
      )}
    </div>
  );
}
