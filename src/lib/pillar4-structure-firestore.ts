'use client';

import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, sanitizeFirestoreId } from '@/lib/firebase';
import {
  buildAuditHashPayload,
  sha256Hex,
  type AuditAction,
  type AuditLogEntry,
} from '@/lib/audit-chain';
import { formatCoupleName } from '@/lib/formatters';

// ============================================================================
// PILLAR 4 (STRUCTURE) "STEWARDSHIP & TRUST" DATA MODELS
// ============================================================================

export type HandoffReconciliationStatus = 'reconciled' | 'pending_review' | 'discrepancy';

export interface WeekendFinancialHandoffRecord {
  id: string;
  weekendId: string;
  weekendLabel: string;
  venueName: string;
  handoffDate: string;
  collectedFeesPhp: number;
  venueAndTeamExpensesPhp: number;
  scholarshipSubsidyCount: number;
  scholarshipSubsidyPhp: number;
  netSurplusPhp: number;
  status: HandoffReconciliationStatus;
  submittedBy: string;
  reconciledBy?: string;
  reconciledAt?: string;
  notes?: string;
  updatedAt: string;
}

export interface SecretariatMinuteRecord {
  id: string;
  title: string;
  meetingDate: string;
  venue: string;
  secretaryCouple: string;
  actionItemsCount: number;
  summary: string;
  actionItems: string[];
  pdfReference?: string;
  status: 'approved' | 'draft' | 'archived';
  updatedAt: string;
}

export type ExpenseClaimStatus = 'pending_approval' | 'approved' | 'disbursed' | 'returned';

export interface ExpenseClaimRecord {
  id: string;
  claimantCouple: string;
  pillarLabel: string;
  title: string;
  amountPhp: number;
  receiptRef: string;
  submittedDate: string;
  status: ExpenseClaimStatus;
  approvedBy?: string;
  disbursedAt?: string;
  notes?: string;
  updatedAt: string;
}

export interface DiocesanInventoryItem {
  id: string;
  itemName: string;
  category: 'Weekend Kit' | 'Liturgy' | 'AV & Banners' | 'Supplies';
  quantity: number;
  custodianCouple: string;
  storageLocation: string;
  condition: 'Ready' | 'Needs Replenishment' | 'Checked Out';
  lastCheckedDate: string;
}

export type SafeEnvironmentStatus = 'cleared' | 'expiring_soon' | 'renewal_due';

export interface SafeEnvironmentClearanceRecord {
  id: string;
  leaderName: string;
  roleTitle: string;
  pillarOrUnit: string;
  status: SafeEnvironmentStatus;
  clearedDate: string;
  expiryDate: string;
  verifiedBy: string;
  notes?: string;
  updatedAt: string;
}

export type GovernanceCheckCategory = 'ra_10173' | 'national_charter' | 'role_appointment';

export interface GovernanceComplianceRecord {
  id: string;
  category: GovernanceCheckCategory;
  title: string;
  stewardName: string;
  referenceCode: string;
  status: 'compliant' | 'review_scheduled' | 'action_needed';
  effectiveDate: string;
  nextReviewDate: string;
  zetApprovedBy?: string;
  summary: string;
  updatedAt: string;
}

export interface InstitutionalArchiveRecord {
  id: string;
  archiveKind: 'weekend_admin_report' | 'financial_certificate';
  title: string;
  referenceLabel: string;
  periodDate: string;
  venueOrUnit: string;
  certifiedBy: string;
  summary: string;
  confirmedCouples?: number;
  graduatedCouples?: number;
  status: 'archived';
  archivedAt: string;
}

export interface Pillar4PersistedState {
  handoffs: WeekendFinancialHandoffRecord[];
  minutes: SecretariatMinuteRecord[];
  claims: ExpenseClaimRecord[];
  inventory: DiocesanInventoryItem[];
  clearances: SafeEnvironmentClearanceRecord[];
  governanceChecks: GovernanceComplianceRecord[];
  archives: InstitutionalArchiveRecord[];
}

