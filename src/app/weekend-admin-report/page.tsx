'use client';

import { Card } from '@/components/ui/primitives';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  Crown,
  FileText,
  Landmark,
  Lock,
  Mail,
  MessageSquarePlus,
  Plus,
  Printer,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import {
  buildConcurrenceSlots,
  buildDurationsForMode,
  createBlankAdminReport,
  deriveModalityFromWeekendMode,
} from '@/lib/admin-report-seed';
import { ChangeHistoryButton } from '@/components/audit/ChangeHistoryDrawer';
import { LegacyAdminReportImporter } from '@/components/weekend/LegacyAdminReportImporter';
import { WeekendFinancialReportModal } from '@/components/weekend/WeekendFinancialReportModal';
import { WeekendAdminReportBuilderModal } from '@/components/weekend/WeekendAdminReportBuilderModal';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { formatWeekendName } from '@/lib/utils';
import {
  FINANCIAL_REPORT_STATUS_META,
  getWeekendFinancialPermissions,
} from '@/lib/weekend-financial-report';
import { WEEKEND_MODE_META, resolveWeekendMode } from '@/lib/weekend-modes';
import type {
  ComplianceChoice,
  SetFrequencyChoice,
  WeekendAdminReport,
  WeekendMode,
  YesNoChoice,
} from '@/types/communio';

const STATUS_META: Record<
  WeekendAdminReport['status'],
  { label: string; bg: string; text: string }
> = {
  draft: { label: 'Draft (Admin Team)', bg: 'bg-slate-100', text: 'text-slate-700' },
  pending_concurrence: {
    label: 'Awaiting Presenting Couples Concurrence',
    bg: 'bg-amber-100',
    text: 'text-amber-900',
  },
  revisions_requested: {
    label: 'Revisions Requested by Presenting Couple',
    bg: 'bg-red-100',
    text: 'text-[#CB333B]',
  },
  pending_approval: {
    label: 'Concurred (2/2) — Ready for Final Approval',
    bg: 'bg-[#00A3AD]/15',
    text: 'text-[#007a82]',
  },
  approved: {
    label: 'Approved & Archived',
    bg: 'bg-emerald-100',
    text: 'text-emerald-800',
  },
};

const REPORT_SECTIONS = [
  'Header & Modality',
  'Participants & Duration',
  'Pre-Team Candidates & Rookie Reunion',
  'General Observations of the Weekend',
  'Group Evaluations of Teams',
];

