'use client';

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Edit3,
  FileSpreadsheet,
  FileText,
  Lock,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { useCommunioStore } from '@/store/useCommunioStore';
import { useFirebaseAuth } from '@/components/providers/FirebaseProvider';
import { formatCoupleName } from '@/lib/formatters';
import { formatWeekendName } from '@/lib/utils';
import {
  resolveActiveViewportState,
  VIEWPORT_MODE_EVENT,
} from '@/components/providers/ScreenAdaptationProvider';
import {
  buildPrefilledOfficialAdminReport,
  computeParticipantTotal,
  computePostWeekendLockState,
  countDiscernedPreTeamCandidates,
  createEmptyPreTeamRows,
  formatModalitySummary,
  type ComplianceTriState,
  type OfficialWeekendAdminReport,
  type SetterExperienceLevel,
  type YesNoState,
} from '@/lib/weekend-admin-report-schema';
import {
  logAdminReportAuditEvent,
  readLocalAdminReportDraft,
  saveWeekendAdminReportBuilder,
  subscribeWeekendAdminReportBuilder,
  type AdminReportBuilderDraft,
} from '@/lib/weekend-admin-report-firestore';
import type { WeekendBatch } from '@/types/communio';

type ReportScreenMode = 'phone' | 'tablet-portrait' | 'tablet-landscape' | 'desktop';
type PhoneTab = 'info' | 'teams' | 'preteam' | 'notes';
type AccordionSection = 'observations' | 'rookie' | 'evaluations';

function subscribeViewportMode(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(VIEWPORT_MODE_EVENT, callback);
  window.addEventListener('resize', callback, { passive: true });
  return () => {
    window.removeEventListener(VIEWPORT_MODE_EVENT, callback);
    window.removeEventListener('resize', callback);
  };
}

function getViewportScreenModeSnapshot(): ReportScreenMode {
  if (typeof window === 'undefined') return 'desktop';
  const state = resolveActiveViewportState();
  if (state.resolved === 'phone') return 'phone';
  if (state.resolved === 'tablet') {
    return state.orientation === 'portrait' ? 'tablet-portrait' : 'tablet-landscape';
  }
  return 'desktop';
}

function getServerScreenModeSnapshot(): ReportScreenMode {
  return 'desktop';
}

export interface WeekendAdminReportBuilderModalProps {
  open: boolean;
  onClose: () => void;
  weekendId: string | null;
}