// ============================================================================
// DEFAULT SEEDED DATA (WWME Diocese of Parañaque — Couple Names use ❤️)
// ============================================================================

export const INITIAL_PILLAR4_STATE: Pillar4PersistedState = {
  handoffs: [
    {
      id: 'wfh-feb-26',
      weekendId: 'wknd-feb-26',
      weekendLabel: "WWME DOP Feb '26 (Batch #133)",
      venueName: 'Oasis of Prayer - Retreat House',
      handoffDate: '2026-02-23',
      collectedFeesPhp: 128500,
      venueAndTeamExpensesPhp: 109400,
      scholarshipSubsidyCount: 2,
      scholarshipSubsidyPhp: 14000,
      netSurplusPhp: 5100,
      status: 'reconciled',
      submittedBy: formatCoupleName('Jay & Ana Mangussad'),
      reconciledBy: formatCoupleName('Bong & Maricel Navarro'),
      reconciledAt: '2026-02-25T09:30:00.000Z',
      notes: 'Oasis of Prayer official receipts verified; 2 Scholarship Care subsidies matched.',
      updatedAt: '2026-02-25T09:30:00.000Z',
    },
    {
      id: 'wfh-may-26',
      weekendId: 'wknd-may-26',
      weekendLabel: "WWME DOP May '26 (Batch #134)",
      venueName: 'St. Joseph Friary / Retreat and Spirituality Center',
      handoffDate: '2026-05-18',
      collectedFeesPhp: 112000,
      venueAndTeamExpensesPhp: 98250,
      scholarshipSubsidyCount: 2,
      scholarshipSubsidyPhp: 12000,
      netSurplusPhp: 1750,
      status: 'pending_review',
      submittedBy: formatCoupleName('Jay & Ana Mangussad'),
      notes: 'Awaiting final St. Joseph Friary dining addendum receipt and Care Fund verification.',
      updatedAt: '2026-05-18T14:15:00.000Z',
    },
    {
      id: 'wfh-nov-25',
      weekendId: 'wknd-nov-25',
      weekendLabel: "WWME DOP Nov '25 (Batch #132)",
      venueName: "St. Scholastica's Center of Spirituality",
      handoffDate: '2025-11-24',
      collectedFeesPhp: 136000,
      venueAndTeamExpensesPhp: 114800,
      scholarshipSubsidyCount: 3,
      scholarshipSubsidyPhp: 18000,
      netSurplusPhp: 3200,
      status: 'reconciled',
      submittedBy: formatCoupleName('Mario & Nita Reyes'),
      reconciledBy: formatCoupleName('Bong & Maricel Navarro'),
      reconciledAt: '2025-11-27T11:00:00.000Z',
      notes: 'All Talk 12 love offerings and Care Fund allocations audited and posted.',
      updatedAt: '2025-11-27T11:00:00.000Z',
    },
  ],
  minutes: [
    {
      id: 'min-2026-q1',
      title: 'Q1 2026 Zone Board & ZET Alignment Meeting',
      meetingDate: '2026-02-14',
      venue: 'St. Joseph Parish Pastoral Hall, Las Piñas',
      secretaryCouple: formatCoupleName('Jun & Liza Soriano'),
      actionItemsCount: 4,
      summary:
        'Approved 2026 Weekend calendar at St. Joseph Friary, ratified Scholarship Care Fund reserve guidelines, and confirmed Pre-Team KO1 discernment schedule.',
      actionItems: [
        'Finalize St. Joseph Friary reservation deposit for Batch #134',
        'Issue 7-day Claim Links to newly encountered Feb 2026 couples',
        'Complete Q1 Safe Environment clearance renewals for active presenters',
        'Submit Semiannual Zone Report draft to National Ecclesial Team',
      ],
      pdfReference: 'WWME-DOP-Minutes-2026-02-14.pdf',
      status: 'approved',
      updatedAt: '2026-02-16T08:00:00.000Z',
    },
    {
      id: 'min-2026-jan',
      title: 'January 2026 ZET & Pillar 4 Stewardship Review',
      meetingDate: '2026-01-18',
      venue: 'Resurrection of Our Lord Parish, BF Homes',
      secretaryCouple: formatCoupleName('Enjie & Edna Vargas'),
      actionItemsCount: 3,
      summary:
        'Reviewed FY 2025 year-end financial audit certificate, RA 10173 receipt retention purge schedule, and diocesan inventory replenishment.',
      actionItems: [
        'Lock FY 2025 Financial Stewardship Certificate in Living Record archive',
        'Purge expired GCash transfer screenshots older than 30 days post-audit',
        'Replenish Weekend couple dialogue notebooks and rosary packs',
      ],
      pdfReference: 'WWME-DOP-Minutes-2026-01-18.pdf',
      status: 'approved',
      updatedAt: '2026-01-20T10:20:00.000Z',
    },
  ],
  claims: [
    {
      id: 'clm-2026-014',
      claimantCouple: formatCoupleName('Mario & Nita Reyes'),
      pillarLabel: 'Pillar 1 · Weekend',
      title: 'Weekend Couple Dialogue Kits & Nametag Printing',
      amountPhp: 4850,
      receiptRef: 'OR-2026-0418 · National Book Store / PrintHub',
      submittedDate: '2026-02-20',
      status: 'pending_approval',
      notes: '15 couple kits, acrylic nametag holders, and Sunday Salubong ribbon markers.',
      updatedAt: '2026-02-20T15:10:00.000Z',
    },
    {
      id: 'clm-2026-013',
      claimantCouple: formatCoupleName('Marlon & Tess Abad'),
      pillarLabel: 'Pillar 3 · Community',
      title: '4th-Night Reunion Merienda & Parish Hall Sound Stipend',
      amountPhp: 3200,
      receiptRef: 'OR-2026-0392 · Parish Canteen & AV Care',
      submittedDate: '2026-02-16',
      status: 'pending_approval',
      notes: 'Welcoming fellowship for Batch #133 graduates and Love Circle host couples.',
      updatedAt: '2026-02-16T18:45:00.000Z',
    },
    {
      id: 'clm-2026-011',
      claimantCouple: formatCoupleName('Rico & Grace Villanueva'),
      pillarLabel: 'Pillar 2 · Teams',
      title: 'AO2019 Talk Outline Binders & Workshopping Supplies',
      amountPhp: 2650,
      receiptRef: 'OR-2026-0341 · Las Piñas Copy Center',
      submittedDate: '2026-02-05',
      status: 'disbursed',
      approvedBy: formatCoupleName('Bong & Maricel Navarro'),
      disbursedAt: '2026-02-07T11:20:00.000Z',
      notes: 'Disbursed via GCash; receipt verified and archived.',
      updatedAt: '2026-02-07T11:20:00.000Z',
    },
    {
      id: 'clm-2026-009',
      claimantCouple: formatCoupleName('Jay & Ana Mangussad'),
      pillarLabel: 'Pillar 1 · Weekend',
      title: 'Retreat House Sound & Liturgical Candle Supplies',
      amountPhp: 1980,
      receiptRef: 'OR-2026-0299 · St. Pauls Religious Store',
      submittedDate: '2026-01-29',
      status: 'disbursed',
      approvedBy: formatCoupleName('Jonathan & Eden Catalla'),
      disbursedAt: '2026-01-31T09:15:00.000Z',
      notes: 'Verified against Batch #133 Weekend staging checklist.',
      updatedAt: '2026-01-31T09:15:00.000Z',
    },
  ],
  inventory: [
    {
      id: 'inv-1',
      itemName: 'WWME Couple Dialogue Notebooks (10/10)',
      category: 'Weekend Kit',
      quantity: 42,
      custodianCouple: formatCoupleName('Jun & Liza Soriano'),
      storageLocation: 'Diocesan Secretariat Locker · Parañaque',
      condition: 'Ready',
      lastCheckedDate: '2026-02-15',
    },
    {
      id: 'inv-2',
      itemName: 'Liturgical Mass Kit, Chalice & Wedding Candles',
      category: 'Liturgy',
      quantity: 2,
      custodianCouple: formatCoupleName('Jay & Ana Mangussad'),
      storageLocation: 'BF Homes Parish Sacristy Cabinet',
      condition: 'Ready',
      lastCheckedDate: '2026-02-18',
    },
    {
      id: 'inv-3',
      itemName: 'Salubong Welcome Banners & Wireless Microphones',
      category: 'AV & Banners',
      quantity: 3,
      custodianCouple: formatCoupleName('Manny & Tess Bautista'),
      storageLocation: 'San Antonio Parish Storage',
      condition: 'Needs Replenishment',
      lastCheckedDate: '2026-02-10',
    },
  ],
  clearances: [
    {
      id: 'se-1',
      leaderName: formatCoupleName('Jonathan & Eden Catalla'),
      roleTitle: 'ZET Couple',
      pillarOrUnit: 'Zone Ecclesial Team',
      status: 'cleared',
      clearedDate: '2025-09-12',
      expiryDate: '2027-09-12',
      verifiedBy: formatCoupleName('Mon & Joy Evangelista'),
      notes: 'Diocesan Safe Environment seminar & Good Treatment covenant signed.',
      updatedAt: '2025-09-12T08:00:00.000Z',
    },
    {
      id: 'se-2',
      leaderName: 'Fr. Edgar Moron',
      roleTitle: 'ZET Priest / Spiritual Director',
      pillarOrUnit: 'Zone Ecclesial Team',
      status: 'cleared',
      clearedDate: '2025-10-03',
      expiryDate: '2027-10-03',
      verifiedBy: 'Diocese of Parañaque Chancery',
      notes: 'Celebret and Diocesan Safeguarding clearance active.',
      updatedAt: '2025-10-03T08:00:00.000Z',
    },
    {
      id: 'se-3',
      leaderName: formatCoupleName('Jay & Ana Mangussad'),
      roleTitle: 'Pillar 1 Coordinators',
      pillarOrUnit: 'Pillar 1 · Weekend',
      status: 'cleared',
      clearedDate: '2025-11-10',
      expiryDate: '2027-11-10',
      verifiedBy: formatCoupleName('Mon & Joy Evangelista'),
      notes: 'Weekend safeguarding orientation verified for St. Joseph Friary and Tagaytay batches.',
      updatedAt: '2025-11-10T08:00:00.000Z',
    },
    {
      id: 'se-4',
      leaderName: formatCoupleName('Paolo & Bianca Cruz'),
      roleTitle: 'Presenting Team Couple',
      pillarOrUnit: 'Pillar 2 · Presenting Teams',
      status: 'expiring_soon',
      clearedDate: '2024-06-20',
      expiryDate: '2026-06-20',
      verifiedBy: formatCoupleName('Mon & Joy Evangelista'),
      notes: 'Scheduled for Q2 refresher renewal prior to August Weekend.',
      updatedAt: '2026-02-01T08:00:00.000Z',
    },
    {
      id: 'se-5',
      leaderName: formatCoupleName('Dado & Cory Hipolito'),
      roleTitle: 'Presenting Team Couple',
      pillarOrUnit: 'Pillar 2 · Presenting Teams',
      status: 'cleared',
      clearedDate: '2025-08-15',
      expiryDate: '2027-08-15',
      verifiedBy: formatCoupleName('Mon & Joy Evangelista'),
      notes: 'Good Treatment & Care covenant verified.',
      updatedAt: '2025-08-15T08:00:00.000Z',
    },
  ],
  governanceChecks: [
    {
      id: 'gov-ra10173-1',
      category: 'ra_10173',
      title: 'Data Privacy (R.A. 10173) Split-PII & Consent Audit',
      stewardName: formatCoupleName('Mon & Joy Evangelista'),
      referenceCode: 'DPA-2026-Q1',
      status: 'compliant',
      effectiveDate: '2026-01-15',
      nextReviewDate: '2026-07-15',
      zetApprovedBy: formatCoupleName('Jonathan & Eden Catalla'),
      summary:
        'Public apply consent notice active; phone/medical PII isolated in private subcollections; 30-day receipt purge verified.',
      updatedAt: '2026-01-15T10:00:00.000Z',
    },
    {
      id: 'gov-charter-1',
      category: 'national_charter',
      title: 'WWME Philippines National Charter & Statutes Alignment',
      stewardName: formatCoupleName('Mon & Joy Evangelista'),
      referenceCode: 'NET-STAT-2026',
      status: 'compliant',
      effectiveDate: '2026-01-20',
      nextReviewDate: '2027-01-20',
      zetApprovedBy: 'Fr. Edgar Moron',
      summary:
        'Diocese of Parañaque Four-Pillar board terms, Talk 12 stewardship rules (Art. 9.3), and AO2019 fidelity aligned with NET.',
      updatedAt: '2026-01-20T11:30:00.000Z',
    },
    {
      id: 'gov-role-1',
      category: 'role_appointment',
      title: 'Pillar 4 Finance Couple — Official Mandate Renewal',
      stewardName: formatCoupleName('Bong & Maricel Navarro'),
      referenceCode: 'APT-2025-008',
      status: 'compliant',
      effectiveDate: '2025-07-01',
      nextReviewDate: '2027-06-30',
      zetApprovedBy: formatCoupleName('Jonathan & Eden Catalla'),
      summary: 'Commissioned for 2-year stewardship term over Diocesan Treasury & Weekend Audits.',
      updatedAt: '2025-07-01T09:00:00.000Z',
    },
    {
      id: 'gov-role-2',
      category: 'role_appointment',
      title: 'Pillar 1 Weekend Coordinators — Board Appointment',
      stewardName: formatCoupleName('Jay & Ana Mangussad'),
      referenceCode: 'APT-2025-004',
      status: 'compliant',
      effectiveDate: '2025-07-01',
      nextReviewDate: '2027-06-30',
      zetApprovedBy: formatCoupleName('Jonathan & Eden Catalla'),
      summary: 'Official ZET mandate overseeing Original Marriage Encounter Weekends in DOP.',
      updatedAt: '2025-07-01T09:00:00.000Z',
    },
  ],
  archives: [
    {
      id: 'arch-war-133',
      archiveKind: 'weekend_admin_report',
      title: 'Weekend Admin Report #133',
      referenceLabel: "WWME DOP Feb '26 · Batch #133",
      periodDate: '2026-02-22',
      venueOrUnit: 'Oasis of Prayer - Retreat House',
      certifiedBy: formatCoupleName('Jonathan & Eden Catalla'),
      summary:
        '14 candidate couples & 1 religious sister encountered; full AO2019 talks delivered; 100% Salubong & 4th-Night handoff to Pillar 3.',
      confirmedCouples: 14,
      graduatedCouples: 14,
      status: 'archived',
      archivedAt: '2026-02-26T10:15:00.000Z',
    },
    {
      id: 'arch-fin-2025',
      archiveKind: 'financial_certificate',
      title: 'Past Financial Year-End Certificate (FY 2025)',
      referenceLabel: 'WWME DOP Annual Treasury Audit · FY 2025',
      periodDate: '2025-12-31',
      venueOrUnit: 'Pillar 4 Finance & ZET Audit Committee',
      certifiedBy: formatCoupleName('Bong & Maricel Navarro'),
      summary:
        'All 4 Original Weekends reconciled, Scholarship Care Fund reserves verified, and zero unresolved variances for FY 2025.',
      status: 'archived',
      archivedAt: '2026-01-19T16:40:00.000Z',
    },
    {
      id: 'arch-war-132',
      archiveKind: 'weekend_admin_report',
      title: 'Weekend Admin Report #132',
      referenceLabel: "WWME DOP Nov '25 · Batch #132",
      periodDate: '2025-11-23',
      venueOrUnit: "St. Scholastica's Center of Spirituality",
      certifiedBy: formatCoupleName('Jonathan & Eden Catalla'),
      summary:
        '15 candidate couples encountered; 24/24 Prayer Vigil hours covered; 3 couples supported via Scholarship Care Fund.',
      confirmedCouples: 15,
      graduatedCouples: 15,
      status: 'archived',
      archivedAt: '2025-11-29T09:00:00.000Z',
    },
  ],
};