function WeekendAdminReportContent() {
  const searchParams = useSearchParams();
  const queryWeekendId = searchParams.get('weekendId');

  const activeRole = useCommunioStore((s) => s.activeRole);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const weekends = useCommunioStore((s) => s.weekends);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const weekendAdminReports = useCommunioStore((s) => s.weekendAdminReports);
  const saveWeekendAdminReport = useCommunioStore((s) => s.saveWeekendAdminReport);
  const submitWeekendAdminReportForConcurrence = useCommunioStore(
    (s) => s.submitWeekendAdminReportForConcurrence
  );
  const recordPresentingCoupleConcurrence = useCommunioStore(
    (s) => s.recordPresentingCoupleConcurrence
  );
  const suggestAdminReportRevision = useCommunioStore((s) => s.suggestAdminReportRevision);
  const resolveAdminReportRevision = useCommunioStore((s) => s.resolveAdminReportRevision);
  const approveWeekendAdminReport = useCommunioStore((s) => s.approveWeekendAdminReport);

  const completedOrActiveWeekends = useMemo(
    () =>
      [...weekends].sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [weekends]
  );

  const [selectedWeekendId, setSelectedWeekendId] = useState<string>(
    queryWeekendId ||
      weekendAdminReports[0]?.weekendId ||
      completedOrActiveWeekends.find((w) => w.status === 'completed')?.id ||
      completedOrActiveWeekends[0]?.id ||
      'wknd-aug-26'
  );

  const [prevQueryWeekendId, setPrevQueryWeekendId] = useState(queryWeekendId);
  if (queryWeekendId !== prevQueryWeekendId) {
    setPrevQueryWeekendId(queryWeekendId);
    if (queryWeekendId) {
      setSelectedWeekendId(queryWeekendId);
    }
  }

  const selectedWeekend =
    weekends.find((w) => w.id === selectedWeekendId) ?? completedOrActiveWeekends[0];

  const storedReport = useMemo(
    () => weekendAdminReports.find((r) => r.weekendId === selectedWeekend?.id) ?? null,
    [weekendAdminReports, selectedWeekend?.id]
  );

  const normalizeReportForWeekend = (
    report: Omit<WeekendAdminReport, 'id' | 'updatedAt'> & { id?: string }
  ) => {
    const mode = resolveWeekendMode(selectedWeekend);
    const derived = deriveModalityFromWeekendMode(mode);
    return {
      ...report,
      ...derived,
      durations: buildDurationsForMode(mode, report.durations, selectedWeekend?.sessionDates),
    };
  };

  const [draft, setDraft] = useState<Omit<WeekendAdminReport, 'id' | 'updatedAt'> & { id?: string }>(
    () =>
      normalizeReportForWeekend(
        storedReport ?? createBlankAdminReport(selectedWeekend, weekendTeams)
      )
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Sync draft when switching weekends or when store updates
  const [prevDraftWeekendId, setPrevDraftWeekendId] = useState(selectedWeekend?.id);
  const [prevDraftWeekendMode, setPrevDraftWeekendMode] = useState(selectedWeekend?.mode);
  const [prevDraftStoredReport, setPrevDraftStoredReport] = useState(storedReport);
  const [prevDraftWeekendTeams, setPrevDraftWeekendTeams] = useState(weekendTeams);
  if (
    selectedWeekend?.id !== prevDraftWeekendId ||
    selectedWeekend?.mode !== prevDraftWeekendMode ||
    storedReport !== prevDraftStoredReport ||
    weekendTeams !== prevDraftWeekendTeams
  ) {
    setPrevDraftWeekendId(selectedWeekend?.id);
    setPrevDraftWeekendMode(selectedWeekend?.mode);
    setPrevDraftStoredReport(storedReport);
    setPrevDraftWeekendTeams(weekendTeams);
    if (selectedWeekend) {
      if (storedReport) {
        setDraft(normalizeReportForWeekend(storedReport));
      } else {
        setDraft(createBlankAdminReport(selectedWeekend, weekendTeams));
      }
      setSavedNotice(null);
    }
  }

  // Concurrence & Revision UI state
  const [concurNoteBySlot, setConcurNoteBySlot] = useState<Record<string, string>>({});
  const [revisionSlot, setRevisionSlot] = useState<'set_1' | 'set_2' | 'set_3' | null>(null);
  const [revisionSection, setRevisionSection] = useState(REPORT_SECTIONS[3]);
  const [revisionText, setRevisionText] = useState('');
  const [adminReplyMap, setAdminReplyMap] = useState<Record<string, string>>({});
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [reminderSending, setReminderSending] = useState(false);
  const [reminderPreview, setReminderPreview] = useState<{
    deliveryMode: string;
    sentTo: string;
    subject: string;
    textBody?: string;
  } | null>(null);

  const [nowMs] = useState(() => Date.now());

  const endMs = selectedWeekend?.endDate
    ? new Date(`${selectedWeekend.endDate}T00:00:00+08:00`).getTime()
    : Number.NaN;
  const daysSinceWeekendEnd = Number.isNaN(endMs)
    ? 0
    : Math.floor((nowMs - endMs) / (1000 * 60 * 60 * 24));

  const dayPlusOneEligible = daysSinceWeekendEnd >= 1;

  const isZet = activeRole === 'zet_couple' || activeRole === 'zet_priest';
  const isWeekendPillar = activeRole === 'pillar_weekend';
  const isTeamRole = activeRole === 'presenting_team' || isZet || isWeekendPillar;
  const isLockedApproved = draft.status === 'approved';
  const financialPerms = getWeekendFinancialPermissions(activeRole);
  const weekendFinancialReports = useCommunioStore((s) => s.weekendFinancialReports);
  const [financialModalOpen, setFinancialModalOpen] = useState(false);
  const [builderModalOpen, setBuilderModalOpen] = useState<boolean>(
    () => searchParams.get('builder') === '1'
  );
  const selectedFinancialReport = useMemo(
    () =>
      selectedWeekend
        ? weekendFinancialReports.find((r) => r.weekendId === selectedWeekend.id) ?? null
        : null,
    [weekendFinancialReports, selectedWeekend]
  );

  const concurredCount = draft.concurrences.filter((c) => c.status === 'concurred').length;
  const bothCouplesConcurred = draft.concurrences.length >= 2 && concurredCount === 2;
  const requiredApproverRole: 'ZET' | 'Pillar 1: The Weekend' = draft.adminTeamIsZet
    ? 'Pillar 1: The Weekend'
    : 'ZET';
  const currentUserCanApprove =
    bothCouplesConcurred &&
    !isLockedApproved &&
    ((draft.adminTeamIsZet && isWeekendPillar) || (!draft.adminTeamIsZet && isZet));

  const updateAdminTeamSlot = (slot: 'set_1' | 'set_2' | 'set_3') => {
    const adminName =
      slot === 'set_3'
        ? draft.thirdSetterName
        : slot === 'set_2'
        ? draft.secondSetterName
        : draft.firstSetterName;
    setDraft((prev) => ({
      ...prev,
      adminTeamSlot: slot,
      adminTeamName: adminName,
      concurrences: buildConcurrenceSlots(
        slot,
        prev.firstSetterName,
        prev.secondSetterName,
        prev.thirdSetterName,
        prev.concurrences
      ),
    }));
  };

  const handleSaveDraft = () => {
    const id = saveWeekendAdminReport(draft);
    setDraft((prev) => ({ ...prev, id }));
    setSavedNotice('Weekend Admin Report saved to Change History.');
    setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSubmitForConcurrence = () => {
    if (!draft.adminTeamCompletedAllThreeSets) {
      setSavedNotice(
        'Cannot submit: The designated Admin Team must have completed writing all three sets (Set 1, Set 2 & Set 3).'
      );
      return;
    }
    const id = saveWeekendAdminReport(draft);
    submitWeekendAdminReportForConcurrence(id);
    setSavedNotice(
      'Submitted to the two other presenting couples for concurrence!'
    );
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleSendEmailPrompt = async () => {
    if (!selectedWeekend) return;
    setReminderSending(true);
    try {
      const reportUrl =
        typeof window !== 'undefined'
          ? `${window.location.origin}/weekend-admin-report?weekendId=${selectedWeekend.id}`
          : `https://portal.wwme.ph/weekend-admin-report?weekendId=${selectedWeekend.id}`;
      const res = await fetch('/api/admin-report/remind', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekendCode: formatWeekendName(selectedWeekend.startDate),
          weekendEndDate: selectedWeekend.endDate,
          adminTeamName: draft.adminTeamName,
          adminTeamEmail: draft.adminTeamEmail,
          reportUrl,
          daysAfterWeekend: Math.max(1, daysSinceWeekendEnd),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        deliveryMode?: string;
        sentTo?: string;
        subject?: string;
        textBody?: string;
        sentAt?: string;
      };
      if (json.ok) {
        const nextDraft = {
          ...draft,
          lastReminderSentAt: json.sentAt || new Date().toISOString(),
          reminderCount: (draft.reminderCount ?? 0) + 1,
        };
        setDraft(nextDraft);
        saveWeekendAdminReport(nextDraft);
        setReminderPreview({
          deliveryMode: json.deliveryMode || 'preview_ready',
          sentTo: json.sentTo || draft.adminTeamEmail || '',
          subject: json.subject || '',
          textBody: json.textBody,
        });
      }
    } finally {
      setReminderSending(false);
    }
  };

  const handleSuggestRevision = (slot: 'set_1' | 'set_2' | 'set_3', authorName: string) => {
    if (!revisionText.trim()) return;
    const id = draft.id || saveWeekendAdminReport(draft);
    suggestAdminReportRevision(id, {
      authorSlot: slot,
      authorName,
      section: revisionSection,
      suggestion: revisionText,
    });
    setRevisionSlot(null);
    setRevisionText('');
  };

  const handleConcur = (slot: 'set_1' | 'set_2' | 'set_3') => {
    const id = draft.id || saveWeekendAdminReport(draft);
    recordPresentingCoupleConcurrence(id, slot, concurNoteBySlot[slot]);
  };

  const handleApprove = () => {
    if (!draft.id) return;
    const approverLabel = authEmail || (isWeekendPillar ? 'Weekend Pillar Coordinator' : 'Zone Ecclesial Team');
    approveWeekendAdminReport(draft.id, approverLabel, requiredApproverRole, approvalRemarks);
  };

  const totalStart = draft.couplesStart * 2 + draft.priestsStart + draft.religiousStart;
  const totalCompleted =
    draft.couplesCompleted * 2 + draft.priestsCompleted + draft.religiousCompleted;

  const statusMeta = STATUS_META[draft.status];
  const activeReportMode: WeekendMode = resolveWeekendMode(selectedWeekend);
  const reportModeMeta = WEEKEND_MODE_META[activeReportMode];
  const is3reReport = activeReportMode === 'format_3re';
  const maxDurationSlots = is3reReport ? 6 : activeReportMode === 'live_in_2day' ? 2 : 3;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <Card className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/team-portal"
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-[#53565A] hover:border-[#CB333B]/40"
              >
                <ArrowLeft className="h-3 w-3" />
                Team Portal
              </Link>
              <button
                type="button"
                onClick={() => setBuilderModalOpen(true)}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#CB333B] px-3.5 py-1 text-[11px] font-semibold text-white shadow-xs transition-colors hover:bg-[#B02A31]"
              >
                <FileText className="h-3.5 w-3.5" />
                Open 4-Step Report Builder
              </button>
              <EntityTagButton
                size="sm"
                variant={
                  draft.status === 'approved'
                    ? 'emerald'
                    : draft.status === 'pending_approval'
                      ? 'teal'
                      : draft.status === 'revisions_requested'
                        ? 'red'
                        : draft.status === 'pending_concurrence'
                          ? 'amber'
                          : 'slate'
                }
                target={{
                  kind: 'info',
                  category: 'admin report status',
                  title: statusMeta.label,
                  subtitle: selectedWeekend ? formatWeekendName(selectedWeekend.startDate) : undefined,
                  summary: `Concurrence: ${concurredCount}/2 presenting couples. Final approval required by ${requiredApproverRole}.`,
                }}
              >
                {statusMeta.label}
              </EntityTagButton>
              <EntityTagButton
                size="sm"
                variant="gold"
                target={
                  selectedWeekend
                    ? { kind: 'weekend', weekendId: selectedWeekend.id }
                    : {
                        kind: 'info',
                        category: 'weekend modality',
                        title: reportModeMeta.badgeLabel,
                        subtitle: reportModeMeta.scheduleSummary,
                        summary: reportModeMeta.shortDescription,
                      }
                }
              >
                {reportModeMeta.badgeLabel}
              </EntityTagButton>
            </div>
            <h1 className="font-heading text-xl sm:text-2xl font-bold text-[#53565A]">
              WORLDWIDE MARRIAGE ENCOUNTER, PHILIPPINES — Weekend Admin Report
            </h1>
            <p className="text-xs text-slate-600">
              Prepared by the Admin Team for recently completed Weekends • Requires concurrence of
              both other presenting couples before{' '}
              <strong>{requiredApproverRole}</strong> approval.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 print:hidden">
            <select
              aria-label="Select Weekend"
              value={selectedWeekendId}
              onChange={(e) => setSelectedWeekendId(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-[#53565A]"
            >
              {[...completedOrActiveWeekends]
                .sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {formatWeekendName(w.startDate)} ({w.status})
                  </option>
                ))}
            </select>
            {draft.id && (
              <ChangeHistoryButton
                entryId={draft.id}
                entryLabel={`Admin Report — ${formatWeekendName(selectedWeekend.startDate)}`}
                className="border border-[#00A3AD]/35 bg-[#00A3AD]/10 text-[#007a82]"
              />
            )}
            {financialPerms.canViewReport && (
              <button
                type="button"
                onClick={() => setFinancialModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#CB333B] px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#b02b32] transition"
              >
                <Coins className="h-3.5 w-3.5 text-[#F0B323]" />
                Weekend Financial Report
                {selectedFinancialReport && (
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[10px] font-extrabold">
                    {FINANCIAL_REPORT_STATUS_META[selectedFinancialReport.status].shortLabel}
                  </span>
                )}
              </button>
            )}
            {financialPerms.canAuditFinance && (
              <Link
                href="/structure/finance/weekends"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#00A3AD]/40 bg-[#00A3AD]/10 px-3 py-2 text-xs font-bold text-[#007a82] hover:bg-[#00A3AD]/20 transition"
              >
                <Landmark className="h-3.5 w-3.5" />
                Finance Stewardship
              </Link>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[#53565A] hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5 text-[#00A3AD]" />
              Print Report
            </button>
          </div>
        </div>

        {/* Governance Conflict-of-Interest Banner */}
        <div
          className={`mt-4 rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs ${
            draft.adminTeamIsZet
              ? 'border-amber-300 bg-amber-50/80 text-amber-950'
              : 'border-[#00A3AD]/30 bg-[#00A3AD]/[0.06] text-[#005f66]'
          }`}
        >
          <div className="flex items-start gap-2.5">
            {draft.adminTeamIsZet ? (
              <AlertTriangle className="h-4.5 w-4.5 text-amber-700 shrink-0 mt-0.5" />
            ) : (
              <Crown className="h-4.5 w-4.5 text-[#00A3AD] shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-semibold">
                {draft.adminTeamIsZet
                  ? 'Independent Review Safeguard Active: Admin Team is the ZET'
                  : 'Standard Guideline: Zone Ecclesial Team (ZET) Final Approval'}
              </p>
              <p className="text-[11px] opacity-90 mt-0.5">
                {draft.adminTeamIsZet
                  ? 'Because the Admin Team is the ZET, this report requires concurrence from both other presenting couples and final approval from Pillar 1 (The Weekend).'
                  : 'Once submitted by the Admin Team and concurred by both other presenting couples, the ZET holds final approval credentials.'}
              </p>
            </div>
          </div>

          {!isLockedApproved && (
            <label className="inline-flex items-center gap-2 rounded-lg bg-white/90 border border-slate-200 px-3 py-1.5 font-semibold text-slate-800 cursor-pointer shrink-0 print:hidden">
              <input
                type="checkbox"
                checked={draft.adminTeamIsZet}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, adminTeamIsZet: e.target.checked }))
                }
                className="rounded border-slate-300 text-[#CB333B]"
              />
              Admin Team is the ZET
            </label>
          )}
        </div>

        {/* Automated Day +1 Post-Weekend Email Prompt & Admin Team 3-Set Qualification */}
        <div className="mt-3 rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between text-xs print:hidden">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <EntityTagButton
                size="xs"
                variant="red"
                icon={<Mail className="h-3 w-3" />}
                target={{
                  kind: 'info',
                  category: 'automation',
                  title: 'Day +1 Auto-Email Prompt',
                  subtitle: `Admin Team: ${draft.adminTeamName}`,
                  summary: 'Automatically prompts the designated Admin Team one day after Weekend completion to prepare the official report.',
                }}
              >
                Day +1 Auto-Email Prompt
              </EntityTagButton>
              {dayPlusOneEligible ? (
                <span className="text-[11px] font-semibold text-emerald-700">
                  Eligible now (Day +{daysSinceWeekendEnd} after {selectedWeekend?.endDate})
                </span>
              ) : (
                <span className="text-[11px] text-slate-500">
                  Scheduled to prompt 1 day after Weekend completion ({selectedWeekend?.endDate})
                </span>
              )}
              {draft.lastReminderSentAt && (
                <span className="text-[11px] text-slate-500">
                  • Last sent {new Date(draft.lastReminderSentAt).toLocaleDateString('en-PH')} (
                  {draft.reminderCount ?? 1}x)
                </span>
              )}
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                disabled={isLockedApproved}
                checked={draft.adminTeamCompletedAllThreeSets}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    adminTeamCompletedAllThreeSets: e.target.checked,
                  }))
                }
                className="rounded border-slate-300 text-[#00A3AD]"
              />
              <span
                className={
                  draft.adminTeamCompletedAllThreeSets
                    ? 'font-semibold text-[#53565A]'
                    : 'font-semibold text-[#CB333B]'
                }
              >
                Admin Team ({draft.adminTeamName}) has completed writing all 3 sets (need not be
                Set 3 presenter)
              </span>
            </label>
          </div>

          <div className="flex w-full sm:w-auto flex-wrap items-center gap-2 shrink-0">
            <input
              type="email"
              disabled={isLockedApproved}
              value={draft.adminTeamEmail ?? ''}
              onChange={(e) => setDraft({ ...draft, adminTeamEmail: e.target.value })}
              placeholder="Admin Team email address..."
              className="w-full sm:w-auto sm:min-w-[210px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleSendEmailPrompt}
              disabled={reminderSending || isLockedApproved}
              className="inline-flex w-full sm:w-auto justify-center cursor-pointer items-center gap-1.5 rounded-lg bg-[#00A3AD] hover:bg-[#00868f] disabled:opacity-50 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors"
            >
              <Mail className="h-3.5 w-3.5" />
              {reminderSending ? 'Sending...' : 'Email Admin Prompt'}
            </button>
          </div>
        </div>

        {reminderPreview && (
          <div className="mt-3 rounded-xl border border-[#00A3AD]/35 bg-[#00A3AD]/[0.06] p-3.5 text-xs space-y-1.5 print:hidden">
            <div className="flex items-center justify-between gap-2">
              <p className="font-bold text-[#007a82]">
                {reminderPreview.deliveryMode === 'resend'
                  ? `Email Prompt Sent to ${reminderPreview.sentTo}`
                  : `Email Prompt Prepared for ${reminderPreview.sentTo}`}
              </p>
              <button
                type="button"
                onClick={() => setReminderPreview(null)}
                className="text-[11px] font-semibold text-slate-500 hover:text-[#CB333B]"
              >
                Dismiss
              </button>
            </div>
            <p className="font-semibold text-slate-700">Subject: {reminderPreview.subject}</p>
            {reminderPreview.textBody && (
              <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-600 bg-white/90 rounded-lg border border-slate-200 p-2.5">
                {reminderPreview.textBody}
              </pre>
            )}
          </div>
        )}

        {savedNotice && (
          <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            {savedNotice}
          </div>
        )}
      </Card>

      {/* CONCURRENCE, REVISIONS & APPROVAL DESK */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 print:hidden">
        {/* Left: Concurrence of 2 Other Presenting Couples */}
        <Card className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
                <Users className="h-4 w-4 text-[#00A3AD]" />
                Presenting Couples Concurrence ({concurredCount}/2 Required)
              </h2>
              <p className="text-[11px] text-slate-500">
                Both presenting couples other than the Admin Team ({draft.adminTeamName}) must
                concur before {requiredApproverRole} can approve.
              </p>
            </div>
            {!isLockedApproved && isTeamRole && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#53565A] hover:bg-slate-50"
                >
                  <Save className="h-3.5 w-3.5 text-[#00A3AD]" />
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handleSubmitForConcurrence}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#CB333B] hover:bg-[#a82830] px-3 py-1.5 text-xs font-semibold text-white shadow-xs"
                >
                  <Send className="h-3.5 w-3.5 text-[#F0B323]" />
                  {draft.status === 'revisions_requested'
                    ? 'Resubmit for Concurrence'
                    : 'Submit for Concurrence'}
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {draft.concurrences.map((c) => {
              const concurred = c.status === 'concurred';
              const revReq = c.status === 'revision_requested';
              return (
                <div
                  key={c.slot}
                  className={`rounded-xl border p-3.5 space-y-2.5 ${
                    concurred
                      ? 'border-emerald-200 bg-emerald-50/50'
                      : revReq
                      ? 'border-red-200 bg-red-50/50'
                      : 'border-slate-200 bg-[#FAFAF8]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {c.roleLabel}
                      </p>
                      <p className="text-xs font-bold text-[#53565A]">{c.coupleName}</p>
                    </div>
                    <EntityTagButton
                      size="xs"
                      variant={concurred ? 'emerald' : revReq ? 'red' : 'amber'}
                      target={{
                        kind: 'info',
                        category: 'presenting concurrence',
                        title: `${c.coupleName} (${c.roleLabel})`,
                        subtitle: concurred ? 'Concurred' : revReq ? 'Revision Suggested' : 'Pending Concurrence',
                        summary: c.note || 'Both non-admin presenting couples must concur before final approval.',
                      }}
                    >
                      {concurred
                        ? 'Concurred ✓'
                        : revReq
                        ? 'Revision Suggested'
                        : 'Pending'}
                    </EntityTagButton>
                  </div>

                  {c.note && (
                    <p className="text-[11px] italic text-slate-600">&ldquo;{c.note}&rdquo;</p>
                  )}

                  {!isLockedApproved && !concurred && (
                    <div className="space-y-2 pt-1">
                      <input
                        type="text"
                        value={concurNoteBySlot[c.slot] ?? ''}
                        onChange={(e) =>
                          setConcurNoteBySlot((prev) => ({ ...prev, [c.slot]: e.target.value }))
                        }
                        placeholder="Optional concurrence note..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                      />
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConcur(c.slot)}
                          className="flex-1 inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Concur
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRevisionSlot(revisionSlot === c.slot ? null : c.slot)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#CB333B]/35 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#CB333B] hover:bg-red-50"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          Suggest Revision
                        </button>
                      </div>
                    </div>
                  )}

                  {revisionSlot === c.slot && (
                    <div className="rounded-lg border border-red-200 bg-white p-2.5 space-y-2 text-[11px]">
                      <select
                        value={revisionSection}
                        onChange={(e) => setRevisionSection(e.target.value)}
                        className="w-full rounded border border-slate-200 px-2 py-1 text-[11px]"
                      >
                        {REPORT_SECTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <textarea
                        rows={2}
                        value={revisionText}
                        onChange={(e) => setRevisionText(e.target.value)}
                        placeholder="Describe the revision for the Admin Team..."
                        className="w-full rounded border border-slate-200 p-2 text-[11px]"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setRevisionSlot(null)}
                          className="px-2 py-1 text-slate-500"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSuggestRevision(c.slot, c.coupleName)}
                          className="rounded bg-[#CB333B] px-2.5 py-1 font-semibold text-white"
                        >
                          Send Suggestion
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Revision Suggestions Thread */}
          {draft.revisions.length > 0 && (
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <p className="text-xs font-semibold text-[#53565A]">
                Suggested Revisions ({draft.revisions.filter((r) => !r.resolved).length} open)
              </p>
              {draft.revisions.map((rev) => (
                <div
                  key={rev.id}
                  className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                    rev.resolved
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-amber-200 bg-amber-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#53565A]">
                      {rev.authorName} • <span className="text-[#CB333B]">{rev.section}</span>
                    </span>
                    <EntityTagButton
                      size="xs"
                      variant={rev.resolved ? 'emerald' : 'amber'}
                      target={{
                        kind: 'info',
                        category: 'revision request',
                        title: rev.section,
                        subtitle: `Suggested by ${rev.authorName}`,
                        summary: rev.suggestion,
                      }}
                    >
                      {rev.resolved ? 'Addressed ✓' : 'Action Needed by Admin Team'}
                    </EntityTagButton>
                  </div>
                  <p className="text-slate-700">{rev.suggestion}</p>
                  {rev.resolved ? (
                    <p className="text-[11px] text-emerald-800 font-medium">
                      Admin Team Response: {rev.adminResponse}
                    </p>
                  ) : (
                    !isLockedApproved && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={adminReplyMap[rev.id] ?? ''}
                          onChange={(e) =>
                            setAdminReplyMap((prev) => ({ ...prev, [rev.id]: e.target.value }))
                          }
                          placeholder="Note how the Admin Team updated the report..."
                          className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (draft.id) {
                              resolveAdminReportRevision(
                                draft.id,
                                rev.id,
                                adminReplyMap[rev.id] || 'Updated in report.'
                              );
                            }
                          }}
                          className="rounded-lg bg-[#00A3AD] px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Mark Addressed
                        </button>
                      </div>
                    )
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Right: Final Approval Desk (ZET or Pillar 1 when Admin Team is ZET) */}
        <Card className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-sm font-semibold text-[#53565A] flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#CB333B]" />
                Final Approval Credentials
              </h2>
              <EntityTagButton
                size="xs"
                variant="yellow"
                target={{
                  kind: 'info',
                  category: 'final approver',
                  title: `Approver: ${requiredApproverRole}`,
                  subtitle: draft.adminTeamIsZet ? 'Independent Review Safeguard' : 'Standard ZET Approval',
                  summary: draft.adminTeamIsZet
                    ? 'When the Admin Team is the ZET, Pillar 1 (The Weekend) provides final approval.'
                    : 'After both other presenting couples concur, the ZET provides final approval.',
                }}
              >
                Approver: {requiredApproverRole}
              </EntityTagButton>
            </div>

            {isLockedApproved ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 space-y-1.5 text-xs">
                <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Formally Approved by {draft.approvedByRole}
                </p>
                <p className="text-emerald-800">
                  Signed by: <strong>{draft.approvedBy}</strong>
                </p>
                {draft.approvedAt && (
                  <p className="text-[11px] text-emerald-700">
                    Timestamp: {new Date(draft.approvedAt).toLocaleString('en-PH')}
                  </p>
                )}
                {draft.approvalRemarks && (
                  <p className="pt-1 italic text-emerald-900">
                    &ldquo;{draft.approvalRemarks}&rdquo;
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-1.5">
                  <p className="flex items-center gap-2">
                    {bothCouplesConcurred ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-amber-600 shrink-0" />
                    )}
                    <span>
                      <strong>Step 1:</strong> Concurrence of 2 other presenting couples (
                      {concurredCount}/2)
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    {currentUserCanApprove ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400 shrink-0" />
                    )}
                    <span>
                      <strong>Step 2:</strong> Final approval by{' '}
                      <strong>{requiredApproverRole}</strong>
                    </span>
                  </p>
                </div>

                {!bothCouplesConcurred && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    Approval is locked until both other presenting couples have recorded their
                    concurrence.
                  </p>
                )}

                {bothCouplesConcurred && !currentUserCanApprove && (
                  <p className="text-[11px] text-[#CB333B] bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {draft.adminTeamIsZet
                      ? 'Switch view to Pillar 1: The Weekend to approve this report (Admin Team is the ZET).'
                      : 'Switch view to ZET Couple or ZET Priest to exercise final ZET approval credentials.'}
                  </p>
                )}

                {currentUserCanApprove && (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={approvalRemarks}
                      onChange={(e) => setApprovalRemarks(e.target.value)}
                      placeholder="Optional approval remarks or pastoral commendation..."
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={handleApprove}
                      className="w-full inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#CB333B] hover:bg-[#a82830] px-4 py-2.5 text-xs font-bold text-white shadow-sm"
                    >
                      <ClipboardCheck className="h-4 w-4 text-[#F0B323]" />
                      Approve Weekend Admin Report ({requiredApproverRole})
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* MULTI-FORMAT LEGACY REPORT IMPORTER (Scans/Handwritten, Pictures, PDFs, Spreadsheets, Word Docs) */}
      <LegacyAdminReportImporter
        attachments={draft.legacyAttachments ?? []}
        disabled={isLockedApproved}
        uploadedBy={authEmail || draft.adminTeamName || 'Admin Team'}
        onAddAttachment={(att) =>
          setDraft((prev) => ({
            ...prev,
            legacyAttachments: [att, ...(prev.legacyAttachments ?? [])],
          }))
        }
        onRemoveAttachment={(id) =>
          setDraft((prev) => ({
            ...prev,
            legacyAttachments: (prev.legacyAttachments ?? []).filter((a) => a.id !== id),
          }))
        }
        onApplyExtractedFields={(patch) =>
          setDraft((prev) => ({
            ...prev,
            ...patch,
          }))
        }
      />

      {/* OFFICIAL REPORT FORM (5 SECTIONS MATCHING GOOGLE DOC TEMPLATE) */}
      <Card className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm space-y-6 text-xs">
        {/* SECTION 1: SCHEDULE, PRESENTING TEAMS & MODALITY */}
        <div className="space-y-3">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#CB333B] border-b border-slate-200 pb-1.5">
            1. Weekend Schedule, Presenting Teams &amp; Modality
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Weekend Schedule</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.weekendScheduleLabel}
                onChange={(e) => setDraft({ ...draft, weekendScheduleLabel: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hosting Unit</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.hostingUnit}
                onChange={(e) => setDraft({ ...draft, hostingUnit: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Admin Team (Report Submitter)
              </label>
              <select
                disabled={isLockedApproved}
                value={draft.adminTeamSlot}
                onChange={(e) =>
                  updateAdminTeamSlot(e.target.value as 'set_1' | 'set_2' | 'set_3')
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                <option value="set_3">3rd Setter ({draft.thirdSetterName})</option>
                <option value="set_2">2nd Setter ({draft.secondSetterName})</option>
                <option value="set_1">1st Setter ({draft.firstSetterName})</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Team Priest</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.teamPriestName}
                onChange={(e) => setDraft({ ...draft, teamPriestName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">3rd Setter</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.thirdSetterName}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    thirdSetterName: val,
                    adminTeamName: prev.adminTeamSlot === 'set_3' ? val : prev.adminTeamName,
                    concurrences: buildConcurrenceSlots(
                      prev.adminTeamSlot,
                      prev.firstSetterName,
                      prev.secondSetterName,
                      val,
                      prev.concurrences
                    ),
                  }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">2nd Setter</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.secondSetterName}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    secondSetterName: val,
                    adminTeamName: prev.adminTeamSlot === 'set_2' ? val : prev.adminTeamName,
                    concurrences: buildConcurrenceSlots(
                      prev.adminTeamSlot,
                      prev.firstSetterName,
                      val,
                      prev.thirdSetterName,
                      prev.concurrences
                    ),
                  }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">1st Setter</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.firstSetterName}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) => ({
                    ...prev,
                    firstSetterName: val,
                    adminTeamName: prev.adminTeamSlot === 'set_1' ? val : prev.adminTeamName,
                    concurrences: buildConcurrenceSlots(
                      prev.adminTeamSlot,
                      val,
                      prev.secondSetterName,
                      prev.thirdSetterName,
                      prev.concurrences
                    ),
                  }));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <div className="rounded-xl bg-[#FAFAF8] border border-slate-200 p-3.5 space-y-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 pb-2.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#53565A]">
                    Conducted Mode of the Weekend
                  </p>
                  <EntityTagButton
                    size="xs"
                    variant="slate"
                    icon={<Lock className="h-3 w-3" />}
                    target={
                      selectedWeekend
                        ? { kind: 'weekend', weekendId: selectedWeekend.id }
                        : {
                            kind: 'info',
                            category: 'scheduler lock',
                            title: 'Locked by Weekend Scheduler',
                            summary: 'Weekend modality and format are synchronized directly from the Weekend Scheduler.',
                          }
                    }
                  >
                    Locked by Weekend Scheduler
                  </EntityTagButton>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  {reportModeMeta.scheduleSummary} • {reportModeMeta.shortDescription}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <EntityTagButton
                  size="sm"
                  variant="gold"
                  icon={<Lock className="h-3 w-3 opacity-75" />}
                  target={
                    selectedWeekend
                      ? { kind: 'weekend', weekendId: selectedWeekend.id }
                      : {
                          kind: 'info',
                          category: 'weekend modality',
                          title: reportModeMeta.badgeLabel,
                          subtitle: reportModeMeta.scheduleSummary,
                          summary: reportModeMeta.shortDescription,
                        }
                  }
                >
                  {reportModeMeta.badgeLabel}
                </EntityTagButton>
                {isZet && (
                  <Link
                    href="/weekend-scheduler"
                    className="inline-flex items-center gap-1 rounded-lg border border-[#00A3AD]/40 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#007a82] hover:bg-[#00A3AD]/10 print:hidden"
                  >
                    Open Scheduler
                  </Link>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Delivery Modality <span className="text-slate-400 font-normal">(Locked)</span>
                </label>
                <div className="w-full rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1.5 text-slate-700 font-semibold flex items-center justify-between">
                  <span>{draft.deliveryMode}</span>
                  <Lock className="h-3 w-3 text-slate-400" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Weekend Format <span className="text-slate-400 font-normal">(Locked)</span>
                </label>
                <div className="w-full rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1.5 text-slate-700 font-semibold flex items-center justify-between">
                  <span>
                    {draft.weekendLength === '3RE Wknd'
                      ? '3RE Wknd (6 Sessions)'
                      : draft.weekendLength}
                  </span>
                  <Lock className="h-3 w-3 text-slate-400" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Accommodation <span className="text-slate-400 font-normal">(Locked)</span>
                </label>
                <div className="w-full rounded-lg border border-slate-200 bg-slate-100/80 px-2.5 py-1.5 text-slate-700 font-semibold flex items-center justify-between">
                  <span>{draft.stayMode}</span>
                  <Lock className="h-3 w-3 text-slate-400" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Talk Outlines
                </label>
                <select
                  disabled={isLockedApproved}
                  value={draft.talkOutlineVersion}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      talkOutlineVersion: e.target.value as WeekendAdminReport['talkOutlineVersion'],
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
                >
                  <option value="New AO Talks">New AO Talks</option>
                  <option value="Old AO Talks">Old AO Talks</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: PARTICIPANTS & WEEKEND DURATION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 fold-hinge-safe">
          <div className="space-y-2.5 min-w-0">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#CB333B] border-b border-slate-200 pb-1.5">
              2. No. of Participants
            </h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full overflow-hidden">
              <thead className="bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="py-2 px-3 text-left">Category</th>
                  <th className="py-2 px-3 text-center">At the Start</th>
                  <th className="py-2 px-3 text-center">Completed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 px-3 font-medium">Couples</td>
                  <td className="py-1.5 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedApproved}
                      value={draft.couplesStart}
                      onChange={(e) => setDraft({ ...draft, couplesStart: Number(e.target.value) })}
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-center"
                    />
                  </td>
                  <td className="py-1.5 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedApproved}
                      value={draft.couplesCompleted}
                      onChange={(e) =>
                        setDraft({ ...draft, couplesCompleted: Number(e.target.value) })
                      }
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-center"
                    />
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Priests</td>
                  <td className="py-1.5 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedApproved}
                      value={draft.priestsStart}
                      onChange={(e) => setDraft({ ...draft, priestsStart: Number(e.target.value) })}
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-center"
                    />
                  </td>
                  <td className="py-1.5 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedApproved}
                      value={draft.priestsCompleted}
                      onChange={(e) =>
                        setDraft({ ...draft, priestsCompleted: Number(e.target.value) })
                      }
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-center"
                    />
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Religious</td>
                  <td className="py-1.5 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedApproved}
                      value={draft.religiousStart}
                      onChange={(e) =>
                        setDraft({ ...draft, religiousStart: Number(e.target.value) })
                      }
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-center"
                    />
                  </td>
                  <td className="py-1.5 px-3 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={isLockedApproved}
                      value={draft.religiousCompleted}
                      onChange={(e) =>
                        setDraft({ ...draft, religiousCompleted: Number(e.target.value) })
                      }
                      className="w-16 rounded border border-slate-300 px-2 py-1 text-center"
                    />
                  </td>
                </tr>
                <tr className="bg-slate-50 font-bold">
                  <td className="py-2 px-3">Total Participants (Individuals)</td>
                  <td className="py-2 px-3 text-center">{totalStart}</td>
                  <td className="py-2 px-3 text-center text-[#007a82]">{totalCompleted}</td>
                </tr>
              </tbody>
            </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50/60 border border-amber-200 px-3 py-2">
              <span className="font-semibold text-amber-950">
                No. of Discerned Pre-Team Couple Candidates:
              </span>
              <input
                type="number"
                min={0}
                disabled={isLockedApproved}
                value={draft.discernedPreTeamCount}
                onChange={(e) =>
                  setDraft({ ...draft, discernedPreTeamCount: Number(e.target.value) })
                }
                className="w-16 rounded border border-amber-300 bg-white px-2 py-1 text-center font-bold"
              />
            </div>
          </div>

          <div className="space-y-2.5 min-w-0">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#CB333B] border-b border-slate-200 pb-1.5">
              {is3reReport
                ? '3RE Session Duration (Sessions 1–6 across 2 Weekends)'
                : activeReportMode === 'live_in_2day'
                  ? 'Weekend Duration (2-Day Compressed: Days 1–2)'
                  : 'Weekend Duration (Days 1–3)'}
            </h2>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full overflow-hidden">
              <thead className="bg-slate-50 text-[11px] text-slate-600">
                <tr>
                  <th className="py-2 px-3 text-left">{is3reReport ? 'Session' : 'Day'}</th>
                  <th className="py-2 px-3 text-center">Time Started</th>
                  <th className="py-2 px-3 text-center">Time Ended</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {draft.durations.slice(0, maxDurationSlots).map((d, idx) => {
                  const default3reLabels = [
                    'Session 1 (Wk 1 Fri)',
                    'Session 2 (Wk 1 Sat)',
                    'Session 3 (Wk 1 Sun)',
                    'Session 4 (Wk 2 Fri)',
                    'Session 5 (Wk 2 Sat)',
                    'Session 6 (Wk 2 Sun)',
                  ];
                  const rowLabel = is3reReport
                    ? selectedWeekend?.sessionDates?.[idx]?.label ||
                      default3reLabels[idx] ||
                      `Session ${d.day}`
                    : `Day ${d.day}`;
                  return (
                    <tr key={d.day}>
                      <td className="py-1.5 px-3 font-semibold">{rowLabel}</td>
                      <td className="py-1 px-3 text-center">
                        <input
                          type="time"
                          disabled={isLockedApproved}
                          value={d.timeStarted}
                          onChange={(e) => {
                            const next = draft.durations.slice(0, maxDurationSlots);
                            next[idx] = { ...next[idx], timeStarted: e.target.value };
                            setDraft({ ...draft, durations: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                        />
                      </td>
                      <td className="py-1 px-3 text-center">
                        <input
                          type="time"
                          disabled={isLockedApproved}
                          value={d.timeEnded}
                          onChange={(e) => {
                            const next = draft.durations.slice(0, maxDurationSlots);
                            next[idx] = { ...next[idx], timeEnded: e.target.value };
                            setDraft({ ...draft, durations: next });
                          }}
                          className="rounded border border-slate-200 px-2 py-1 text-[11px]"
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        </div>

        {/* SECTION 3: LIST OF PRE-TEAM CANDIDATES & ROOKIE REUNION */}
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
            <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#CB333B]">
              3. List of Pre-Team Candidates &amp; Rookie Reunion
            </h2>
            {!isLockedApproved && (
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    preTeamCandidates: [
                      ...prev.preTeamCandidates,
                      {
                        id: `pt-${Date.now()}`,
                        coupleNames: '',
                        residenceArea: '',
                        contactNo: '',
                        emailAddress: '',
                      },
                    ],
                  }))
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#00A3AD]/10 px-2.5 py-1 text-[11px] font-semibold text-[#007a82] hover:bg-[#00A3AD]/20 print:hidden"
              >
                <Plus className="h-3 w-3" />
                Add Candidate Row
              </button>
            )}
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-[11px] text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 w-8">#</th>
                  <th className="py-2 px-3">Couple Names</th>
                  <th className="py-2 px-3">Residence Area</th>
                  <th className="py-2 px-3">Contact No.</th>
                  <th className="py-2 px-3">Email Address</th>
                  {!isLockedApproved && <th className="py-2 px-2 w-8 print:hidden" />}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {draft.preTeamCandidates.map((row, idx) => (
                  <tr key={row.id}>
                    <td className="py-1.5 px-3 font-semibold text-slate-500">{idx + 1}</td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        disabled={isLockedApproved}
                        value={row.coupleNames}
                        onChange={(e) => {
                          const next = [...draft.preTeamCandidates];
                          next[idx] = { ...next[idx], coupleNames: e.target.value };
                          setDraft({ ...draft, preTeamCandidates: next });
                        }}
                        placeholder="Husband❤️Wife"
                        className="w-full rounded border border-slate-200 px-2 py-1"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        disabled={isLockedApproved}
                        value={row.residenceArea}
                        onChange={(e) => {
                          const next = [...draft.preTeamCandidates];
                          next[idx] = { ...next[idx], residenceArea: e.target.value };
                          setDraft({ ...draft, preTeamCandidates: next });
                        }}
                        placeholder="Parish / Area"
                        className="w-full rounded border border-slate-200 px-2 py-1"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="text"
                        disabled={isLockedApproved}
                        value={row.contactNo}
                        onChange={(e) => {
                          const next = [...draft.preTeamCandidates];
                          next[idx] = { ...next[idx], contactNo: e.target.value };
                          setDraft({ ...draft, preTeamCandidates: next });
                        }}
                        placeholder="+63 9XX ..."
                        className="w-full rounded border border-slate-200 px-2 py-1"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="email"
                        disabled={isLockedApproved}
                        value={row.emailAddress}
                        onChange={(e) => {
                          const next = [...draft.preTeamCandidates];
                          next[idx] = { ...next[idx], emailAddress: e.target.value };
                          setDraft({ ...draft, preTeamCandidates: next });
                        }}
                        placeholder="email@example.com"
                        className="w-full rounded border border-slate-200 px-2 py-1"
                      />
                    </td>
                    {!isLockedApproved && (
                      <td className="py-1.5 px-2 text-right print:hidden">
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              preTeamCandidates: prev.preTeamCandidates.filter(
                                (r) => r.id !== row.id
                              ),
                            }))
                          }
                          className="text-slate-400 hover:text-[#CB333B]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-xl bg-[#FAFAF8] border border-slate-200 p-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Rookie Reunion Schedule
              </label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.rookieReunionSchedule}
                onChange={(e) => setDraft({ ...draft, rookieReunionSchedule: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Venue</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.rookieReunionVenue}
                onChange={(e) => setDraft({ ...draft, rookieReunionVenue: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Host Couple</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.rookieReunionHostCouple}
                onChange={(e) => setDraft({ ...draft, rookieReunionHostCouple: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Admin Teams</label>
              <input
                type="text"
                disabled={isLockedApproved}
                value={draft.rookieReunionAdminTeams}
                onChange={(e) => setDraft({ ...draft, rookieReunionAdminTeams: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
              />
            </div>
          </div>
        </div>

        {/* SECTION 4: GENERAL OBSERVATIONS OF THE WEEKEND */}
        <div className="space-y-3">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#CB333B] border-b border-slate-200 pb-1.5">
            4. General Observations of the Weekend
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(
              [
                {
                  label: 'Was this Weekend faithfully guided by our WWME Weekend Guidelines?',
                  choiceKey: 'fullyCompliant',
                  noteKey: 'nonComplianceNotes',
                  notePlaceholder: 'If not YES, please share what differed and how we can strengthen future Weekends.',
                  type: 'tri',
                },
                {
                  label: 'Were all Written Talks on time and in accordance to the Outline?',
                  choiceKey: 'talksOnTimeAndOutline',
                  noteKey: 'talksNotes',
                  notePlaceholder: 'If not YES, what needs to be noted?',
                  type: 'tri',
                },
                {
                  label: 'Were the Presenting Teams also diligently taking the Weekend?',
                  choiceKey: 'teamsDiligentlyTakingWeekend',
                  noteKey: 'teamsTakingImprovement',
                  notePlaceholder: 'If not YES, what can be improved?',
                  type: 'tri',
                },
                {
                  label: 'Were all materials and venue arrangements adequately prepared by the Hosts?',
                  choiceKey: 'materialsPreparedByHosts',
                  noteKey: 'materialsImprovement',
                  notePlaceholder: 'What can be improved further?',
                  type: 'tri',
                },
                {
                  label: 'Are the materials updated and in accordance to approved Guidelines?',
                  choiceKey: 'materialsUpdatedGuidelines',
                  noteKey: 'materialsGuidelinesNotes',
                  notePlaceholder: 'If not YES, what should be noted?',
                  type: 'tri',
                },
                {
                  label: 'Was the PowerPoint material used during the Weekend effective?',
                  choiceKey: 'powerpointEffective',
                  noteKey: 'powerpointImprovement',
                  notePlaceholder: 'What can be improved further?',
                  type: 'yn',
                },
                {
                  label: 'Was the venue suitable for the whole Weekend program?',
                  choiceKey: 'venueSuitable',
                  noteKey: 'venueRecommendations',
                  notePlaceholder: 'Any recommendation(s)?',
                  type: 'yn',
                },
                {
                  label: 'Was there a Salubong ceremony after the Weekend?',
                  choiceKey: 'hadSalubong',
                  noteKey: 'salubongRecommendations',
                  notePlaceholder: 'Any recommendation(s) on how to improve the Salubong?',
                  type: 'yn',
                },
              ] as const
            ).map((item) => (
              <div
                key={item.choiceKey}
                className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-slate-700">{item.label}</span>
                  <select
                    disabled={isLockedApproved}
                    value={draft[item.choiceKey]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        [item.choiceKey]: e.target.value as ComplianceChoice & YesNoChoice,
                      })
                    }
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold text-xs shrink-0"
                  >
                    <option value="YES">YES</option>
                    {item.type === 'tri' && <option value="Somewhat">Somewhat</option>}
                    <option value="NO">NO</option>
                  </select>
                </div>
                <input
                  type="text"
                  disabled={isLockedApproved}
                  value={draft[item.noteKey]}
                  onChange={(e) => setDraft({ ...draft, [item.noteKey]: e.target.value })}
                  placeholder={item.notePlaceholder}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 space-y-1.5">
              <label className="block font-semibold text-slate-700">
                Team Building Meetings Conducted
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  disabled={isLockedApproved}
                  value={draft.teamBuildingMeeting1}
                  onChange={(e) => setDraft({ ...draft, teamBuildingMeeting1: e.target.value })}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                />
                <input
                  type="date"
                  disabled={isLockedApproved}
                  value={draft.teamBuildingMeeting2}
                  onChange={(e) => setDraft({ ...draft, teamBuildingMeeting2: e.target.value })}
                  className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-700">
                Did the Teams come prepared?
              </span>
              <select
                disabled={isLockedApproved}
                value={draft.teamsCamePrepared}
                onChange={(e) =>
                  setDraft({ ...draft, teamsCamePrepared: e.target.value as ComplianceChoice })
                }
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 font-semibold"
              >
                <option value="YES">YES</option>
                <option value="Somewhat">Somewhat</option>
                <option value="NO">NO</option>
              </select>
            </div>
            <div className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">Meals satisfactory?</span>
                <select
                  disabled={isLockedApproved}
                  value={draft.mealsSatisfactory}
                  onChange={(e) =>
                    setDraft({ ...draft, mealsSatisfactory: e.target.value as YesNoChoice })
                  }
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold"
                >
                  <option value="YES">YES</option>
                  <option value="NO">NO</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-700">
                  Extra snacks, meds &amp; toiletries adequate?
                </span>
                <select
                  disabled={isLockedApproved}
                  value={draft.extraSuppliesAdequate}
                  onChange={(e) =>
                    setDraft({ ...draft, extraSuppliesAdequate: e.target.value as YesNoChoice })
                  }
                  className="rounded border border-slate-300 bg-white px-2 py-0.5 font-semibold"
                >
                  <option value="YES">YES</option>
                  <option value="NO">NO</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Exceptions accommodated by Admin Teams (what &amp; why)
              </label>
              <textarea
                rows={2}
                disabled={isLockedApproved}
                value={draft.exceptionsAccommodated}
                onChange={(e) => setDraft({ ...draft, exceptionsAccommodated: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Other distractions noted during the Weekend
              </label>
              <textarea
                rows={2}
                disabled={isLockedApproved}
                value={draft.otherDistractions}
                onChange={(e) => setDraft({ ...draft, otherDistractions: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Suggestions on how the concluding Eucharist can be improved
              </label>
              <textarea
                rows={2}
                disabled={isLockedApproved}
                value={draft.eucharistSuggestions}
                onChange={(e) => setDraft({ ...draft, eucharistSuggestions: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>
        </div>

        {/* SECTION 5: GROUP EVALUATIONS OF TEAMS */}
        <div className="space-y-3">
          <h2 className="font-heading text-sm font-bold uppercase tracking-wider text-[#CB333B] border-b border-slate-200 pb-1.5">
            5. Group Evaluations of Teams
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {(
              [
                {
                  title: `Team Priest (${draft.teamPriestName})`,
                  reviewKey: 'priestTalksReview',
                  workshopperKey: 'priestWorkshopper',
                  commentKey: 'overallCommentsPriest',
                  freqKey: null,
                },
                {
                  title: `3rd Setter (${draft.thirdSetterName})`,
                  reviewKey: 'thirdSetterTalksReview',
                  workshopperKey: 'thirdSetterWorkshopper',
                  commentKey: 'overallCommentsThirdSetter',
                  freqKey: 'thirdSetterFrequency',
                },
                {
                  title: `2nd Setter (${draft.secondSetterName})`,
                  reviewKey: 'secondSetterTalksReview',
                  workshopperKey: 'secondSetterWorkshopper',
                  commentKey: 'overallCommentsSecondSetter',
                  freqKey: 'secondSetterFrequency',
                },
                {
                  title: `1st Setter (${draft.firstSetterName})`,
                  reviewKey: 'firstSetterTalksReview',
                  workshopperKey: 'firstSetterWorkshopper',
                  commentKey: 'overallCommentsFirstSetter',
                  freqKey: 'firstSetterFrequency',
                },
              ] as const
            ).map((member) => (
              <div
                key={member.title}
                className="rounded-xl border border-slate-200 bg-[#FAFAF8] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-heading text-xs font-bold text-[#53565A]">{member.title}</h3>
                  {member.freqKey && (
                    <select
                      disabled={isLockedApproved}
                      value={draft[member.freqKey]}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          [member.freqKey]: e.target.value as SetFrequencyChoice,
                        })
                      }
                      className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold"
                    >
                      <option value="Once">Given Set: Once</option>
                      <option value="Twice">Given Set: Twice</option>
                      <option value="3 or More">Given Set: 3 or More</option>
                    </select>
                  )}
                </div>
                <input
                  type="text"
                  disabled={isLockedApproved}
                  value={draft[member.workshopperKey]}
                  onChange={(e) => setDraft({ ...draft, [member.workshopperKey]: e.target.value })}
                  placeholder="Workshopper Name"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                />
                <textarea
                  rows={2}
                  disabled={isLockedApproved}
                  value={draft[member.reviewKey]}
                  onChange={(e) => setDraft({ ...draft, [member.reviewKey]: e.target.value })}
                  placeholder="What part of talks need further review?"
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                />
                <textarea
                  rows={2}
                  disabled={isLockedApproved}
                  value={draft[member.commentKey]}
                  onChange={(e) => setDraft({ ...draft, [member.commentKey]: e.target.value })}
                  placeholder="Overall comments about their Weekend..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px]"
                />
              </div>
            ))}
          </div>
        </div>

        {/* OFFICIAL SIGNATURE BLOCK */}
        <div className="border-t-2 border-slate-200 pt-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            {[
              { role: 'TEAM PRIEST', name: draft.teamPriestName, signed: true },
              {
                role: '3RD SETTER',
                name: draft.thirdSetterName,
                signed:
                  draft.adminTeamSlot === 'set_3' ||
                  draft.concurrences.some((c) => c.slot === 'set_3' && c.status === 'concurred'),
              },
              {
                role: '2ND SETTER',
                name: draft.secondSetterName,
                signed:
                  draft.adminTeamSlot === 'set_2' ||
                  draft.concurrences.some((c) => c.slot === 'set_2' && c.status === 'concurred'),
              },
              {
                role: '1ST SETTER',
                name: draft.firstSetterName,
                signed:
                  draft.adminTeamSlot === 'set_1' ||
                  draft.concurrences.some((c) => c.slot === 'set_1' && c.status === 'concurred'),
              },
            ].map((sig) => (
              <div key={sig.role} className="space-y-1">
                <p className="font-semibold text-[#53565A]">{sig.name}</p>
                <div className="border-t border-slate-400 pt-1 text-[10px] font-bold text-slate-500">
                  {sig.role} {sig.signed ? '✓' : '(Pending)'}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-center">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
              Acknowledged &amp; Approved By ({requiredApproverRole})
            </p>
            <p className="mt-1 font-heading text-sm font-bold text-[#53565A]">
              {draft.approvedBy
                ? `${draft.approvedBy} (${draft.approvedByRole}) — Approved ${new Date(
                    draft.approvedAt || ''
                  ).toLocaleDateString('en-PH')}`
                : `Pending ${requiredApproverRole} Approval`}
            </p>
          </div>
        </div>
      </Card>

      <WeekendFinancialReportModal
        open={financialModalOpen}
        onClose={() => setFinancialModalOpen(false)}
        weekend={selectedWeekend ?? null}
        initialMode={financialPerms.canAuditFinance ? 'audit' : 'admin'}
      />
      <WeekendAdminReportBuilderModal
        open={builderModalOpen}
        onClose={() => setBuilderModalOpen(false)}
        weekendId={selectedWeekend?.id ?? null}
      />
    </div>
  );
}

export default function WeekendAdminReportPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
          <FileText className="h-4 w-4 text-[#CB333B]" />
          Loading Weekend Admin Report Maker...
        </div>
      }
    >
      <WeekendAdminReportContent />
    </Suspense>
  );
}