export function WeekendAdminReportBuilderModal({
  open,
  onClose,
  weekendId,
}: WeekendAdminReportBuilderModalProps) {
  const weekends = useCommunioStore((s) => s.weekends);
  const selectedWeekend = useMemo<WeekendBatch | null>(() => {
    if (weekendId) {
      const exact = weekends.find((w) => w.id === weekendId);
      if (exact) return exact;
    }
    return weekends[0] ?? null;
  }, [weekends, weekendId]);

  if (!open || !selectedWeekend) return null;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[60] bg-slate-900/55 backdrop-blur-xs" />
        <Dialog.Content
          aria-describedby="weekend-admin-report-builder-desc"
          data-universal-modal="true"
          className="fixed left-1/2 top-1/2 z-[61] -translate-x-1/2 -translate-y-1/2 flex w-[calc(100vw-1rem)] max-w-6xl max-h-[92svh] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl focus:outline-none"
        >
          <WeekendAdminReportBuilderInner
            key={selectedWeekend.id}
            weekend={selectedWeekend}
            onClose={onClose}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TriStateRadio({
  value,
  onChange,
  disabled,
  includeSomewhat = true,
}: {
  value: ComplianceTriState | YesNoState;
  onChange: (val: ComplianceTriState) => void;
  disabled: boolean;
  includeSomewhat?: boolean;
}) {
  const options: Array<{ key: ComplianceTriState; label: string }> = includeSomewhat
    ? [
        { key: 'yes', label: 'YES' },
        { key: 'somewhat', label: 'Somewhat' },
        { key: 'no', label: 'NO' },
      ]
    : [
        { key: 'yes', label: 'YES' },
        { key: 'no', label: 'NO' },
      ];

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {options.map((opt) => {
        const active = value === opt.key;
        return (
          <button
            key={opt.key}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.key)}
            className={`min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
              active
                ? opt.key === 'yes'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : opt.key === 'somewhat'
                    ? 'border-[#F0B323] bg-[#F0B323] text-[#1A1C1E]'
                    : 'border-[#CB333B] bg-[#CB333B] text-white'
                : 'border-gray-200 bg-white text-[#53565A] hover:bg-gray-50'
            } disabled:cursor-not-allowed disabled:opacity-55`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

function WeekendAdminReportBuilderInner({
  weekend,
  onClose,
}: {
  weekend: WeekendBatch;
  onClose: () => void;
}) {
  const screenMode = useSyncExternalStore(
    subscribeViewportMode,
    getViewportScreenModeSnapshot,
    getServerScreenModeSnapshot
  );

  const { firebaseUser, portalUser, googleAccessToken } = useFirebaseAuth();
  const activeRole = useCommunioStore((s) => s.activeRole);
  const authEmail = useCommunioStore((s) => s.authEmail);
  const weekendTeams = useCommunioStore((s) => s.weekendTeams);
  const candidates = useCommunioStore((s) => s.candidates);
  const auditLogs = useCommunioStore((s) => s.auditLogs);

  const effectiveRole = portalUser?.role || activeRole;
  const isZet =
    effectiveRole === 'zet_couple' ||
    effectiveRole === 'zet_priest' ||
    activeRole === 'zet_couple' ||
    activeRole === 'zet_priest';
  const canEditPresentingTeams =
    isZet || effectiveRole === 'pillar_weekend' || activeRole === 'pillar_weekend';
  const actorLabel = authEmail || firebaseUser?.email || effectiveRole;

  const liveWeekendCouples = useMemo(
    () =>
      candidates.filter(
        (c) =>
          c.weekendId === weekend.id &&
          c.pipelineStage !== 'cancelled' &&
          c.applicantType !== 'priest' &&
          c.applicantType !== 'religious'
      ),
    [candidates, weekend.id]
  );

  const initialReport = useMemo<OfficialWeekendAdminReport>(() => {
    const prefilled = buildPrefilledOfficialAdminReport({
      weekend,
      weekendTeams,
      liveCandidates: candidates,
      actorLabel,
    });
    const local = readLocalAdminReportDraft(weekend.id);
    if (local?.officialReport && local.officialReport.weekendId === weekend.id) {
      return {
        ...prefilled,
        ...local.officialReport,
        participants: {
          start: prefilled.participants.start,
          completed: local.officialReport.participants?.completed ?? prefilled.participants.completed,
        },
        preTeamCandidates:
          local.officialReport.preTeamCandidates?.length === 7
            ? local.officialReport.preTeamCandidates
            : createEmptyPreTeamRows(7),
      };
    }
    return prefilled;
  }, [weekend, weekendTeams, candidates, actorLabel]);

  const [report, setReport] = useState<OfficialWeekendAdminReport>(initialReport);
  const [editingTeams, setEditingTeams] = useState(false);
  const [phoneTab, setPhoneTab] = useState<PhoneTab>('info');
  const [openAccordion, setOpenAccordion] = useState<AccordionSection>('observations');
  const [showZetOverrideBox, setShowZetOverrideBox] = useState(false);
  const [zetOverrideReasonInput, setZetOverrideReasonInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncingSheet, setSyncingSheet] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [sheetSyncError, setSheetSyncError] = useState<string | null>(null);
  const [showPrintSheet, setShowPrintSheet] = useState(false);

  // Subscribe to real-time Firestore draft updates for this Weekend
  useEffect(() => {
    const unsub = subscribeWeekendAdminReportBuilder(weekend.id, (remoteDraft) => {
      if (remoteDraft.officialReport && remoteDraft.officialReport.weekendId === weekend.id) {
        setReport((prev) => ({
          ...prev,
          ...remoteDraft.officialReport,
          participants: {
            start: prev.participants.start,
            completed:
              remoteDraft.officialReport?.participants?.completed ?? prev.participants.completed,
          },
        }));
      }
    });
    return () => unsub();
  }, [weekend.id]);

  // Time-based Post-Weekend Lock evaluated in Asia/Manila (UTC+8)
  const lockState = useMemo(
    () => computePostWeekendLockState(report.endDate, report.endTime),
    [report.endDate, report.endTime]
  );
  const postWeekendLocked = lockState.isLocked && !report.zetOverrideUnlock;

  const startTotal = useMemo(
    () => computeParticipantTotal(report.participants.start),
    [report.participants.start]
  );
  const completedTotal = useMemo(
    () => computeParticipantTotal(report.participants.completed),
    [report.participants.completed]
  );
  const discernedPreTeamCount = useMemo(
    () => countDiscernedPreTeamCandidates(report.preTeamCandidates),
    [report.preTeamCandidates]
  );

  const buildFirestoreDraftEnvelope = useCallback(
    (nextReport: OfficialWeekendAdminReport): AdminReportBuilderDraft => {
      const existingLocal = readLocalAdminReportDraft(weekend.id);
      const nowIso = new Date().toISOString();
      return {
        weekendId: weekend.id,
        status:
          nextReport.status === 'submitted'
            ? 'submitted_by_admin_couple'
            : nextReport.status === 'archived'
              ? 'archived'
              : 'draft',
        adminCoupleId: existingLocal?.adminCoupleId || '',
        adminCoupleName: nextReport.presentingTeams.setter1 || 'Admin Presenting Couple',
        couple2Name: nextReport.presentingTeams.setter2 || '',
        couple3Name: nextReport.presentingTeams.setter3 || '',
        presentingPriestName: nextReport.presentingTeams.teamPriest || '',
        pillar1LeadName: existingLocal?.pillar1LeadName || 'Pillar 1 · The Encounter',
        attendanceOverrideEnabled: false,
        postWeekendRosterNote: existingLocal?.postWeekendRosterNote || '',
        ao2019TalkDeliveryStatus:
          nextReport.modality.talksVersion === 'new_ao_talks' ? 'full_ao2019' : 'legacy_hybrid',
        venueFoodLogistics: nextReport.observations.venueSuitableNotes || '',
        talksPastoralHighlights: nextReport.observations.writtenTalksOnTimeNotes || '',
        priestPastoralLiturgicalNotes: nextReport.overallComments.teamPriest || '',
        recommendationsForNextWeekend: nextReport.observations.concludingEucharistSuggestion || '',
        teamInputs: existingLocal?.teamInputs || [],
        oversightNotes: existingLocal?.oversightNotes || '',
        signedOffTeamNames: [
          nextReport.signOff.preparedBy.teamPriest,
          nextReport.signOff.preparedBy.setter3,
          nextReport.signOff.preparedBy.setter2,
          nextReport.signOff.preparedBy.setter1,
        ].filter(Boolean),
        submittedAt: nextReport.submittedAt,
        submittedBy: nextReport.submittedBy,
        updatedAt: nowIso,
        updatedBy: actorLabel,
        officialReport: nextReport,
      };
    },
    [weekend.id, actorLabel]
  );

  const syncReportToGoogleSheets = useCallback(
    async (targetReport: OfficialWeekendAdminReport, action: 'draft' | 'submit') => {
      setSyncingSheet(true);
      setSheetSyncError(null);
      try {
        const idToken = firebaseUser ? await firebaseUser.getIdToken().catch(() => null) : null;
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (idToken) headers['x-firebase-id-token'] = idToken;
        if (googleAccessToken) headers['x-google-access-token'] = googleAccessToken;

        const res = await fetch('/api/sheets/weekend-admin-report', {
          method: 'POST',
          headers,
          body: JSON.stringify({ action, report: targetReport }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: string;
          reason?: string;
          syncedPreTeamRows?: number;
        };

        if (!res.ok || !data.ok) {
          const errMsg =
            data.error || `Google Sheets sync failed (${data.reason || res.status}).`;
          setSheetSyncError(errMsg);
          setReport((prev) => ({
            ...prev,
            sheetSyncStatus: 'failed',
            sheetSyncError: errMsg,
          }));
          return { ok: false, error: errMsg };
        }

        const syncedAt = new Date().toISOString();
        setReport((prev) => ({
          ...prev,
          sheetSyncStatus: 'synced',
          sheetSyncAt: syncedAt,
          sheetSyncError: undefined,
        }));
        return { ok: true, syncedPreTeamRows: data.syncedPreTeamRows ?? 0 };
      } catch {
        const errMsg = 'Network error syncing to Google Sheets. Use Retry Sheet Sync.';
        setSheetSyncError(errMsg);
        setReport((prev) => ({
          ...prev,
          sheetSyncStatus: 'failed',
          sheetSyncError: errMsg,
        }));
        return { ok: false, error: errMsg };
      } finally {
        setSyncingSheet(false);
      }
    },
    [firebaseUser, googleAccessToken]
  );

  const handleSaveOrSubmit = async (action: 'draft' | 'submit') => {
    if (action === 'submit' && postWeekendLocked) {
      setStatusMessage(
        `Submission is locked until ${lockState.formattedUnlockLabel}.`
      );
      return;
    }
    setSaving(true);
    setStatusMessage(null);
    const nowIso = new Date().toISOString();
    const nextReport: OfficialWeekendAdminReport = {
      ...report,
      status: action === 'submit' ? 'submitted' : 'draft',
      submittedAt: action === 'submit' ? nowIso : report.submittedAt,
      submittedBy: action === 'submit' ? actorLabel : report.submittedBy,
      updatedAt: nowIso,
      updatedBy: actorLabel,
    };

    setReport(nextReport);
    const envelope = buildFirestoreDraftEnvelope(nextReport);
    const fsResult = await saveWeekendAdminReportBuilder(envelope);

    if (action === 'submit') {
      const prevLog = auditLogs.length > 0 ? auditLogs[auditLogs.length - 1] : null;
      await logAdminReportAuditEvent({
        weekendId: weekend.id,
        eventType: 'report_submitted',
        actorLabel,
        actorRole: effectiveRole,
        reason: nextReport.zetOverrideUnlock
          ? `Submitted with ZET override: ${nextReport.zetOverrideReason || 'authorized'}`
          : 'Standard post-Weekend submission',
        prevAuditLog: prevLog,
      });
    }

    const sheetResult = await syncReportToGoogleSheets(nextReport, action);
    setSaving(false);

    if (sheetResult.ok) {
      setStatusMessage(
        action === 'submit'
          ? `Report submitted to Firestore${fsResult.persistedToFirestore ? '' : ' (local cache)'} and synced to Google Sheets.`
          : `Draft saved${fsResult.persistedToFirestore ? ' to Cloud Firestore' : ' locally'} and synced to Google Sheets.`
      );
    } else {
      setStatusMessage(
        action === 'submit'
          ? 'Report saved to Firestore, but Google Sheets sync failed — click Retry Sheet Sync.'
          : 'Draft saved locally/Firestore, but Google Sheets sync failed — click Retry Sheet Sync.'
      );
    }
  };

  const handleConfirmZetOverride = async () => {
    const cleanReason = zetOverrideReasonInput.trim();
    if (!isZet || !cleanReason) return;
    const nowIso = new Date().toISOString();
    const prevLog = auditLogs.length > 0 ? auditLogs[auditLogs.length - 1] : null;
    await logAdminReportAuditEvent({
      weekendId: weekend.id,
      eventType: 'zet_override_unlock',
      actorLabel,
      actorRole: effectiveRole,
      reason: cleanReason,
      prevAuditLog: prevLog,
    });

    const unlocked: OfficialWeekendAdminReport = {
      ...report,
      zetOverrideUnlock: true,
      zetOverrideReason: cleanReason,
      zetOverrideBy: actorLabel,
      zetOverrideAt: nowIso,
      updatedAt: nowIso,
      updatedBy: actorLabel,
    };
    setReport(unlocked);
    setShowZetOverrideBox(false);
    setZetOverrideReasonInput('');
    await saveWeekendAdminReportBuilder(buildFirestoreDraftEnvelope(unlocked));
    setStatusMessage('ZET override unlock recorded in /auditLogs. Post-Weekend fields unlocked.');
  };

  const updateObservation = <K extends keyof OfficialWeekendAdminReport['observations']>(
    key: K,
    val: OfficialWeekendAdminReport['observations'][K]
  ) => {
    setReport((prev) => ({
      ...prev,
      observations: { ...prev.observations, [key]: val },
    }));
  };

  const updatePreTeamRow = (
    idx: number,
    patch: Partial<OfficialWeekendAdminReport['preTeamCandidates'][number]>
  ) => {
    setReport((prev) => {
      const next = [...prev.preTeamCandidates];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, preTeamCandidates: next };
    });
  };

  const handlePrint = () => {
    setShowPrintSheet(true);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  // =========================================================================
  // REUSABLE SECTION RENDERERS (shared across Desktop, Tablet & Phone layouts)
  // =========================================================================

  const renderIdentityAndTeamsSection = () => (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#CB333B]">
            Section 1 · Identity, Modality &amp; Presenting Teams
          </p>
          <h3 className="font-heading text-sm font-semibold text-[#1A1C1E]">
            {formatWeekendName(weekend.startDate)} Weekend — {report.hostingUnit}
          </h3>
        </div>
        {canEditPresentingTeams && (
          <button
            type="button"
            onClick={() => setEditingTeams((v) => !v)}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-gray-200 bg-[#FAF9F6] px-2.5 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] cursor-pointer"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editingTeams ? 'Lock Team Names' : 'Edit Substitutes'}
          </button>
        )}
      </div>

      {/* Schedule & Hosting Unit */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">Weekend Schedule</label>
          <input
            type="text"
            value={report.weekendSchedule}
            onChange={(e) => setReport((p) => ({ ...p, weekendSchedule: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-3 text-xs text-[#1A1C1E]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">Hosting Unit</label>
          <input
            type="text"
            value={report.hostingUnit}
            onChange={(e) => setReport((p) => ({ ...p, hostingUnit: e.target.value }))}
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-3 text-xs text-[#1A1C1E]"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">
            Closing Time (Asia/Manila)
          </label>
          <input
            type="time"
            value={report.endTime}
            onChange={(e) => setReport((p) => ({ ...p, endTime: e.target.value || '17:00' }))}
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-[#FAF9F6] px-3 text-xs text-[#1A1C1E]"
          />
        </div>
      </div>

      {/* Pre-filled Presenting Teams */}
      <div className="rounded-xl border border-[#F0B323]/45 bg-[#FFFDF4] p-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#8C6400]">
            Presenting Teams (Pre-Filled from Weekend Roster)
          </p>
          {!editingTeams && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#53565A]">
              <Lock className="h-3 w-3" /> Read-only
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(
            [
              { key: 'teamPriest', label: 'Team Priest' },
              { key: 'setter3', label: '3rd Setter' },
              { key: 'setter2', label: '2nd Setter' },
              { key: 'setter1', label: '1st Setter' },
            ] as const
          ).map((slot) => (
            <div key={slot.key}>
              <label className="block text-[10px] font-semibold uppercase tracking-wide text-[#53565A]">
                {slot.label}
              </label>
              <input
                type="text"
                readOnly={!editingTeams}
                value={report.presentingTeams[slot.key]}
                onChange={(e) =>
                  setReport((p) => ({
                    ...p,
                    presentingTeams: { ...p.presentingTeams, [slot.key]: e.target.value },
                    signOff: {
                      ...p.signOff,
                      preparedBy: { ...p.signOff.preparedBy, [slot.key]: e.target.value },
                    },
                  }))
                }
                placeholder="TBA"
                className={`mt-1 min-h-[38px] w-full rounded-lg border px-2.5 text-xs font-medium text-[#1A1C1E] ${
                  editingTeams
                    ? 'border-[#00A3AD] bg-white'
                    : 'border-gray-200/80 bg-white/80 text-[#1A1C1E]'
                }`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Weekend Modality Checkboxes */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs">
        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 space-y-1">
          <p className="text-[10px] font-bold uppercase text-[#53565A]">Delivery</p>
          {(
            [
              ['in_person', 'In-Person'],
              ['online', 'Online'],
              ['hybrid', 'Hybrid'],
            ] as const
          ).map(([val, label]) => (
            <label key={val} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="modality-delivery"
                checked={report.modality.delivery === val}
                onChange={() =>
                  setReport((p) => ({ ...p, modality: { ...p.modality, delivery: val } }))
                }
                className="accent-[#00A3AD]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 space-y-1">
          <p className="text-[10px] font-bold uppercase text-[#53565A]">Format</p>
          {(
            [
              ['3d_wknd', '3D-Wknd'],
              ['2d_wknd', '2D-Wknd'],
              ['3re_wknd', '3RE Wknd'],
            ] as const
          ).map(([val, label]) => (
            <label key={val} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="modality-format"
                checked={report.modality.durationFormat === val}
                onChange={() =>
                  setReport((p) => ({ ...p, modality: { ...p.modality, durationFormat: val } }))
                }
                className="accent-[#00A3AD]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 space-y-1">
          <p className="text-[10px] font-bold uppercase text-[#53565A]">Lodging</p>
          {(
            [
              ['stay_in', 'Stay-in'],
              ['live_out', 'Live-out'],
            ] as const
          ).map(([val, label]) => (
            <label key={val} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="modality-lodging"
                checked={report.modality.lodging === val}
                onChange={() =>
                  setReport((p) => ({ ...p, modality: { ...p.modality, lodging: val } }))
                }
                className="accent-[#00A3AD]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-2.5 space-y-1">
          <p className="text-[10px] font-bold uppercase text-[#53565A]">Outlines</p>
          {(
            [
              ['new_ao_talks', 'New AO Talks'],
              ['old_ao_talks', 'Old AO Talks'],
            ] as const
          ).map(([val, label]) => (
            <label key={val} className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="modality-talks"
                checked={report.modality.talksVersion === val}
                onChange={() =>
                  setReport((p) => ({ ...p, modality: { ...p.modality, talksVersion: val } }))
                }
                className="accent-[#00A3AD]"
              />
              <span>{label}</span>
            </label>
          ))}
        </div>
      </div>
    </section>
  );

  const renderParticipantsAndDurationSection = () => (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 space-y-3.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#007a82]">
        Section 2 · Participants Count &amp; Weekend Duration
      </p>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Participants Table */}
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] text-[10px] uppercase text-[#53565A]">
              <tr>
                <th className="px-3 py-2 font-bold">Category</th>
                <th className="px-3 py-2 font-bold text-center">At the Start</th>
                <th className="px-3 py-2 font-bold text-center">
                  <span className="inline-flex items-center gap-1">
                    Completed {postWeekendLocked && <Lock className="h-3 w-3 text-amber-600" />}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {(
                [
                  { key: 'couples', label: 'Couples' },
                  { key: 'priests', label: 'Priests' },
                  { key: 'religious', label: 'Religious' },
                ] as const
              ).map((row) => (
                <tr key={row.key}>
                  <td className="px-3 py-2 font-medium text-[#1A1C1E]">{row.label}</td>
                  <td className="px-3 py-1.5 text-center">
                    <input
                      type="number"
                      min={0}
                      value={report.participants.start[row.key]}
                      onChange={(e) =>
                        setReport((p) => ({
                          ...p,
                          participants: {
                            ...p.participants,
                            start: {
                              ...p.participants.start,
                              [row.key]: Math.max(0, Number(e.target.value) || 0),
                            },
                          },
                        }))
                      }
                      className="h-9 w-16 rounded-lg border border-gray-200 bg-[#FAF9F6] text-center text-xs font-semibold tabular-nums"
                    />
                  </td>
                  <td className="px-3 py-1.5 text-center">
                    <input
                      type="number"
                      min={0}
                      disabled={postWeekendLocked}
                      value={report.participants.completed[row.key]}
                      onChange={(e) =>
                        setReport((p) => ({
                          ...p,
                          participants: {
                            ...p.participants,
                            completed: {
                              ...p.participants.completed,
                              [row.key]: Math.max(0, Number(e.target.value) || 0),
                            },
                          },
                        }))
                      }
                      className="h-9 w-16 rounded-lg border border-gray-200 bg-white text-center text-xs font-semibold tabular-nums disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </td>
                </tr>
              ))}
              <tr className="bg-[#F2FBFB] font-semibold text-[#1A1C1E]">
                <td className="px-3 py-2">Total Participants (Individuals)</td>
                <td className="px-3 py-2 text-center tabular-nums">{startTotal}</td>
                <td className="px-3 py-2 text-center tabular-nums">{completedTotal}</td>
              </tr>
            </tbody>
          </table>
          <div className="border-t border-gray-100 bg-[#FFFDF4] px-3 py-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-[#8C6400]">
              No. of Discerned Pre-Team Couple Candidates
            </span>
            <span className="rounded-full bg-[#F0B323]/25 px-2.5 py-0.5 font-bold text-[#1A1C1E] tabular-nums">
              {discernedPreTeamCount}
            </span>
          </div>
        </div>

        {/* Weekend Duration Schedule (Day 1 - Day 6) */}
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF9F6] text-[10px] uppercase text-[#53565A]">
              <tr>
                <th className="px-3 py-2 font-bold">Weekend Duration</th>
                <th className="px-3 py-2 font-bold">Time Started</th>
                <th className="px-3 py-2 font-bold">
                  <span className="inline-flex items-center gap-1">
                    Time Ended {postWeekendLocked && <Lock className="h-3 w-3 text-amber-600" />}
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {report.durationDays.map((day, idx) => (
                <tr key={day.dayNumber}>
                  <td className="px-3 py-1.5 font-semibold text-[#1A1C1E] whitespace-nowrap">
                    {day.dayLabel}
                  </td>
                  <td className="px-2 py-1">
                    <input
                      type="text"
                      placeholder="e.g., 6:30 PM"
                      value={day.timeStarted}
                      onChange={(e) =>
                        setReport((p) => {
                          const next = [...p.durationDays];
                          next[idx] = { ...next[idx], timeStarted: e.target.value };
                          return { ...p, durationDays: next };
                        })
                      }
                      className="h-8 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs"
                    />
                  </td>
                  <td className="px-2 py-1">
                    <input
                      type="text"
                      disabled={postWeekendLocked}
                      placeholder="e.g., 5:00 PM"
                      value={day.timeEnded}
                      onChange={(e) =>
                        setReport((p) => {
                          const next = [...p.durationDays];
                          next[idx] = { ...next[idx], timeEnded: e.target.value };
                          return { ...p, durationDays: next };
                        })
                      }
                      className="h-8 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100 disabled:text-gray-400"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );

  const renderPreTeamCandidatesSection = () => (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#B54638]">
            Section 3 · List of Pre-Team Candidates (Up to 7 Rows)
          </p>
          <p className="text-xs text-[#53565A]">
            {postWeekendLocked
              ? 'Draft notes allowed now; final Pre-Team submission unlocks after the Weekend ends.'
              : 'Select from confirmed Weekend couples or type manually (R.A. 10173-safe).'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5F5] px-2.5 py-1 text-xs font-semibold text-[#CB333B] tabular-nums">
          <Users className="h-3.5 w-3.5" />
          {discernedPreTeamCount} / 7 Discerned
        </span>
      </div>

      {liveWeekendCouples.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-gray-200 bg-[#FAF9F6] p-2 text-xs">
          <span className="text-[11px] font-semibold text-[#53565A]">Quick-add from Roster:</span>
          {liveWeekendCouples.slice(0, 8).map((c) => {
            const label = formatCoupleName(c.husbandName, c.wifeName);
            const alreadyAdded = report.preTeamCandidates.some(
              (r) => r.coupleNames.trim().toLowerCase() === label.toLowerCase()
            );
            return (
              <button
                key={c.id}
                type="button"
                disabled={alreadyAdded}
                onClick={() => {
                  const emptyIdx = report.preTeamCandidates.findIndex(
                    (r) => !r.coupleNames.trim()
                  );
                  if (emptyIdx === -1) return;
                  updatePreTeamRow(emptyIdx, {
                    coupleNames: label,
                    residenceArea: c.homeParish || '',
                    contactNo: (c.contactNumber || '').split('·')[0]?.trim() || '',
                    emailAddress: c.email || '',
                  });
                }}
                className="min-h-[32px] rounded-full border border-gray-200 bg-white px-2.5 text-[11px] font-medium text-[#1A1C1E] hover:border-[#00A3AD] disabled:opacity-45 cursor-pointer"
              >
                + {label}
              </button>
            );
          })}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full min-w-[560px] text-left text-xs">
          <thead className="bg-[#FAF9F6] text-[10px] uppercase text-[#53565A]">
            <tr>
              <th className="w-8 px-2 py-2 text-center">#</th>
              <th className="px-2.5 py-2 font-bold">Couple Names</th>
              <th className="px-2.5 py-2 font-bold">Residence Area</th>
              <th className="px-2.5 py-2 font-bold">Contact No.</th>
              <th className="px-2.5 py-2 font-bold">Email Address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {report.preTeamCandidates.map((row, idx) => (
              <tr key={row.id}>
                <td className="px-2 py-1.5 text-center font-mono text-[11px] text-[#53565A]">
                  {idx + 1}
                </td>
                <td className="px-1.5 py-1">
                  <input
                    type="text"
                    placeholder="Husband ❤️ Wife"
                    value={row.coupleNames}
                    onChange={(e) => updatePreTeamRow(idx, { coupleNames: e.target.value })}
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs"
                  />
                </td>
                <td className="px-1.5 py-1">
                  <input
                    type="text"
                    placeholder="Parish / City"
                    value={row.residenceArea}
                    onChange={(e) => updatePreTeamRow(idx, { residenceArea: e.target.value })}
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs"
                  />
                </td>
                <td className="px-1.5 py-1">
                  <input
                    type="text"
                    placeholder="+63 9XX ..."
                    value={row.contactNo}
                    onChange={(e) => updatePreTeamRow(idx, { contactNo: e.target.value })}
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs"
                  />
                </td>
                <td className="px-1.5 py-1">
                  <input
                    type="email"
                    placeholder="couple@email.com"
                    value={row.emailAddress}
                    onChange={(e) => updatePreTeamRow(idx, { emailAddress: e.target.value })}
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );

  const renderRookieReunionSection = () => (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 space-y-3">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#007a82]">
        Section 4 · Rookie Reunion Schedule (Editable Pre-Weekend)
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">Schedule</label>
          <input
            type="text"
            placeholder="e.g., Mar 21, 2027 · 2:00 PM"
            value={report.rookieReunion.schedule}
            onChange={(e) =>
              setReport((p) => ({
                ...p,
                rookieReunion: { ...p.rookieReunion, schedule: e.target.value },
              }))
            }
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-white px-3 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">Venue</label>
          <input
            type="text"
            placeholder="e.g., PCJ BF Homes Parish Hall"
            value={report.rookieReunion.venue}
            onChange={(e) =>
              setReport((p) => ({
                ...p,
                rookieReunion: { ...p.rookieReunion, venue: e.target.value },
              }))
            }
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-white px-3 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">Host Couple</label>
          <input
            type="text"
            placeholder="Husband ❤️ Wife"
            value={report.rookieReunion.hostCouple}
            onChange={(e) =>
              setReport((p) => ({
                ...p,
                rookieReunion: { ...p.rookieReunion, hostCouple: e.target.value },
              }))
            }
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-white px-3 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#53565A]">Admin Teams</label>
          <input
            type="text"
            placeholder="Admin Presenting Couple"
            value={report.rookieReunion.adminTeams}
            onChange={(e) =>
              setReport((p) => ({
                ...p,
                rookieReunion: { ...p.rookieReunion, adminTeams: e.target.value },
              }))
            }
            className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-white px-3 text-xs"
          />
        </div>
      </div>
    </section>
  );

  const renderGeneralObservationsSection = () => (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C6400] inline-flex items-center gap-1.5">
          Section 5 · General Observations of the Weekend
          {postWeekendLocked && <Lock className="h-3.5 w-3.5 text-amber-600" />}
        </p>
        <span className="text-[11px] text-[#53565A]">
          Team Building dates remain editable pre-Weekend
        </span>
      </div>

      {/* Team Building Meetings (Editable Pre-Weekend) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 rounded-xl border border-[#00A3AD]/30 bg-[#F2FBFB] p-3">
        <div>
          <label className="block text-[11px] font-semibold text-[#007a82]">
            Team Building — 1st Meeting Date
          </label>
          <input
            type="text"
            placeholder="e.g., Jan 18, 2027"
            value={report.observations.teamBuilding1stMeeting}
            onChange={(e) => updateObservation('teamBuilding1stMeeting', e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[#007a82]">
            Team Building — 2nd Meeting Date
          </label>
          <input
            type="text"
            placeholder="e.g., Feb 8, 2027"
            value={report.observations.teamBuilding2ndMeeting}
            onChange={(e) => updateObservation('teamBuilding2ndMeeting', e.target.value)}
            className="mt-1 min-h-[38px] w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs"
          />
        </div>
      </div>

      {/* All 14 post-Weekend observation controls */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              1. Fully compliant with Weekend Guidelines?
            </span>
            <TriStateRadio
              value={report.observations.compliantWithGuidelines}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('compliantWithGuidelines', v)}
            />
          </div>
          {report.observations.compliantWithGuidelines &&
            report.observations.compliantWithGuidelines !== 'yes' && (
              <textarea
                rows={2}
                disabled={postWeekendLocked}
                placeholder="Areas of non-compliance & why..."
                value={report.observations.compliantWithGuidelinesNotes}
                onChange={(e) =>
                  updateObservation('compliantWithGuidelinesNotes', e.target.value)
                }
                className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-100"
              />
            )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              2. Other exceptions accommodated by Admin Teams?
            </span>
            <TriStateRadio
              value={report.observations.exceptionsAccommodated}
              disabled={postWeekendLocked}
              includeSomewhat={false}
              onChange={(v) => updateObservation('exceptionsAccommodated', v as YesNoState)}
            />
          </div>
          {report.observations.exceptionsAccommodated === 'yes' && (
            <textarea
              rows={2}
              disabled={postWeekendLocked}
              placeholder="Specify what exception & why..."
              value={report.observations.exceptionsAccommodatedNotes}
              onChange={(e) => updateObservation('exceptionsAccommodatedNotes', e.target.value)}
              className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-100"
            />
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              4. All Written Talks on time and per Outline?
            </span>
            <TriStateRadio
              value={report.observations.writtenTalksOnTime}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('writtenTalksOnTime', v)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Notes on written talks / outlines..."
            value={report.observations.writtenTalksOnTimeNotes}
            onChange={(e) => updateObservation('writtenTalksOnTimeNotes', e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              5. Presenting Teams diligently taking the Weekend?
            </span>
            <TriStateRadio
              value={report.observations.teamsDiligentlyTakingWeekend}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('teamsDiligentlyTakingWeekend', v)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Areas for improvement..."
            value={report.observations.teamsDiligentlyTakingWeekendNotes}
            onChange={(e) =>
              updateObservation('teamsDiligentlyTakingWeekendNotes', e.target.value)
            }
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#1A1C1E]">7. Teams came prepared?</span>
          <TriStateRadio
            value={report.observations.teamsCamePrepared}
            disabled={postWeekendLocked}
            onChange={(v) => updateObservation('teamsCamePrepared', v)}
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              8. Materials &amp; logistics adequately prepared by Hosts?
            </span>
            <TriStateRadio
              value={report.observations.materialsLogisticsPrepared}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('materialsLogisticsPrepared', v)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Logistics improvements..."
            value={report.observations.materialsLogisticsNotes}
            onChange={(e) => updateObservation('materialsLogisticsNotes', e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              9. Materials updated per approved Guidelines?
            </span>
            <TriStateRadio
              value={report.observations.materialsUpdatedPerGuidelines}
              disabled={postWeekendLocked}
              includeSomewhat={false}
              onChange={(v) => updateObservation('materialsUpdatedPerGuidelines', v as YesNoState)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Notes on materials..."
            value={report.observations.materialsUpdatedNotes}
            onChange={(e) => updateObservation('materialsUpdatedNotes', e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              10. PowerPoint material effective?
            </span>
            <TriStateRadio
              value={report.observations.powerpointEffective}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('powerpointEffective', v)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Slide / AV improvements..."
            value={report.observations.powerpointNotes}
            onChange={(e) => updateObservation('powerpointNotes', e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              11. Venue suitable for whole Weekend program?
            </span>
            <TriStateRadio
              value={report.observations.venueSuitable}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('venueSuitable', v)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Venue recommendations..."
            value={report.observations.venueSuitableNotes}
            onChange={(e) => updateObservation('venueSuitableNotes', e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              12. Meals provided by venue caterer satisfactory?
            </span>
            <TriStateRadio
              value={report.observations.mealsSatisfactory}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('mealsSatisfactory', v)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-200/70">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              13. Adequate supplies of extra snacks, meds &amp; toiletries?
            </span>
            <TriStateRadio
              value={report.observations.adequateExtraSupplies}
              disabled={postWeekendLocked}
              onChange={(v) => updateObservation('adequateExtraSupplies', v)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1C1E]">
              15. Salubong ceremony held after the Weekend?
            </span>
            <TriStateRadio
              value={report.observations.salubongHeld}
              disabled={postWeekendLocked}
              includeSomewhat={false}
              onChange={(v) => updateObservation('salubongHeld', v as YesNoState)}
            />
          </div>
          <input
            type="text"
            disabled={postWeekendLocked}
            placeholder="Salubong recommendations..."
            value={report.observations.salubongNotes}
            onChange={(e) => updateObservation('salubongNotes', e.target.value)}
            className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-2">
          <label className="block text-xs font-semibold text-[#1A1C1E]">
            3. Other distractions noted during the Weekend
          </label>
          <textarea
            rows={2}
            disabled={postWeekendLocked}
            placeholder="Any notable distractions..."
            value={report.observations.distractionsNoted}
            onChange={(e) => updateObservation('distractionsNoted', e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-100"
          />
        </div>

        <div className="md:col-span-2 rounded-xl border border-gray-200 bg-[#FAF9F6] p-3 space-y-1.5">
          <label className="block text-xs font-semibold text-[#1A1C1E]">
            14. Suggestion to improve the concluding Eucharist
          </label>
          <textarea
            rows={2}
            disabled={postWeekendLocked}
            placeholder="Liturgical or music suggestions for concluding Mass..."
            value={report.observations.concludingEucharistSuggestion}
            onChange={(e) => updateObservation('concludingEucharistSuggestion', e.target.value)}
            className="w-full rounded-lg border border-gray-200 bg-white p-2 text-xs disabled:bg-gray-100"
          />
        </div>
      </div>
    </section>
  );

  const renderEvaluationsAndSignOffSection = () => (
    <section className="rounded-2xl border border-gray-200 bg-white p-3.5 sm:p-4 space-y-4">
      <p className="text-[10px] font-bold uppercase tracking-wider text-[#CB333B] inline-flex items-center gap-1.5">
        Section 6 · Group Evaluations of Teams &amp; Digital Sign-Off
        {postWeekendLocked && <Lock className="h-3.5 w-3.5 text-amber-600" />}
      </p>

      {/* Per-role review & workshopper */}
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="w-full min-w-[540px] text-left text-xs">
          <thead className="bg-[#FAF9F6] text-[10px] uppercase text-[#53565A]">
            <tr>
              <th className="px-3 py-2 font-bold">Role</th>
              <th className="px-3 py-2 font-bold">Parts Needing Further Review</th>
              <th className="px-3 py-2 font-bold">Workshopper Name</th>
              <th className="px-3 py-2 font-bold">Setter Experience</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {(
              [
                { key: 'teamPriest', label: 'Team Priest', hasExp: false },
                { key: 'setter3', label: '3rd Setter', hasExp: true },
                { key: 'setter2', label: '2nd Setter', hasExp: true },
                { key: 'setter1', label: '1st Setter', hasExp: true },
              ] as const
            ).map((role) => (
              <tr key={role.key}>
                <td className="px-3 py-2 font-semibold text-[#1A1C1E] whitespace-nowrap">
                  <div>{role.label}</div>
                  <div className="text-[10px] font-normal text-[#53565A] truncate max-w-[140px]">
                    {report.presentingTeams[role.key] || 'TBA'}
                  </div>
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    disabled={postWeekendLocked}
                    value={report.teamEvaluations[role.key].partsNeedingReview}
                    onChange={(e) =>
                      setReport((p) => ({
                        ...p,
                        teamEvaluations: {
                          ...p.teamEvaluations,
                          [role.key]: {
                            ...p.teamEvaluations[role.key],
                            partsNeedingReview: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Talks or segments to review..."
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    disabled={postWeekendLocked}
                    value={report.teamEvaluations[role.key].workshopperName}
                    onChange={(e) =>
                      setReport((p) => ({
                        ...p,
                        teamEvaluations: {
                          ...p.teamEvaluations,
                          [role.key]: {
                            ...p.teamEvaluations[role.key],
                            workshopperName: e.target.value,
                          },
                        },
                      }))
                    }
                    placeholder="Workshopper"
                    className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100"
                  />
                </td>
                <td className="px-2 py-1.5">
                  {role.key !== 'teamPriest' ? (
                    <select
                      disabled={postWeekendLocked}
                      value={report.setterExperience[role.key]}
                      onChange={(e) => {
                        const setterKey = role.key;
                        if (setterKey === 'teamPriest') return;
                        setReport((p) => ({
                          ...p,
                          setterExperience: {
                            ...p.setterExperience,
                            [setterKey]: e.target.value as SetterExperienceLevel,
                          },
                        }));
                      }}
                      className="h-9 w-full rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100"
                    >
                      <option value="">Select…</option>
                      <option value="once">Once</option>
                      <option value="twice">Twice</option>
                      <option value="three_or_more">3 or More</option>
                    </select>
                  ) : (
                    <span className="text-[11px] text-[#53565A]/60">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Overall Comments of Presenting Teams */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {(
          [
            { key: 'teamPriest', label: 'Overall Comments — Team Priest' },
            { key: 'setter3', label: 'Overall Comments — 3rd Setter' },
            { key: 'setter2', label: 'Overall Comments — 2nd Setter' },
            { key: 'setter1', label: 'Overall Comments — 1st Setter' },
          ] as const
        ).map((slot) => (
          <div key={slot.key}>
            <label className="block text-[11px] font-semibold text-[#53565A]">{slot.label}</label>
            <textarea
              rows={2}
              disabled={postWeekendLocked}
              value={report.overallComments[slot.key]}
              onChange={(e) =>
                setReport((p) => ({
                  ...p,
                  overallComments: { ...p.overallComments, [slot.key]: e.target.value },
                }))
              }
              placeholder="Reflections & pastoral highlights..."
              className="mt-1 w-full rounded-xl border border-gray-200 bg-white p-2.5 text-xs disabled:bg-gray-100"
            />
          </div>
        ))}
      </div>

      {/* Digital Sign-Off / Acknowledgment Lines */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 rounded-xl border border-gray-200 bg-[#FAF9F6] p-3">
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#53565A]">
            Prepared &amp; Submitted By (Presenting Teams)
          </p>
          {(
            [
              { key: 'teamPriest', label: 'Team Priest' },
              { key: 'setter3', label: '3rd Setter' },
              { key: 'setter2', label: '2nd Setter' },
              { key: 'setter1', label: '1st Setter' },
            ] as const
          ).map((slot) => (
            <div key={slot.key} className="flex items-center gap-2">
              <span className="w-20 shrink-0 text-[11px] font-semibold text-[#53565A]">
                {slot.label}
              </span>
              <input
                type="text"
                disabled={postWeekendLocked}
                value={report.signOff.preparedBy[slot.key]}
                onChange={(e) =>
                  setReport((p) => ({
                    ...p,
                    signOff: {
                      ...p.signOff,
                      preparedBy: { ...p.signOff.preparedBy, [slot.key]: e.target.value },
                    },
                  }))
                }
                className="h-8 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100"
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#53565A]">
            Acknowledged By (Zone Ecclesial Team)
          </p>
          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-[11px] font-semibold text-[#53565A]">
              ZET Couple
            </span>
            <input
              type="text"
              disabled={postWeekendLocked}
              value={report.signOff.acknowledgedBy.zetCouple}
              onChange={(e) =>
                setReport((p) => ({
                  ...p,
                  signOff: {
                    ...p.signOff,
                    acknowledgedBy: { ...p.signOff.acknowledgedBy, zetCouple: e.target.value },
                  },
                }))
              }
              className="h-8 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="w-24 shrink-0 text-[11px] font-semibold text-[#53565A]">
              ZET Priest
            </span>
            <input
              type="text"
              disabled={postWeekendLocked}
              value={report.signOff.acknowledgedBy.zetPriest}
              onChange={(e) =>
                setReport((p) => ({
                  ...p,
                  signOff: {
                    ...p.signOff,
                    acknowledgedBy: { ...p.signOff.acknowledgedBy, zetPriest: e.target.value },
                  },
                }))
              }
              className="h-8 flex-1 rounded-lg border border-gray-200 bg-white px-2 text-xs disabled:bg-gray-100"
            />
          </div>
        </div>
      </div>
    </section>
  );

  return (
    <>
      {/* Sticky Header */}
      <div className="shrink-0 border-b border-gray-200 bg-[#FAF9F6] px-4 py-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#CB333B]/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#CB333B]">
              <FileText className="h-3 w-3" /> WWME Philippines
            </span>
            <span className="rounded-full bg-white border border-gray-200 px-2 py-0.5 text-[10px] font-semibold text-[#53565A]">
              {report.status === 'submitted' ? 'Submitted' : 'Draft'}
            </span>
            {report.sheetSyncStatus === 'synced' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> Sheets Synced
              </span>
            )}
          </div>
          <Dialog.Title className="mt-0.5 font-heading text-base sm:text-lg font-medium lowercase text-[#1A1C1E] truncate">
            weekend admin report — {formatWeekendName(weekend.startDate)}
          </Dialog.Title>
          <p id="weekend-admin-report-builder-desc" className="sr-only">
            Official WWME Philippines Weekend Admin Report with pre-filled rosters, time-based post-Weekend locks, and Google Sheets sync.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {screenMode !== 'phone' && (
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-semibold text-[#53565A] hover:border-[#00A3AD] hover:text-[#007a82] cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / PDF
            </button>
          )}
          <Dialog.Close asChild>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Weekend Admin Report"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gray-200 bg-white text-[#53565A] hover:bg-gray-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </Dialog.Close>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto bg-[#FAF9F6] p-3.5 sm:p-5 space-y-4">
        {/* Time-Based Post-Weekend Lock Banner */}
        {postWeekendLocked ? (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <Lock className="h-4 w-4 shrink-0 text-amber-700" />
                <span>
                  Locked: Post-Weekend fields unlock after {lockState.formattedUnlockLabel}
                </span>
              </div>
              {isZet && (
                <button
                  type="button"
                  onClick={() => setShowZetOverrideBox((v) => !v)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-400 bg-white px-2.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  <Unlock className="h-3 w-3" />
                  ZET Override Unlock
                </button>
              )}
            </div>
            <p className="text-[11px] text-amber-900/85">
              Pre-Weekend fields (Weekend Identity, Modality, Team Building dates, Rookie Reunion Schedule, and Draft Pre-Team notes) remain editable.
            </p>
            {showZetOverrideBox && isZet && (
              <div className="flex flex-col gap-2 sm:flex-row pt-1">
                <input
                  type="text"
                  value={zetOverrideReasonInput}
                  onChange={(e) => setZetOverrideReasonInput(e.target.value)}
                  placeholder="Enter reason for ZET override unlock (logged in /auditLogs)..."
                  className="min-h-[40px] flex-1 rounded-xl border border-amber-300 bg-white px-3 text-xs"
                />
                <button
                  type="button"
                  disabled={!zetOverrideReasonInput.trim()}
                  onClick={() => void handleConfirmZetOverride()}
                  className="min-h-[40px] shrink-0 rounded-xl bg-[#CB333B] px-3.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  Confirm &amp; Log Unlock
                </button>
              </div>
            )}
          </div>
        ) : (
          report.zetOverrideUnlock && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs text-emerald-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
              <span>
                ZET Override Unlock active (audited): {report.zetOverrideReason}
              </span>
            </div>
          )
        )}

        {/* Google Sheets Sync Failure Retry Banner */}
        {sheetSyncError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-900 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[#CB333B]" />
              <span>{sheetSyncError}</span>
            </div>
            <button
              type="button"
              disabled={syncingSheet}
              onClick={() =>
                void syncReportToGoogleSheets(
                  report,
                  report.status === 'submitted' ? 'submit' : 'draft'
                )
              }
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#CB333B] px-3 text-xs font-semibold text-white hover:bg-[#B02A31] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
              Retry Sheet Sync
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="rounded-xl border border-[#00A3AD]/35 bg-[#F2FBFB] px-3.5 py-2 text-xs font-medium text-[#007a82] flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* =============================================================== */}
        {/* VIEWPORT 1: PHONE PORTRAIT — MINIMAL CONTROL MODE               */}
        {/* =============================================================== */}
        {screenMode === 'phone' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-1 rounded-xl border border-gray-200 bg-white p-1">
              {(
                [
                  { id: 'info', label: 'Info' },
                  { id: 'teams', label: 'Teams' },
                  { id: 'preteam', label: 'Pre-Team' },
                  { id: 'notes', label: 'Notes' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPhoneTab(tab.id)}
                  className={`min-h-[44px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    phoneTab === tab.id
                      ? 'bg-[#CB333B] text-white'
                      : 'text-[#53565A] hover:bg-gray-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {phoneTab === 'info' && (
              <div className="space-y-3">
                {renderIdentityAndTeamsSection()}
                {renderRookieReunionSection()}
              </div>
            )}
            {phoneTab === 'teams' && renderParticipantsAndDurationSection()}
            {phoneTab === 'preteam' && renderPreTeamCandidatesSection()}
            {phoneTab === 'notes' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                  Quick draft observations work great here — open on a tablet or laptop for full Group Evaluations &amp; final sign-off.
                </div>
                {renderGeneralObservationsSection()}
              </div>
            )}
          </div>
        ) : screenMode === 'tablet-portrait' ? (
          /* =============================================================== */
          /* VIEWPORT 2: TABLET PORTRAIT — STACKED CARDS + ACCORDIONS        */
          /* =============================================================== */
          <div className="space-y-3.5">
            {renderIdentityAndTeamsSection()}
            {renderParticipantsAndDurationSection()}
            {renderPreTeamCandidatesSection()}

            {(
              [
                {
                  id: 'rookie',
                  title: 'Section 4 · Rookie Reunion Schedule',
                  content: renderRookieReunionSection,
                },
                {
                  id: 'observations',
                  title: 'Section 5 · General Observations of the Weekend (15 items)',
                  content: renderGeneralObservationsSection,
                },
                {
                  id: 'evaluations',
                  title: 'Section 6 · Group Evaluations of Teams & Digital Sign-Off',
                  content: renderEvaluationsAndSignOffSection,
                },
              ] as const
            ).map((acc) => {
              const isOpen = openAccordion === acc.id;
              return (
                <div
                  key={acc.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(acc.id)}
                    className="flex min-h-[48px] w-full items-center justify-between gap-2 bg-[#FAF9F6] px-4 py-2.5 text-left text-xs font-bold uppercase tracking-wider text-[#1A1C1E] cursor-pointer"
                  >
                    <span>{acc.title}</span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#53565A]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#53565A]" />
                    )}
                  </button>
                  {isOpen && <div className="p-2">{acc.content()}</div>}
                </div>
              );
            })}
          </div>
        ) : screenMode === 'tablet-landscape' ? (
          /* =============================================================== */
          /* VIEWPORT 3: TABLET LANDSCAPE — 2-COLUMN WORKSPACE               */
          /* =============================================================== */
          <div className="grid grid-cols-12 gap-4 items-start">
            <div className="col-span-6 space-y-4">
              {renderIdentityAndTeamsSection()}
              {renderParticipantsAndDurationSection()}
              {renderRookieReunionSection()}
            </div>
            <div className="col-span-6 space-y-4">
              {renderPreTeamCandidatesSection()}
              {renderGeneralObservationsSection()}
              {renderEvaluationsAndSignOffSection()}
            </div>
          </div>
        ) : (
          /* =============================================================== */
          /* VIEWPORT 4: DESKTOP LANDSCAPE — FULL OFFICIAL FORM LAYOUT       */
          /* =============================================================== */
          <div className="space-y-4">
            {renderIdentityAndTeamsSection()}
            {renderParticipantsAndDurationSection()}
            {renderPreTeamCandidatesSection()}
            {renderRookieReunionSection()}
            {renderGeneralObservationsSection()}
            {renderEvaluationsAndSignOffSection()}
          </div>
        )}
      </div>

      {/* Sticky Footer */}
      <div className="shrink-0 border-t border-gray-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#53565A]">
          <FileSpreadsheet className="h-4 w-4 text-[#007a82]" />
          <span className="hidden sm:inline">
            Syncs to <strong className="text-[#1A1C1E]">Weekend_Admin_Reports</strong> &amp;{' '}
            <strong className="text-[#1A1C1E]">PreTeam_Candidates</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={saving || syncingSheet}
            onClick={() => void handleSaveOrSubmit('draft')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-4 text-xs font-semibold text-[#1A1C1E] hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving…' : 'Save Draft'}
          </button>
          <button
            type="button"
            disabled={saving || syncingSheet || postWeekendLocked}
            onClick={() => void handleSaveOrSubmit('submit')}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#CB333B] px-4 text-xs font-semibold text-white hover:bg-[#B02A31] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {postWeekendLocked ? <Lock className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            Submit Report
          </button>
        </div>
      </div>

      {/* Print-Only Official WWME Philippines Weekend Admin Report Sheet */}
      {showPrintSheet && (
        <div
          data-admin-report-print-preview="true"
          className="hidden print:block bg-white p-6 text-[11px] text-black space-y-4"
        >
          <div className="border-b-2 border-[#CB333B] pb-2 flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold uppercase">
                Worldwide Marriage Encounter, Philippines — Weekend Admin Report
              </h1>
              <p className="text-xs">
                {report.hostingUnit} · {report.weekendSchedule} · {report.venueName}
              </p>
            </div>
            <span className="text-xs font-semibold">{formatModalitySummary(report.modality)}</span>
          </div>

          <div className="grid grid-cols-4 gap-2 border border-gray-300 p-2">
            <div>
              <strong>Team Priest:</strong> {report.presentingTeams.teamPriest || '—'}
            </div>
            <div>
              <strong>3rd Setter:</strong> {report.presentingTeams.setter3 || '—'}
            </div>
            <div>
              <strong>2nd Setter:</strong> {report.presentingTeams.setter2 || '—'}
            </div>
            <div>
              <strong>1st Setter:</strong> {report.presentingTeams.setter1 || '—'}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <table className="w-full border-collapse border border-gray-400">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-400 p-1 text-left">Participants</th>
                  <th className="border border-gray-400 p-1">At Start</th>
                  <th className="border border-gray-400 p-1">Completed</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-400 p-1">Couples</td>
                  <td className="border border-gray-400 p-1 text-center">
                    {report.participants.start.couples}
                  </td>
                  <td className="border border-gray-400 p-1 text-center">
                    {report.participants.completed.couples}
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-400 p-1">Priests</td>
                  <td className="border border-gray-400 p-1 text-center">
                    {report.participants.start.priests}
                  </td>
                  <td className="border border-gray-400 p-1 text-center">
                    {report.participants.completed.priests}
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-400 p-1">Religious</td>
                  <td className="border border-gray-400 p-1 text-center">
                    {report.participants.start.religious}
                  </td>
                  <td className="border border-gray-400 p-1 text-center">
                    {report.participants.completed.religious}
                  </td>
                </tr>
                <tr className="font-bold">
                  <td className="border border-gray-400 p-1">Total Participants</td>
                  <td className="border border-gray-400 p-1 text-center">{startTotal}</td>
                  <td className="border border-gray-400 p-1 text-center">{completedTotal}</td>
                </tr>
              </tbody>
            </table>

            <div className="border border-gray-400 p-2 space-y-1">
              <p className="font-bold">Rookie Reunion Schedule</p>
              <p>Schedule: {report.rookieReunion.schedule || '—'}</p>
              <p>Venue: {report.rookieReunion.venue || '—'}</p>
              <p>Host Couple: {report.rookieReunion.hostCouple || '—'}</p>
              <p>Admin Teams: {report.rookieReunion.adminTeams || '—'}</p>
              <p className="pt-1 font-bold">
                Discerned Pre-Team Candidates: {discernedPreTeamCount}
              </p>
            </div>
          </div>

          <table className="w-full border-collapse border border-gray-400">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-400 p-1">#</th>
                <th className="border border-gray-400 p-1 text-left">Pre-Team Couple</th>
                <th className="border border-gray-400 p-1 text-left">Residence Area</th>
                <th className="border border-gray-400 p-1 text-left">Contact No.</th>
                <th className="border border-gray-400 p-1 text-left">Email</th>
              </tr>
            </thead>
            <tbody>
              {report.preTeamCandidates.map((r, i) => (
                <tr key={r.id}>
                  <td className="border border-gray-400 p-1 text-center">{i + 1}</td>
                  <td className="border border-gray-400 p-1">{r.coupleNames || '—'}</td>
                  <td className="border border-gray-400 p-1">{r.residenceArea || '—'}</td>
                  <td className="border border-gray-400 p-1">{r.contactNo || '—'}</td>
                  <td className="border border-gray-400 p-1">{r.emailAddress || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="grid grid-cols-2 gap-4 border-t border-gray-400 pt-2">
            <div>
              <p className="font-bold">Prepared &amp; Submitted By:</p>
              <p>Team Priest: {report.signOff.preparedBy.teamPriest || '—'}</p>
              <p>3rd Setter: {report.signOff.preparedBy.setter3 || '—'}</p>
              <p>2nd Setter: {report.signOff.preparedBy.setter2 || '—'}</p>
              <p>1st Setter: {report.signOff.preparedBy.setter1 || '—'}</p>
            </div>
            <div>
              <p className="font-bold">Acknowledged By:</p>
              <p>ZET Couple: {report.signOff.acknowledgedBy.zetCouple || '—'}</p>
              <p>ZET Priest: {report.signOff.acknowledgedBy.zetPriest || '—'}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