// ============================================================================
// LOCAL STORAGE FALLBACK MIRROR
// ============================================================================

const LOCAL_STORAGE_KEY = 'wwme_pillar4_stewardship_v1';

export function readLocalPillar4State(): Pillar4PersistedState {
  if (typeof window === 'undefined') return INITIAL_PILLAR4_STATE;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return INITIAL_PILLAR4_STATE;
    const parsed = JSON.parse(raw) as Partial<Pillar4PersistedState>;
    return {
      handoffs: Array.isArray(parsed.handoffs) && parsed.handoffs.length > 0 ? parsed.handoffs : INITIAL_PILLAR4_STATE.handoffs,
      minutes: Array.isArray(parsed.minutes) && parsed.minutes.length > 0 ? parsed.minutes : INITIAL_PILLAR4_STATE.minutes,
      claims: Array.isArray(parsed.claims) && parsed.claims.length > 0 ? parsed.claims : INITIAL_PILLAR4_STATE.claims,
      inventory: Array.isArray(parsed.inventory) && parsed.inventory.length > 0 ? parsed.inventory : INITIAL_PILLAR4_STATE.inventory,
      clearances: Array.isArray(parsed.clearances) && parsed.clearances.length > 0 ? parsed.clearances : INITIAL_PILLAR4_STATE.clearances,
      governanceChecks: Array.isArray(parsed.governanceChecks) && parsed.governanceChecks.length > 0 ? parsed.governanceChecks : INITIAL_PILLAR4_STATE.governanceChecks,
      archives: Array.isArray(parsed.archives) && parsed.archives.length > 0 ? parsed.archives : INITIAL_PILLAR4_STATE.archives,
    };
  } catch {
    return INITIAL_PILLAR4_STATE;
  }
}

