'use client';

import {
  doc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { buildAuditHashPayload, sha256Hex, type AuditLogEntry } from '@/lib/audit-chain';
import type { OfficialWeekendAdminReport } from '@/lib/weekend-admin-report-schema';

export type AdminReportBuilderStatus =
  | 'draft'
  | 'submitted_by_admin_couple'
  | 'archived';

export type TeamContributorKey =
  | 'admin_couple'
  | 'couple_2'
  | 'couple_3'
  | 'presenting_priest';

export interface TeamInputEntry {
  id: string;
  contributorKey: TeamContributorKey;
  contributorLabel: string;
  contributorName: string;
  section: 'venue_logistics' | 'talks_pastoral' | 'priest_notes' | 'recommendations';
  note: string;
  loggedOnBehalf?: boolean;
  createdAt: string;
}

export interface AdminReportBuilderDraft {
  weekendId: string;
  status: AdminReportBuilderStatus;
  adminCoupleId: string;
  adminCoupleName: string;
  couple2Name: string;
  couple3Name: string;
  presentingPriestName: string;
  pillar1LeadName: string;
  // Step 1 attendance overrides
  attendanceOverrideEnabled: boolean;
  overrideConfirmedCouples?: number | null;
  overridePriestsReligious?: number | null;
  overrideSalubongGraduated?: number | null;
  postWeekendRosterNote: string;
  // Step 2 talk delivery status
  ao2019TalkDeliveryStatus: 'full_ao2019' | 'ao2019_with_notes' | 'legacy_hybrid';
  // Step 3 narrative fields
  venueFoodLogistics: string;
  talksPastoralHighlights: string;
  priestPastoralLiturgicalNotes: string;
  recommendationsForNextWeekend: string;
  teamInputs: TeamInputEntry[];
  // Step 4 oversight & sign-off
  oversightNotes: string;
  signedOffTeamNames: string[];
  submittedAt?: string;
  submittedBy?: string;
  archivedAt?: string;
  archivedBy?: string;
  updatedAt: string;
  updatedBy: string;
  /** Official WWME Philippines Weekend Admin Report structured form state */
  officialReport?: OfficialWeekendAdminReport;
}

export interface PastWeekendArchiveSummary {
  weekendId: string;
  weekendTitle: string;
  startDate: string;
  endDate: string;
  venueName: string;
  adminCoupleName: string;
  couple2Name: string;
  couple3Name: string;
  presentingPriestName: string;
  confirmedCouples: number;
  liveInCouples: number;
  liveOutCouples: number;
  priestsReligiousCount: number;
  salubongGraduatedCouples: number;
  prayerCouplesMatched: number;
  prayerVigilHoursCovered: number;
  ao2019TalkDeliveryStatus: AdminReportBuilderDraft['ao2019TalkDeliveryStatus'];
  archivedAt: string;
  archivedBy: string;
}

const LOCAL_FALLBACK_PREFIX = 'wwme_admin_report_builder_v2_';

export function readLocalAdminReportDraft(weekendId: string): AdminReportBuilderDraft | null {
  if (typeof window === 'undefined' || !weekendId) return null;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_FALLBACK_PREFIX}${weekendId}`);
    if (!raw) return null;
    return JSON.parse(raw) as AdminReportBuilderDraft;
  } catch {
    return null;
  }
}

export function writeLocalAdminReportDraft(draft: AdminReportBuilderDraft): void {
  if (typeof window === 'undefined' || !draft.weekendId) return;
  try {
    window.localStorage.setItem(
      `${LOCAL_FALLBACK_PREFIX}${draft.weekendId}`,
      JSON.stringify(draft)
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/**
 * Subscribes to `weekendAdminReports/{weekendId}` in the named Firestore database
 * (`ai-studio-wwmedoptestwebpo-1a17df35-d0f9-44f5-aa35-1017a07af89a` in `iconic-summit-9dtd0`).
 * Gracefully falls back when offline or unauthenticated.
 */
export function subscribeWeekendAdminReportBuilder(
  weekendId: string,
  onData: (draft: AdminReportBuilderDraft) => void
): Unsubscribe {
  if (!weekendId) return () => {};
  try {
    const ref = doc(db, 'weekendAdminReports', weekendId);
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data() as Partial<AdminReportBuilderDraft>;
        if (data && typeof data.weekendId === 'string') {
          const normalized = data as AdminReportBuilderDraft;
          writeLocalAdminReportDraft(normalized);
          onData(normalized);
        }
      },
      () => {
        // Offline / permission fallback — local state remains active
      }
    );
  } catch {
    return () => {};
  }
}

/**
 * Saves or updates `weekendAdminReports/{weekendId}` in Firestore and mirrors to localStorage.
 */
export async function saveWeekendAdminReportBuilder(
  draft: AdminReportBuilderDraft
): Promise<{ ok: boolean; persistedToFirestore: boolean }> {
  writeLocalAdminReportDraft(draft);
  try {
    const ref = doc(db, 'weekendAdminReports', draft.weekendId);
    await setDoc(ref, draft, { merge: true });
    return { ok: true, persistedToFirestore: true };
  } catch {
    return { ok: true, persistedToFirestore: false };
  }
}

/**
 * Verifies & archives a Weekend Admin Report (Pillar 1 / ZET):
 * 1. Updates `weekendAdminReports/{weekendId}` to `status: 'archived'`
 * 2. Writes summary to `pastWeekends/{weekendId}`
 * 3. Appends an immutable SHA-256 hash-chained entry to `auditLogs`
 */
export async function archiveWeekendAdminReportBuilder(params: {
  draft: AdminReportBuilderDraft;
  pastWeekendSummary: PastWeekendArchiveSummary;
  actorLabel: string;
  prevAuditLog?: AuditLogEntry | null;
}): Promise<{
  ok: boolean;
  persistedToFirestore: boolean;
  auditEntry: AuditLogEntry;
}> {
  const { draft, pastWeekendSummary, actorLabel, prevAuditLog } = params;
  const nowIso = new Date().toISOString();
  const sequenceNum = (prevAuditLog?.sequence_num ?? 0) + 1;
  const prevHash = prevAuditLog?.record_hash ?? 'GENESIS';
  const entryId = `war-${draft.weekendId}`;

  const newData: Record<string, unknown> = {
    weekendId: draft.weekendId,
    status: 'archived',
    adminCoupleName: draft.adminCoupleName,
    confirmedCouples: pastWeekendSummary.confirmedCouples,
    salubongGraduatedCouples: pastWeekendSummary.salubongGraduatedCouples,
    archivedBy: actorLabel,
    archivedAt: nowIso,
  };

  const recordHash = sha256Hex(
    buildAuditHashPayload({
      sequence_num: sequenceNum,
      tab_name: 'weekendAdminReports',
      entity_type: 'weekend_admin_report',
      entry_id: entryId,
      parent_record_id: draft.weekendId,
      action: 'UPDATE',
      changed_by: actorLabel,
      changed_at: nowIso,
      old_data: { status: draft.status },
      new_data: newData,
      prev_hash: prevHash,
    })
  );

  const auditEntry: AuditLogEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sequence_num: sequenceNum,
    entity_type: 'weekend_admin_report',
    tab_name: 'weekendAdminReports',
    entry_id: entryId,
    parent_record_id: draft.weekendId,
    action: 'UPDATE',
    changed_by: actorLabel,
    changed_at: nowIso,
    old_data: { status: draft.status },
    new_data: newData,
    prev_hash: prevHash,
    record_hash: recordHash,
  };

  const archivedDraft: AdminReportBuilderDraft = {
    ...draft,
    status: 'archived',
    archivedAt: nowIso,
    archivedBy: actorLabel,
    updatedAt: nowIso,
    updatedBy: actorLabel,
  };

  writeLocalAdminReportDraft(archivedDraft);

  try {
    await Promise.all([
      setDoc(doc(db, 'weekendAdminReports', draft.weekendId), archivedDraft, { merge: true }),
      setDoc(doc(db, 'pastWeekends', draft.weekendId), pastWeekendSummary, { merge: true }),
      setDoc(doc(db, 'auditLogs', auditEntry.id), auditEntry),
    ]);
    return { ok: true, persistedToFirestore: true, auditEntry };
  } catch {
    return { ok: true, persistedToFirestore: false, auditEntry };
  }
}

/**
 * Records a strictly zero-PII SHA-256 hash-chained audit entry in `/auditLogs`
 * for ZET override-unlocks or final Weekend Admin Report submissions (never stores candidate PII).
 */
export async function logAdminReportAuditEvent(params: {
  weekendId: string;
  eventType: 'zet_override_unlock' | 'report_submitted';
  actorLabel: string;
  actorRole: string;
  reason?: string;
  prevAuditLog?: AuditLogEntry | null;
}): Promise<{ auditEntry: AuditLogEntry; persistedToFirestore: boolean }> {
  const nowIso = new Date().toISOString();
  const sequenceNum = (params.prevAuditLog?.sequence_num ?? 0) + 1;
  const prevHash = params.prevAuditLog?.record_hash ?? 'GENESIS';
  const entryId = `war-${params.weekendId}`;

  // Strictly zero-PII metadata only
  const newData: Record<string, unknown> = {
    weekendId: params.weekendId,
    eventType: params.eventType,
    actorRole: params.actorRole,
    reason: (params.reason ?? '').trim().slice(0, 160),
    recordedAt: nowIso,
  };

  const recordHash = sha256Hex(
    buildAuditHashPayload({
      sequence_num: sequenceNum,
      tab_name: 'weekendAdminReports',
      entity_type: 'weekend_admin_report',
      entry_id: entryId,
      parent_record_id: params.weekendId,
      action: 'UPDATE',
      changed_by: params.actorLabel,
      changed_at: nowIso,
      old_data: null,
      new_data: newData,
      prev_hash: prevHash,
    })
  );

  const auditEntry: AuditLogEntry = {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sequence_num: sequenceNum,
    entity_type: 'weekend_admin_report',
    tab_name: 'weekendAdminReports',
    entry_id: entryId,
    parent_record_id: params.weekendId,
    action: 'UPDATE',
    changed_by: params.actorLabel,
    changed_at: nowIso,
    old_data: null,
    new_data: newData,
    prev_hash: prevHash,
    record_hash: recordHash,
  };

  try {
    await setDoc(doc(db, 'auditLogs', auditEntry.id), auditEntry);
    return { auditEntry, persistedToFirestore: true };
  } catch {
    return { auditEntry, persistedToFirestore: false };
  }
}