export function writeLocalPillar4State(state: Pillar4PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore private mode / quota limits
  }
}

// ============================================================================
// APPEND-ONLY SHA-256 HASH-CHAINED AUDIT LOGGER
// ============================================================================

export async function appendChainedPillar4AuditLog(params: {
  existingLogs: AuditLogEntry[];
  tabName: string;
  entityType: string;
  entryId: string;
  parentRecordId?: string | null;
  action: AuditAction;
  actorLabel: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
}): Promise<{ auditEntry: AuditLogEntry; persistedToFirestore: boolean }> {
  const {
    existingLogs,
    tabName,
    entityType,
    entryId,
    parentRecordId = null,
    action,
    actorLabel,
    oldData,
    newData,
  } = params;

  const sorted = [...existingLogs].sort((a, b) => a.sequence_num - b.sequence_num);
  const lastLog = sorted[sorted.length - 1] ?? null;
  const sequenceNum = (lastLog?.sequence_num ?? 0) + 1;
  const prevHash = lastLog?.record_hash ?? 'GENESIS';
  const nowIso = new Date().toISOString();

  const recordHash = sha256Hex(
    buildAuditHashPayload({
      sequence_num: sequenceNum,
      tab_name: tabName,
      entity_type: entityType,
      entry_id: entryId,
      parent_record_id: parentRecordId,
      action,
      changed_by: actorLabel,
      changed_at: nowIso,
      old_data: oldData,
      new_data: newData,
      prev_hash: prevHash,
    })
  );

  const safeId = sanitizeFirestoreId(`audit_${Date.now()}_${sequenceNum}`, 'audit_entry');
  const auditEntry: AuditLogEntry = {
    id: safeId,
    sequence_num: sequenceNum,
    entity_type: entityType,
    tab_name: tabName,
    entry_id: entryId,
    parent_record_id: parentRecordId,
    action,
    changed_by: actorLabel,
    changed_at: nowIso,
    old_data: oldData,
    new_data: newData,
    prev_hash: prevHash,
    record_hash: recordHash,
  };

  if (!auth.currentUser?.emailVerified) {
    return { auditEntry, persistedToFirestore: false };
  }

  try {
    await setDoc(doc(db, 'auditLogs', safeId), {
      ...auditEntry,
      actorUid: auth.currentUser.uid,
      createdAt: serverTimestamp(),
    });
    return { auditEntry, persistedToFirestore: true };
  } catch (err) {
    const code = String((err as { code?: string })?.code ?? 'error');
    console.warn(`[Pillar4] appendPillar4AuditLog failed (${code}).`);
    return { auditEntry, persistedToFirestore: false };
  }
}

// ============================================================================
// REAL-TIME FIRESTORE LISTENERS & MUTATIONS (iconic-summit-9dtd0)
// Gracefully falls back when offline or unauthenticated during testing bypass.
// ============================================================================

export function subscribePillar4Collections(params: {
  canSeeFinance: boolean;
  canSeeStructure: boolean;
  onHandoffs?: (items: WeekendFinancialHandoffRecord[]) => void;
  onMinutes?: (items: SecretariatMinuteRecord[]) => void;
  onClaims?: (items: ExpenseClaimRecord[]) => void;
  onClearances?: (items: SafeEnvironmentClearanceRecord[]) => void;
  onGovernanceChecks?: (items: GovernanceComplianceRecord[]) => void;
  onAuditLogs?: (items: AuditLogEntry[]) => void;
  onArchives?: (items: InstitutionalArchiveRecord[]) => void;
  onError?: (collectionName: string, err: Error & { code?: string }) => void;
}): Unsubscribe {
  if (!auth.currentUser?.emailVerified || !params.canSeeStructure) {
    return () => {};
  }

  const unsubs: Unsubscribe[] = [];
  const handleSubError = (col: string) => (err: Error & { code?: string }) => {
    const code = String(err?.code ?? 'error');
    if (!code.toLowerCase().includes('permission-denied')) {
      console.warn(`[Pillar4] Listener paused for ${col} (${code}).`);
    }
    params.onError?.(col, err);
  };

  try {
    if (params.canSeeFinance && params.onHandoffs) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'weekendFinancialHandoffs'), orderBy('handoffDate', 'desc'), limit(40)),
          (snap) => {
            if (snap.empty) return;
            const rows = snap.docs.map((d) => ({
              ...(d.data() as WeekendFinancialHandoffRecord),
              id: d.id,
            }));
            params.onHandoffs?.(rows);
          },
          handleSubError('weekendFinancialHandoffs')
        )
      );
    }

    if (params.onMinutes) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'secretariatMinutes'), orderBy('meetingDate', 'desc'), limit(40)),
          (snap) => {
            if (snap.empty) return;
            const rows = snap.docs.map((d) => ({
              ...(d.data() as SecretariatMinuteRecord),
              id: d.id,
            }));
            params.onMinutes?.(rows);
          },
          handleSubError('secretariatMinutes')
        )
      );
    }

    if (params.onClaims) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'expenseClaims'), orderBy('submittedDate', 'desc'), limit(60)),
          (snap) => {
            if (snap.empty) return;
            const rows = snap.docs.map((d) => ({
              ...(d.data() as ExpenseClaimRecord),
              id: d.id,
            }));
            params.onClaims?.(rows);
          },
          handleSubError('expenseClaims')
        )
      );
    }

    if (params.onClearances) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'safeEnvironmentRecords'), orderBy('expiryDate', 'asc'), limit(80)),
          (snap) => {
            if (snap.empty) return;
            const rows = snap.docs.map((d) => ({
              ...(d.data() as SafeEnvironmentClearanceRecord),
              id: d.id,
            }));
            params.onClearances?.(rows);
          },
          handleSubError('safeEnvironmentRecords')
        )
      );
    }

    if (params.onGovernanceChecks) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'governanceCompliance'), orderBy('nextReviewDate', 'asc'), limit(60)),
          (snap) => {
            if (snap.empty) return;
            const rows = snap.docs.map((d) => ({
              ...(d.data() as GovernanceComplianceRecord),
              id: d.id,
            }));
            params.onGovernanceChecks?.(rows);
          },
          handleSubError('governanceCompliance')
        )
      );
    }

    if (params.onAuditLogs) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('sequence_num', 'desc'), limit(120)),
          (snap) => {
            if (snap.empty) return;
            const rows = snap.docs
              .map((d) => ({ ...(d.data() as AuditLogEntry), id: d.id }))
              .sort((a, b) => a.sequence_num - b.sequence_num);
            params.onAuditLogs?.(rows);
          },
          handleSubError('auditLogs')
        )
      );
    }

    if (params.onArchives) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'pastWeekends'), orderBy('archivedAt', 'desc'), limit(60)),
          (snap) => {
            if (snap.empty) return;
            const rows: InstitutionalArchiveRecord[] = snap.docs.map((d) => {
              const raw = d.data() as Record<string, unknown>;
              return {
                id: d.id,
                archiveKind:
                  raw.archiveKind === 'financial_certificate'
                    ? 'financial_certificate'
                    : 'weekend_admin_report',
                title: String(raw.title || raw.weekendTitle || `Weekend Admin Report (${d.id})`),
                referenceLabel: String(raw.referenceLabel || raw.weekendTitle || d.id),
                periodDate: String(raw.periodDate || raw.endDate || raw.startDate || ''),
                venueOrUnit: String(raw.venueOrUnit || raw.venueName || 'Diocese of Parañaque'),
                certifiedBy: formatCoupleName(String(raw.certifiedBy || raw.archivedBy || 'ZET')),
                summary: String(
                  raw.summary ||
                    `${Number(raw.confirmedCouples ?? 0)} couples confirmed · ${Number(raw.salubongGraduatedCouples ?? raw.graduatedCouples ?? 0)} graduated`
                ),
                confirmedCouples:
                  typeof raw.confirmedCouples === 'number' ? raw.confirmedCouples : undefined,
                graduatedCouples:
                  typeof raw.salubongGraduatedCouples === 'number'
                    ? raw.salubongGraduatedCouples
                    : typeof raw.graduatedCouples === 'number'
                      ? raw.graduatedCouples
                      : undefined,
                status: 'archived',
                archivedAt: String(raw.archivedAt || new Date().toISOString()),
              };
            });
            params.onArchives?.(rows);
          },
          handleSubError('pastWeekends')
        )
      );
    }
  } catch (err) {
    const code = String((err as { code?: string })?.code ?? 'error');
    console.warn(`[Pillar4] Failed to attach Firestore listeners (${code}).`);
  }

  return () => {
    for (const u of unsubs) {
      try {
        u();
      } catch {
        // Ignore listener teardown errors
      }
    }
  };
}

export async function savePillar4Document(
  collectionName:
    | 'weekendFinancialHandoffs'
    | 'ledgerEntries'
    | 'secretariatMinutes'
    | 'expenseClaims'
    | 'governanceCompliance'
    | 'safeEnvironmentRecords'
    | 'pastWeekends',
  docId: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  if (!auth.currentUser?.emailVerified) return false;
  try {
    const safeId = sanitizeFirestoreId(docId, 'p4_rec');
    await setDoc(
      doc(db, collectionName, safeId),
      {
        ...payload,
        id: safeId,
        updatedByUid: auth.currentUser.uid,
        updatedAtServer: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    const code = String((err as { code?: string })?.code ?? 'error');
    console.warn(`[Pillar4] savePillar4Document(${collectionName}) failed (${code}).`);
    return false;
  }
}
