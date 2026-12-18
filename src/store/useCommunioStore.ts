'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import {
  DEFAULT_WEEKEND_VENUE_ADDRESS,
  DEFAULT_WEEKEND_VENUE_NAME,
} from '@/lib/venues';
import { getTestRolePreset, type TestRolePresetId } from '@/lib/testing-roles';

const memoryStorageFallback = new Map<string, string>();
const safePortalStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(name);
    } catch {
      return memoryStorageFallback.get(name) ?? null;
    }
  },
  setItem: (name, value) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(name, value);
    } catch {
      memoryStorageFallback.set(name, value);
    }
  },
  removeItem: (name) => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(name);
    } catch {
      memoryStorageFallback.delete(name);
    }
  },
};
import type {
  BoardAccountClaim,
  BoardActionItem,
  BoardInvitation,
  BoardInviteDeliveryChannel,
  BoardMeeting,
  BoardNotificationChannel,
  BoardNotificationPreference,
  BoardNotificationRoleKey,
  BoardQualificationSnapshot,
  CandidateCouple,
  CandidatePalancaManifest,
  CandidatePipelineStage,
  CandidatePrayerCouple,
  CanonicalPillar,
  ClaimableBoardRole,
  CommunityEvent,
  CommunityProfile,
  EncounteredCouple,
  EventRoleAssignment,
  EventRsvp,
  FinanceReceiptAttachment,
  FormationCandidate,
  FormationStage,
  LibraryDocument,
  LiturgyChecklistItem,
  LoveCircle,
  MessengerTemplate,
  PaymentMethod,
  PillarApprovalSubmission,
  PillarAssignedModule,
  PillarInvitation,
  PillarSubmissionKind,
  PortalNotification,
  PotluckItem,
  PotluckType,
  PrayerVigilSlot,
  PresentingTeamManifest,
  PreTeamStatus,
  PreWeekendTask,
  PreWeekendTaskStatus,
  ProfileEntityType,
  RegFeeStatus,
  SafeguardingAuditItem,
  SafeguardingIncident,
  SalubongTask,
  ScheduleItem,
  ScheduleStatus,
  SundayCommunityRsvp,
  TeamRoleType,
  TeamWorkshoppingLog,
  TicketAssignment,
  TicketCampaign,
  UserRole,
  WeekendBatch,
  WeekendExpenseReceiptKey,
  WeekendLedgerEntry,
  WeekendSundayProgram,
  WeekendTeamAssignment,
  CandidateReferral,
  EventPhoto,
  PresenterWeekendAvailability,
  SupportedDialect,
  ZoneBoardRole,
  FinancialTeamSignOffSlot,
  WeekendFinancialReport,
  PreTeamVoteChoice,
  PresentingTeamVoterSlot,
  WeekendPreTeamDiscernmentVote,
  WeekendStagingCockpit,
  WeekendTalkReadinessItem,
  FinanceAnnualBudgetLine,
  FinanceSpecialFundingRecord,
  FinanceCheckbookSummary,
  FinanceTalk12Offering,
  FinanceComplianceFilingRecord,
  FinanceTransmissionBundleItem,
  FinanceProofPurgeStamp,
  MonthlyAccountReconciliation,
  WeekendFeeHandoffSummary,
} from '@/types/communio';
import {
  SEED_WEEKEND_FINANCIAL_REPORTS,
  computeWeekendFinancialTotals,
} from '@/lib/weekend-financial-report';
import {
  SEED_FINANCE_ANNUAL_BUDGET,
  SEED_FINANCE_CHECKBOOK,
  SEED_FINANCE_COMPLIANCE_FILINGS,
  SEED_FINANCE_SPECIAL_FUNDING,
  SEED_FINANCE_TALK12_OFFERINGS,
  SEED_FINANCE_TRANSMISSION_BUNDLE,
  SEED_MONTHLY_RECONCILIATIONS,
} from '@/lib/finance-stewardship-seed';
import {
  SEED_WEEKEND_STAGING_COCKPITS,
  createDefaultStagingCockpit,
} from '@/lib/weekend-staging';
import { getZoneBoardPortfolioMeta } from '@/lib/zone-board';
import {
  hashAccountPassword,
  resolvePortalRoleForProfile,
  verifyAccountPassword,
} from '@/lib/auth-security';
import {
  SEED_ACTION_ITEMS,
  SEED_BOARD_MEETINGS,
  SEED_CANDIDATES,
  SEED_FORMATION_PIPELINE,
  SEED_LEDGER_ENTRIES,
  SEED_LITURGY_CHECKLIST,
  SEED_LOVE_CIRCLES,
  SEED_MESSENGER_TEMPLATES,
  SEED_POTLUCK_ITEMS,
  SEED_PRAYER_VIGIL,
  SEED_SAFEGUARDING_AUDITS,
  SEED_SAFEGUARDING_INCIDENTS,
  SEED_SALUBONG_TASKS,
  SEED_SCHEDULE,
  SEED_TICKET_ASSIGNMENTS,
  SEED_TICKET_CAMPAIGNS,
  SEED_WEEKENDS,
  SEED_WEEKEND_TEAMS,
} from '@/lib/seed-data';
import {
  SEED_COMMUNITY_EVENTS,
  SEED_EVENT_ROLES,
  SEED_SUNDAY_PROGRAMS,
  SEED_SUNDAY_RSVPS,
} from '@/lib/scheduler-seed';
import {
  SEED_PRE_WEEKEND_TASKS,
} from '@/lib/pre-weekend';
import { SEED_LIBRARY_DOCUMENTS } from '@/lib/library-seed';
import type {
  CandidatePrayerMatch,
  DeeperWeekendParticipant,
  DeeperWeekendRecord,
  EcclesialLevel,
  EcclesialMandate,
  EcclesialPositionType,
  OnboardingStage,
  PastoralCareAlert,
  PostWeekendBridgingRecord,
  RookiePresentationStatus,
  RookieWeekendRecord,
  SatelliteUnit,
  SatelliteUnitStatus,
  ThreeReSession,
  WeekendAdminReport,
  WeekendFormat,
  WeekendMode,
  WeekendRosterAttendance,
  WeekendRosterEntry,
  WeekendRosterRole,
  WeekendSheetStatus,
  WeekendGraduateRecord,
  WeekendVolunteerSignup,
  PastoralCareNote,
  PrayerCoupleLoveLetterMode,
  PrayerCoupleOffer,
  SalubongRsvpRecord,
  MemberNotificationChannels,
  WeekendLogisticsOffer,
  WeekendLogisticsOfferType,
  WeekendRideNeed,
  WeekendGift,
  WeekendGiftType,
  WeekendAnonymousGiftSummary,
} from '@/types/communio';
import { formatWidowedDisplayName } from '@/lib/utils';
import {
  SEED_CANDIDATE_PRAYER_MATCHES,
  SEED_POST_WEEKEND_BRIDGING,
  SEED_ROOKIE_WEEKEND_RECORDS,
  SEED_SATELLITE_UNITS,
} from '@/lib/four-pillars-lifecycle-seed';
import {
  SEED_ECCLESIAL_MANDATES,
  isMandateCurrentlyActive,
} from '@/lib/leadership-seed';
import { SEED_WEEKEND_ADMIN_REPORTS } from '@/lib/admin-report-seed';
import { WEEKEND_MODE_META, generateModeSchedule } from '@/lib/weekend-modes';
import {
  CLEAN_SLATE_COMMUNITY_PROFILES,
  generateClaimToken,
} from '@/lib/profiles-seed';
import { MASTER_DIRECTORY_WEEKEND_ROSTERS } from '@/lib/master-directory-seed';
import { sanitizeProfileForPublic } from '@/lib/profile-privacy';
import { isCloudSyncActive } from '@/lib/cloud-sync-bridge';
import { signOut as firebaseSignOut } from 'firebase/auth';
import { auth as firebaseAuth } from '@/lib/firebase';

function addMinutesToTime(hhmm: string, deltaMinutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = (((h * 60 + m + deltaMinutes) % 1440) + 1440) % 1440;
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

import { getSwitchableRolesForAuthenticatedRole } from '@/lib/rbac';
import {
  doesNameMatchProfile,
  formatWeekendName,
  normalizeMemberNameKey,
} from '@/lib/utils';
import {
  computeAuditRecordHash,
  type AuditAction,
  type AuditLogEntry,
} from '@/lib/audit-chain';

const SEED_WEEKEND_ROSTERS: WeekendRosterEntry[] = [
  ...MASTER_DIRECTORY_WEEKEND_ROSTERS,
  {
    rosterId: 'ros-feb27-1',
    weekendId: 'wknd-feb-27',
    participantType: 'Couple',
    participantId: 'cp-master-zet',
    participantName: 'Jonathan❤️Eden',
    role: 'Head Couple',
    attendanceStatus: 'Confirmed',
    updatedAt: '2026-11-30T08:00:00+08:00',
  },
  {
    rosterId: 'ros-feb27-2',
    weekendId: 'wknd-feb-27',
    participantType: 'Priest',
    participantId: 'cp-zet-priest',
    participantName: 'Fr. Edgar Moron',
    role: 'Team Priest',
    attendanceStatus: 'Confirmed',
    updatedAt: '2026-11-30T08:00:00+08:00',
  },
  {
    rosterId: 'ros-mar19-1',
    weekendId: 'wknd-mar-19',
    participantType: 'Couple',
    participantId: 'cp-master-zet',
    participantName: 'Jonathan❤️Eden',
    role: 'Weekender',
    attendanceStatus: 'Attended',
    updatedAt: '2019-03-17T18:00:00+08:00',
  },
];

function createNextAuditEntry(
  existingLogs: AuditLogEntry[],
  actor: string,
  params: {
    entity_type: string;
    tab_name?: string;
    entry_id: string;
    parent_record_id?: string | null;
    action: AuditAction;
    old_data: Record<string, unknown> | null;
    new_data: Record<string, unknown> | null;
  }
): AuditLogEntry {
  const lastLog = existingLogs[existingLogs.length - 1];
  const sequence_num = lastLog ? lastLog.sequence_num + 1 : 1;
  const prev_hash = lastLog ? lastLog.record_hash : 'GENESIS';
  const changed_at = new Date().toISOString();
  const tab_name = params.tab_name ?? params.entity_type;
  const parent_record_id = params.parent_record_id ?? null;
  const old_data = params.action === 'CREATE' ? null : params.old_data;
  const new_data = params.action === 'DELETE' ? null : params.new_data;
  const record_hash = computeAuditRecordHash({
    sequence_num,
    tab_name,
    entity_type: params.entity_type,
    entry_id: params.entry_id,
    parent_record_id,
    action: params.action,
    changed_by: actor,
    changed_at,
    old_data,
    new_data,
    prev_hash,
  });

  const entry: AuditLogEntry = {
    id: `audit-${sequence_num}-${Date.now()}`,
    sequence_num,
    entity_type: params.entity_type,
    tab_name,
    entry_id: params.entry_id,
    parent_record_id,
    action: params.action,
    changed_by: actor,
    changed_at,
    old_data,
    new_data,
    prev_hash,
    record_hash,
  };

  if (typeof window !== 'undefined') {
    fetch('/api/audit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
    }).catch(() => {
      // Offline PWA mode: hash-chained record remains persisted locally
    });
  }

  return entry;
}

interface CommunioState {
  authenticatedRole: UserRole;
  activeRole: UserRole;
  testRolePresetId: TestRolePresetId | null;
  setActiveRole: (role: UserRole) => void;
  resetActiveRoleToAuthenticated: () => void;
  applyTestRolePreset: (presetId: TestRolePresetId) => void;

  // Append-Only Tamper-Evident Cryptographic Audit Log (INSERT & SELECT only)
  auditLogs: AuditLogEntry[];

  // Weekend Lifecycle (Pre-, On-Site, Post-)
  weekends: WeekendBatch[];
  activeWeekendId: string;
  setActiveWeekendId: (id: string) => void;
  updateWeekendClassPhoto: (weekendId: string, classPhotoUrl: string) => void;
  updateWeekendStatus: (weekendId: string, status: WeekendBatch['status']) => void;
  purgeWeekendEphemeralContacts: (weekendId: string) => {
    purgedCandidates: number;
    purgedProfiles: number;
  };
  sanitizeLegacyPiiRecords: () => {
    sanitizedCount: number;
    phonesRemoved: number;
    addressesRemoved: number;
  };
  addHistoricalCompletedWeekend: (payload: {
    batchNumber: number;
    startDate: string;
    endDate: string;
    venueName: string;
    venueAddress?: string;
    theme?: string;
    classPhotoUrl?: string;
    presentingTeam?: Partial<Record<TeamRoleType, string>>;
    participants?: Array<{
      entityType: ProfileEntityType;
      displayName: string;
      homeParish?: string;
    }>;
  }) => string;
  weekendTeams: WeekendTeamAssignment[];
  updateTeamAssignment: (weekendId: string, roleType: TeamRoleType, coupleOrPriestName: string, contactPhone: string) => void;
  reassignTeamAssignment: (
    assignmentId: string,
    patch: {
      weekendId?: string;
      roleType?: TeamRoleType;
      coupleOrPriestName?: string;
      contactPhone?: string;
    }
  ) => void;
  removeTeamAssignmentById: (assignmentId: string) => void;
  candidates: CandidateCouple[];
  deletedRegistrationTombstones: string[];
  addDeletedRegistrationTombstones: (keys: string[]) => void;
  setDeletedRegistrationTombstones: (keys: string[]) => void;
  addCandidate: (candidate: Omit<CandidateCouple, 'id'>) => void;
  removeCandidate: (
    weekendId: string,
    candidateId: string,
    normalizedNameKey?: string,
    options?: { reason?: string; tombstoneKeys?: string[] }
  ) => void;
  updateCandidatePayment: (id: string, status: RegFeeStatus, amountPaid: number) => void;
  toggleCandidatePalanca: (id: string) => void;
  updateCandidateRoom: (id: string, roomNumber: string) => void;
  updateCandidatePipelineStage: (id: string, stage: CandidatePipelineStage) => void;
  toggleCandidateCheckIn: (id: string, field: 'checkedIn' | 'nametagIssued' | 'roomKeyIssued') => void;
  graduateCandidateToDirectory: (candidateId: string, loveCircleId: string) => void;

  scheduleItems: ScheduleItem[];
  updateScheduleStatus: (id: string, status: ScheduleStatus) => void;
  shiftScheduleTimes: (weekendId: string, dayNumber: 1 | 2 | 3, deltaMinutes: number) => void;

  prayerVigilSlots: PrayerVigilSlot[];
  addPrayerVigilSlot: (slot: Omit<PrayerVigilSlot, 'id'>) => void;
  assignPrayerVigilSlot: (id: string, volunteerCouple: string, parishOrCircle: string) => void;
  dispatchVigilReminder: (id: string) => void;

  liturgyChecklist: LiturgyChecklistItem[];
  toggleLiturgyChecklist: (id: string) => void;

  salubongTasks: SalubongTask[];
  toggleSalubongTask: (id: string) => void;

  // Continuity
  loveCircles: LoveCircle[];
  encounteredCouples: EncounteredCouple[];
  addEncounteredCouple: (couple: Omit<EncounteredCouple, 'id'>) => void;
  formationPipeline: FormationCandidate[];
  updateFormationStage: (id: string, stage: FormationStage) => void;
  toggleFormationChecklist: (id: string, field: 'ao2019ManuscriptApproved' | 'talkOutlineVerified' | 'priestTheologyReview') => void;

  // Finance
  ledgerEntries: WeekendLedgerEntry[];
  addLedgerEntry: (entry: Omit<WeekendLedgerEntry, 'id'>) => WeekendLedgerEntry;
  updateLedgerEntry: (id: string, patch: Partial<Omit<WeekendLedgerEntry, 'id'>>) => void;
  voidLedgerEntry: (id: string, voidReason: string, voidedByName?: string) => void;
  financeAnnualBudget: FinanceAnnualBudgetLine[];
  updateFinanceBudgetLine: (
    id: string,
    patch: Partial<Pick<FinanceAnnualBudgetLine, 'allocatedPhp' | 'actualSpentPhp' | 'notes'>>
  ) => void;
  financeSpecialFunding: FinanceSpecialFundingRecord[];
  addFinanceSpecialFunding: (
    record: Omit<FinanceSpecialFundingRecord, 'id' | 'updatedAt'>
  ) => void;
  updateFinanceSpecialFunding: (
    id: string,
    patch: Partial<Omit<FinanceSpecialFundingRecord, 'id' | 'updatedAt'>>
  ) => void;
  financeCheckbook: FinanceCheckbookSummary;
  updateFinanceCheckbook: (patch: Partial<FinanceCheckbookSummary>) => void;
  monthlyReconciliations: MonthlyAccountReconciliation[];
  recordMonthlyReconciliation: (
    payload: Omit<MonthlyAccountReconciliation, 'id' | 'reconciledAt'>
  ) => MonthlyAccountReconciliation;
  purgeLedgerEntryProofs: (
    entryIds: string[],
    purgedByName: string,
    purgedByRole: string,
    reason?: string
  ) => { purgedEntries: number; purgedFiles: number };
  purgeAuditedReportProofs: (
    reportId: string,
    purgedByName: string,
    purgedByRole: string,
    reason?: string
  ) => { purgedFiles: number };
  purgeMonthlyReconciliationProofs: (
    reconciliationIds: string[],
    purgedByName: string,
    purgedByRole: string,
    reason?: string
  ) => { purgedRecords: number; purgedFiles: number };
  weekendFeeHandoffSummaries: Record<string, WeekendFeeHandoffSummary>;
  upsertWeekendFeeHandoffSummary: (summary: WeekendFeeHandoffSummary) => void;
  financeTalk12Offerings: FinanceTalk12Offering[];
  addFinanceTalk12Offering: (
    offering: Omit<FinanceTalk12Offering, 'id' | 'recordedAt' | 'updatedAt'>
  ) => void;
  toggleFinanceTalk12Status: (id: string) => void;
  financeComplianceFilings: FinanceComplianceFilingRecord[];
  cycleFinanceComplianceStatus: (id: string) => void;
  addFinanceComplianceFiling: (
    filing: Omit<FinanceComplianceFilingRecord, 'id' | 'updatedAt'>
  ) => void;
  financeTransmissionBundle: FinanceTransmissionBundleItem[];
  toggleFinanceTransmissionItem: (id: string, verifierName: string) => void;
  ticketCampaigns: TicketCampaign[];
  ticketAssignments: TicketAssignment[];
  addTicketAssignment: (assignment: Omit<TicketAssignment, 'id' | 'updatedAt'>) => void;
  recordTicketPayment: (
    id: string,
    payload: {
      amountPaid: number;
      paymentMethod: PaymentMethod;
      paymentReference: string;
      proofFileName?: string;
      settled: boolean;
    }
  ) => void;

  // Secretariat
  boardMeetings: BoardMeeting[];
  updateBoardMeeting: (id: string, patch: Partial<Omit<BoardMeeting, 'id'>>) => void;
  actionItems: BoardActionItem[];
  toggleActionItem: (id: string) => void;
  addActionItem: (item: Omit<BoardActionItem, 'id'>) => void;
  potluckItems: PotluckItem[];
  addPotluckItem: (item: { meetingId: string; coupleName: string; itemDescription: string; itemType: PotluckType }) => void;
  removePotluckItem: (id: string) => void;
  provisionDriveFolder: (weekendId: string, folderPath: string, folderId: string) => void;

  // Messenger
  messengerTemplates: MessengerTemplate[];

  // Safeguarding
  safeguardingAudits: SafeguardingAuditItem[];
  toggleAuditCompliance: (id: string, verifierName: string) => void;
  safeguardingIncidents: SafeguardingIncident[];
  addSafeguardingIncident: (incident: Omit<SafeguardingIncident, 'id'>) => void;

  // Community & Diocesan Annual Scheduler
  communityEvents: CommunityEvent[];
  addCommunityEvent: (event: Omit<CommunityEvent, 'id'>) => void;
  updateCommunityEvent: (id: string, patch: Partial<Omit<CommunityEvent, 'id'>>) => void;
  deleteCommunityEvent: (id: string) => void;
  eventRsvps: EventRsvp[];
  upsertEventRsvp: (rsvp: Omit<EventRsvp, 'id'>) => void;
  eventRoleAssignments: EventRoleAssignment[];
  addEventRoleAssignment: (role: Omit<EventRoleAssignment, 'id'>) => void;

  // Sunday Twin-Event Engine (Pre-Salubong Enrichment + Grand Salubong)
  sundayPrograms: WeekendSundayProgram[];
  sundayCommunityRsvps: SundayCommunityRsvp[];
  upsertSundayProgram: (program: Omit<WeekendSundayProgram, 'id' | 'updatedAt'>) => void;
  ensureSundayTwinEventsForWeekend: (weekendId: string) => void;
  addSundayCommunityRsvp: (rsvp: Omit<SundayCommunityRsvp, 'id' | 'createdAt'>) => void;
  deleteSundayCommunityRsvp: (id: string) => void;

  // NET, ZET & Pillar Leadership Mandates & Historical/Pioneer Tenure Registry
  ecclesialMandates: EcclesialMandate[];
  addEcclesialMandate: (mandate: Omit<EcclesialMandate, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateEcclesialMandate: (
    id: string,
    patch: Partial<Omit<EcclesialMandate, 'id' | 'createdAt'>>
  ) => void;
  deleteEcclesialMandate: (id: string) => void;
  recordHistoricalLeader: (payload: {
    displayName: string;
    entityType: ProfileEntityType;
    homeParish: string;
    encounteredYear?: string;
    level: EcclesialLevel;
    position: EcclesialPositionType;
    zoneName: string;
    termLabel: string;
    startDate: string;
    endDate?: string;
    isPioneer: boolean;
    isInMemoriam: boolean;
    historicalNotes?: string;
  }) => string;
  bulkImportEcclesialMandates: (
    rows: Array<{
      displayName: string;
      entityType: ProfileEntityType;
      homeParish?: string;
      level: EcclesialLevel;
      position: EcclesialPositionType;
      zoneName: string;
      termLabel: string;
      startDate: string;
      endDate?: string;
      isPioneer: boolean;
      isInMemoriam: boolean;
      historicalNotes?: string;
    }>
  ) => number;

  // Connected Google Sheet Weekends & Weekend_Rosters Engine
  weekendRosters: WeekendRosterEntry[];
  createManagedWeekend: (payload: {
    title: string;
    format: WeekendFormat;
    startDate: string;
    endDate: string;
    venueName: string;
    venueAddress: string;
    sheetStatus: WeekendSheetStatus;
    notes?: string;
  }) => string;
  updateManagedWeekend: (
    weekendId: string,
    patch: Partial<{
      title: string;
      format: WeekendFormat;
      startDate: string;
      endDate: string;
      venueName: string;
      venueAddress: string;
      sheetStatus: WeekendSheetStatus;
      notes: string;
    }>
  ) => void;
  deleteManagedWeekend: (weekendId: string) => void;
  deletedWeekendIds: string[];
  deletedProfileIds: string[];
  createMultiModeWeekend: (payload: {
    mode: WeekendMode;
    startDate: string;
    endDate: string;
    venueName: string;
    venueAddress: string;
    roomCount?: number;
    parkingCapacity?: string;
    curfewTime?: string;
    extendedDialogueMinutes?: 75 | 90;
    virtualMeetingUrl?: string;
    virtualMeetingId?: string;
    virtualPasscode?: string;
    techHostCouple?: string;
    sessionDates?: ThreeReSession[];
    notes?: string;
  }) => string;
  updateWeekendModeConfig: (
    weekendId: string,
    patch: Partial<
      Pick<
        WeekendBatch,
        | 'mode'
        | 'extendedDialogueMinutes'
        | 'virtualMeetingUrl'
        | 'virtualMeetingId'
        | 'virtualPasscode'
        | 'techHostCouple'
        | 'curfewTime'
        | 'parkingCapacity'
        | 'roomCount'
        | 'sessionDates'
      >
    >
  ) => void;
  assignWeekendRosterMember: (payload: {
    weekendId: string;
    participantType: 'Couple' | 'Priest';
    participantId: string;
    participantName: string;
    role: WeekendRosterRole;
    attendanceStatus: WeekendRosterAttendance;
  }) => void;
  updateWeekendRosterMember: (
    rosterId: string,
    patch: Partial<
      Pick<
        WeekendRosterEntry,
        'role' | 'attendanceStatus' | 'participantName' | 'participantId' | 'participantType'
      >
    >
  ) => void;
  removeWeekendRosterMember: (rosterId: string) => void;

  // Weekend Admin Report Maker, Concurrence & ZET / Pillar 1 Approval
  weekendAdminReports: WeekendAdminReport[];
  saveWeekendAdminReport: (
    report: Omit<WeekendAdminReport, 'id' | 'updatedAt'> & { id?: string }
  ) => string;
  submitWeekendAdminReportForConcurrence: (reportId: string) => void;
  recordPresentingCoupleConcurrence: (
    reportId: string,
    slot: 'set_1' | 'set_2' | 'set_3',
    note?: string
  ) => void;
  suggestAdminReportRevision: (
    reportId: string,
    payload: {
      authorSlot: 'set_1' | 'set_2' | 'set_3' | 'team_priest';
      authorName: string;
      section: string;
      suggestion: string;
    }
  ) => void;
  resolveAdminReportRevision: (
    reportId: string,
    revisionId: string,
    adminResponse: string
  ) => void;
  approveWeekendAdminReport: (
    reportId: string,
    approverName: string,
    approverRole: 'ZET' | 'Pillar 1: The Weekend',
    remarks?: string
  ) => boolean;

  // Weekend Financial Report & Diocesan Collation Engine (Migration 024)
  weekendFinancialReports: WeekendFinancialReport[];
  saveWeekendFinancialReport: (
    report: Omit<WeekendFinancialReport, 'createdAt' | 'updatedAt'> & {
      createdAt?: string;
      updatedAt?: string;
    }
  ) => string;
  toggleFinancialTeamSignOff: (
    reportId: string,
    slot: FinancialTeamSignOffSlot,
    signerName: string
  ) => void;
  submitWeekendFinancialReport: (
    reportId: string,
    submittedByName: string
  ) => { ok: boolean; error?: string };
  auditWeekendFinancialReport: (
    reportId: string,
    decision: 'approve' | 'return',
    auditorName: string,
    auditorProfileId: string,
    notes: string
  ) => { ok: boolean; error?: string };
  toggleFinancialCheckCleared: (reportId: string, checkId: string) => void;
  toggleFinancialPledgeFulfilled: (reportId: string, pledgeId: string) => void;
  attachReportExpenseReceipt: (
    reportId: string,
    expenseKey: WeekendExpenseReceiptKey,
    attachment: FinanceReceiptAttachment
  ) => void;
  removeReportExpenseReceipt: (
    reportId: string,
    expenseKey: WeekendExpenseReceiptKey,
    attachmentId: string
  ) => void;
  attachReportCheckReceipt: (
    reportId: string,
    checkId: string,
    attachment: FinanceReceiptAttachment
  ) => void;
  removeReportCheckReceipt: (
    reportId: string,
    checkId: string,
    attachmentId: string
  ) => void;
  attachReportPledgeReceipt: (
    reportId: string,
    pledgeId: string,
    attachment: FinanceReceiptAttachment
  ) => void;
  removeReportPledgeReceipt: (
    reportId: string,
    pledgeId: string,
    attachmentId: string
  ) => void;

  // Weekend Staging Sub-Portal & T-60 Collaborative Command Center (Migration 025)
  weekendStagingCockpits: WeekendStagingCockpit[];
  weekendPreTeamDiscernments: WeekendPreTeamDiscernmentVote[];
  ensureWeekendStagingCockpit: (weekendId: string) => void;
  updateWeekendStagingCockpit: (
    weekendId: string,
    patch: Partial<
      Pick<
        WeekendStagingCockpit,
        | 'currentPhase'
        | 'teamOrientationDate'
        | 'teamOrientationVenue'
        | 'teamOrientationCompleted'
        | 'teamBuildingDate'
        | 'teamBuildingHost'
        | 'teamBuildingCompleted'
        | 'paraphernaliaKitVerified'
        | 'liturgyKitVerified'
      >
    >
  ) => void;
  updateStagingTalkReadiness: (
    weekendId: string,
    talkNumber: number,
    patch: Partial<
      Pick<
        WeekendTalkReadinessItem,
        | 'presenterName'
        | 'workshopperCoupleName'
        | 'status'
        | 'certifiedByWorkshopper'
        | 'certifiedAt'
        | 'notes'
      >
    >
  ) => void;
  toggleStagingKitItem: (
    weekendId: string,
    itemId: string,
    verifierName: string
  ) => void;
  setStagingScriptsLockedByZet: (
    weekendId: string,
    approverName: string,
    locked: boolean
  ) => void;
  setStagingZetFinalFlightApproved: (
    weekendId: string,
    approverName: string,
    approved: boolean
  ) => void;
  castPreTeamDiscernmentVote: (payload: {
    weekendId: string;
    candidateId: string;
    voterSlot: PresentingTeamVoterSlot;
    voterProfileId?: string;
    voterName: string;
    vote: PreTeamVoteChoice;
    pastoralComments?: string;
  }) => void;

  // Canonical Four Pillars Lifecycle Extensions (Migration 016)
  rookieWeekendRecords: RookieWeekendRecord[];
  addRookieWeekendRecord: (
    payload: Omit<RookieWeekendRecord, 'id' | 'updatedAt'>
  ) => { ok: boolean; error?: string };
  updateRookieWeekendRecord: (
    id: string,
    patch: Partial<Omit<RookieWeekendRecord, 'id'>>
  ) => { ok: boolean; error?: string };

  candidatePrayerMatches: CandidatePrayerMatch[];
  upsertCandidatePrayerMatch: (payload: {
    weekendId: string;
    candidateId: string;
    prayerProfileId?: string;
    prayerCoupleDisplayName: string;
  }) => void;
  toggleCandidatePrayerMatchFlag: (
    candidateId: string,
    field: 'palancaLetterReceived' | 'confirmedAttendingSalubong'
  ) => void;
  updateWeekendAnonymousOffering: (weekendId: string, amount: number) => void;

  postWeekendBridging: PostWeekendBridgingRecord[];
  upsertPostWeekendBridging: (
    payload: Omit<PostWeekendBridgingRecord, 'id' | 'updatedAt'> & { id?: string }
  ) => void;
  advanceBridgingStage: (
    id: string,
    nextStage: OnboardingStage,
    extra?: { assignedLoveCircleId?: string; reunionDate?: string; isBabyDj?: boolean }
  ) => void;
  toggleLoveCircleBabyDj: (loveCircleId: string) => void;
  addLoveCircle: (circle: Omit<LoveCircle, 'id'> & { id?: string }) => void;
  updateLoveCircle: (
    loveCircleId: string,
    patch: Partial<
      Pick<
        LoveCircle,
        | 'name'
        | 'parishCluster'
        | 'vicariate'
        | 'leaderCouple'
        | 'hostCoupleProfileId'
        | 'hostCoupleUid'
        | 'meetingCadence'
        | 'nextGatheringDate'
        | 'currentLcdjTopic'
        | 'memberCount'
        | 'memberProfileIds'
        | 'lastAttendanceMap'
        | 'isBabyDialogueJourney'
        | 'companionCouple'
      >
    >
  ) => void;
  weekendGraduates: WeekendGraduateRecord[];
  upsertWeekendGraduate: (
    record: Omit<WeekendGraduateRecord, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      createdAt?: string;
    }
  ) => void;
  deleteWeekendGraduate: (id: string) => void;
  weekendVolunteerSignups: WeekendVolunteerSignup[];
  upsertWeekendVolunteerSignup: (
    signup: Omit<WeekendVolunteerSignup, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      createdAt?: string;
    }
  ) => void;
  deleteWeekendVolunteerSignup: (id: string) => void;
  pastoralCareNotes: PastoralCareNote[];
  upsertPastoralCareNote: (
    note: Omit<PastoralCareNote, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      createdAt?: string;
    }
  ) => void;
  deletePastoralCareNote: (id: string) => void;
  milestonePalancaNotes: Array<{
    id: string;
    profileId: string;
    authorName: string;
    message: string;
    createdAt: string;
  }>;
  addMilestonePalancaNote: (payload: {
    profileId: string;
    authorName: string;
    message: string;
  }) => void;

  // Universal "Sustain the Next Weekend" State & Actions
  prayerCoupleOffers: PrayerCoupleOffer[];
  salubongRsvps: SalubongRsvpRecord[];
  memberNotificationChannels: MemberNotificationChannels;
  setMemberNotificationChannel: (
    channel: keyof MemberNotificationChannels,
    enabled: boolean
  ) => void;
  togglePrayerVigilHour: (payload: {
    weekendId: string;
    slotHour: string;
    dayLabel: 'Friday Night' | 'Saturday' | 'Sunday';
    timeSlot: string;
    profileId: string;
    userUid?: string;
    displayName: string;
    parishOrCircle?: string;
  }) => { reserved: boolean; slotDocId: string };
  upsertPrayerCoupleOffer: (payload: {
    id?: string;
    weekendId: string;
    userUid?: string;
    prayerProfileId: string;
    prayerCoupleName: string;
    canAttendSalubong: boolean;
  }) => PrayerCoupleOffer;
  deletePrayerCoupleOffer: (offerId: string) => void;
  matchPrayerCoupleOffer: (
    offerId: string,
    candidateId: string,
    matchedCandidateFirstNames: string
  ) => void;
  clearCandidatePrayerMatch: (weekendId: string, candidateId: string) => void;
  submitPrayerCoupleLoveLetter: (
    offerId: string,
    mode: PrayerCoupleLoveLetterMode,
    loveLetterText?: string
  ) => void;
  togglePrayerCoupleWelcomeCall: (offerId: string, done: boolean) => void;
  toggleSalubongRsvp: (payload: {
    weekendId: string;
    userUid?: string;
    profileId: string;
    displayName: string;
    isPrayerCouple?: boolean;
    attending?: boolean;
    headcount?: number;
    loveCircleName?: string;
  }) => SalubongRsvpRecord;
  weekendLogisticsOffers: WeekendLogisticsOffer[];
  weekendRideNeeds: WeekendRideNeed[];
  weekendGifts: WeekendGift[];
  weekendAnonymousGiftSummaries: WeekendAnonymousGiftSummary[];
  upsertLogisticsOffer: (payload: {
    id?: string;
    weekendId: string;
    userUid?: string;
    profileId: string;
    displayName: string;
    generalArea: string;
    offerType: WeekendLogisticsOfferType;
    seats: number;
    notes?: string;
  }) => WeekendLogisticsOffer;
  deleteLogisticsOffer: (offerId: string) => void;
  matchLogisticsOffer: (offerId: string, candidateId: string, rideNeedId?: string) => void;
  createWeekendGift: (payload: {
    weekendId: string;
    userUid?: string;
    giftType: WeekendGiftType;
    amountOrScope: string;
    estimatedAmountPhp?: number;
    isAnonymous: boolean;
    donorProfileId: string;
    donorDisplayName: string;
    notes?: string;
    proofAttachment?: FinanceReceiptAttachment;
  }) => WeekendGift;
  confirmWeekendGift: (giftId: string) => WeekendAnonymousGiftSummary | null;
  deleteWeekendGift: (giftId: string) => void;

  satelliteUnits: SatelliteUnit[];
  addSatelliteUnit: (
    payload: Omit<SatelliteUnit, 'id' | 'createdAt'>
  ) => void;
  updateSatelliteUnitStatus: (id: string, status: SatelliteUnitStatus) => void;

  // Widow & Widower Life Cycle & Memorial Continuity (Migration 017)
  pastoralCareAlerts: PastoralCareAlert[];
  reportSpousalPassing: (
    profileId: string,
    payload: {
      deceasedPartner: 'husband' | 'wife';
      dateOfPassing?: string;
      memorialNotes?: string;
      survivingSpousePhone?: string;
      survivingSpouseEmail?: string;
    }
  ) => { ok: boolean; formattedName?: string };
  addPastoralCareAlert: (
    alert: Omit<PastoralCareAlert, 'id' | 'createdAt' | 'isResolved'>
  ) => void;
  updatePastoralCareAlert: (
    alertId: string,
    patch: Partial<Omit<PastoralCareAlert, 'id' | 'createdAt'>>
  ) => void;
  resolvePastoralCareAlert: (alertId: string) => void;

  // National Deeper Weekend Registry & Pre-Team Formation Gateway (Migration 018)
  deeperWeekends: DeeperWeekendRecord[];
  deeperWeekendParticipants: DeeperWeekendParticipant[];
  createDeeperWeekend: (
    payload: Omit<
      DeeperWeekendRecord,
      'id' | 'tier' | 'totalCandidateCouples' | 'totalCandidatePriests' | 'createdAt' | 'updatedAt'
    >
  ) => string;
  addDeeperWeekendParticipant: (
    payload: Omit<DeeperWeekendParticipant, 'id' | 'attendanceStatus' | 'createdAt'>
  ) => void;
  updateDeeperParticipantChecklist: (
    participantId: string,
    patch: Partial<
      Pick<
        DeeperWeekendParticipant,
        'discernmentVerified' | 'kickoff1Attended' | 'kickoff2Attended' | 'endorsedByZet' | 'assignedWorkshopperCouple'
      >
    >
  ) => void;
  commissionDeeperParticipant: (
    participantId: string,
    assignedWorkshopperCouple?: string
  ) => void;

  // Pre-Weekend Orchestration Engine
  preWeekendTasks: PreWeekendTask[];
  updatePreWeekendTaskStatus: (id: string, status: PreWeekendTaskStatus) => void;
  addPreWeekendTask: (task: Omit<PreWeekendTask, 'id'>) => void;
  palancaManifests: CandidatePalancaManifest[];
  togglePalancaManifestFlag: (
    candidateId: string,
    field: 'sponsorLetterReceived' | 'prayerCoupleLetterReceived' | 'lettersBundledAndVerified'
  ) => void;
  updateFamilyLettersCount: (candidateId: string, count: number) => void;
  prayerCouplePairings: CandidatePrayerCouple[];
  togglePrayerGuidelinesSent: (candidateId: string) => void;

  // Outline & Mentality Document Library
  libraryDocuments: LibraryDocument[];
  addLibraryDocument: (doc: Omit<LibraryDocument, 'id' | 'updatedAt'>) => void;
  updateLibraryDocument: (id: string, patch: Partial<Omit<LibraryDocument, 'id'>>) => void;
  deleteLibraryDocument: (id: string) => void;

  // Auth Session & First-Time ZET Onboarding
  isAuthenticated: boolean;
  authEmail: string;
  isProfileCompleted: boolean;
  registeredAccounts: Array<{
    email: string;
    password: string;
    profileId: string;
    role: UserRole;
  }>;
  setAuthenticatedSession: (payload: {
    email: string;
    role: UserRole;
    profileId: string | null;
  }) => void;
  verifyLocalRegisteredAccount: (
    email: string,
    password: string
  ) => { found: boolean; ok: boolean; error?: string; role?: UserRole };
  logout: () => void;
  completeFirstTimeZetSetup: (patch: Partial<Omit<CommunityProfile, 'id'>>) => void;

  // Conjugal & Clergy/Religious Profiles + "Claim Your Entry" + Registration Vetting
  communityProfiles: CommunityProfile[];
  eventPhotos: EventPhoto[];
  addEventPhoto: (photo: Omit<EventPhoto, 'id' | 'uploadedAt'>) => string;
  updateEventPhoto: (id: string, patch: Partial<Omit<EventPhoto, 'id' | 'path' | 'uploadedAt'>>) => void;
  deleteEventPhoto: (id: string) => void;
  setProfilePhotoPath: (profileId: string, photoPath: string | undefined) => void;
  presenterAvailabilities: PresenterWeekendAvailability[];
  submitPresenterAvailability: (
    entry: Omit<PresenterWeekendAvailability, 'id' | 'status' | 'createdAt'>
  ) => string;
  candidateReferrals: CandidateReferral[];
  submitCandidateReferral: (
    entry: Omit<CandidateReferral, 'id' | 'status' | 'createdAt'>
  ) => string;
  updateCandidateReferral: (
    id: string,
    patch: Partial<Omit<CandidateReferral, 'id' | 'createdAt'>>
  ) => void;
  activeDialect: SupportedDialect;
  setActiveDialect: (dialect: SupportedDialect) => void;
  claimedProfileId: string | null;
  setClaimedProfileId: (id: string | null) => void;
  addCommunityProfile: (profile: Omit<CommunityProfile, 'id' | 'updatedAt'>) => void;
  mergeSheetCommunityProfiles: (
    incoming: Array<Partial<CommunityProfile> & { id: string; entityType: 'couple' | 'clergy_religious'; displayName: string }>
  ) => { addedCount: number; updatedCount: number; touchedProfiles: CommunityProfile[] };
  updateCommunityProfile: (id: string, patch: Partial<Omit<CommunityProfile, 'id'>>) => void;
  eraseProfileContactField: (
    profileId: string,
    field: 'husbandPhone' | 'wifePhone' | 'clergyPhone' | 'homeAddress'
  ) => void;
  deleteCommunityProfile: (id: string) => void;
  generateProfileClaimToken: (id: string) => string;
  claimCommunityProfile: (id: string, userId?: string, inviteId?: string) => void;
  unlinkClaimedProfile: (id: string) => void;
  registerNewMember: (
    profile: Omit<CommunityProfile, 'id' | 'updatedAt' | 'approvalStatus'>,
    credentials: { email: string; password: string }
  ) => { ok: boolean; profileId?: string; error?: string };
  claimAndRegisterExistingProfile: (
    profileId: string,
    credentials: { email: string; password: string }
  ) => { ok: boolean; error?: string };
  approvePendingProfile: (id: string) => void;
  rejectPendingProfile: (id: string) => void;

  // ZET Governance: Board/Pillar Account Claims & Pillar Submission Approvals
  boardAccountClaims: BoardAccountClaim[];
  submitBoardAccountClaim: (payload: {
    applicantName: string;
    email: string;
    homeParish: string;
    claimedRole: ClaimableBoardRole;
    justification: string;
  }) => void;
  reviewBoardAccountClaim: (
    id: string,
    decision: 'approved' | 'rejected',
    reviewNotes: string,
    reviewedBy: string
  ) => void;

  pillarSubmissions: PillarApprovalSubmission[];
  submitPillarProposal: (payload: {
    module: PillarAssignedModule;
    pillarRole: UserRole;
    submittedByName: string;
    kind: PillarSubmissionKind;
    title: string;
    details: string;
    targetRecordLabel?: string;
    targetProfileId?: string;
    proposedProfilePatch?: Partial<Omit<CommunityProfile, 'id'>>;
    approverRole?: 'pillar_community' | 'zet_or_continuity';
    requesterEmail?: string;
  }) => void;
  reviewPillarSubmission: (
    id: string,
    decision: 'approved' | 'rejected',
    reviewNotes: string,
    reviewedBy: string
  ) => void;

  // ZET Pillar Email Invitations & Account Onboarding
  pillarInvitations: PillarInvitation[];
  addPillarInvitation: (invitation: PillarInvitation) => void;
  revokePillarInvitation: (id: string) => void;
  acceptPillarInvitation: (payload: {
    token: string;
    email: string;
    password: string;
    displayName: string;
    homeParish: string;
    entityType: ProfileEntityType;
    assignedRole: CanonicalPillar;
    phone?: string;
    profileId?: string;
  }) => void;

  // Zone Board Composition & Invitation System (Migration 019)
  boardInvitations: BoardInvitation[];
  sendBoardInvitation: (payload: {
    profileId: string;
    coupleDisplayName: string;
    coupleEmail?: string;
    invitedBy: string;
    role: ZoneBoardRole;
    customMessage: string;
    qualificationSnapshot: BoardQualificationSnapshot;
    deliveryChannel?: BoardInviteDeliveryChannel;
    deliveryMode?: 'email' | 'in_app_and_link';
    acceptUrl?: string;
    invitationToken?: string;
  }) => BoardInvitation;
  respondToBoardInvitation: (
    invitationId: string,
    decision: 'accepted' | 'declined',
    responseNotes?: string
  ) => void;
  rescindBoardInvitation: (invitationId: string) => void;
  assignBoardMemberDirectly: (payload: {
    profileId: string;
    role: ZoneBoardRole;
    assignedBy: string;
  }) => void;
  relieveBoardMember: (
    profileId: string,
    reason?: string,
    portfolioRole?: ZoneBoardRole
  ) => void;

  // ZET & Board Multi-Channel Notification Preferences & In-App Alerts
  boardNotificationPrefs: Record<BoardNotificationRoleKey, BoardNotificationPreference>;
  updateBoardNotificationPreference: (
    roleKey: BoardNotificationRoleKey,
    patch: Partial<Omit<BoardNotificationPreference, 'roleKey'>>
  ) => void;
  portalNotifications: PortalNotification[];
  addPortalNotification: (payload: {
    recipientRoles: BoardNotificationRoleKey[];
    eventType: PortalNotification['eventType'];
    title: string;
    message: string;
    applicantName?: string;
    weekendCode?: string;
    href?: string;
    channelsDispatched: BoardNotificationChannel[];
  }) => void;
  markPortalNotificationRead: (id: string, roleKey: string) => void;
  markAllPortalNotificationsRead: (roleKey: string) => void;

  // Presenting Team Assigned Weekend Scope & Minor Edits
  assignedWeekendIdForTeam: string;
  setAssignedWeekendIdForTeam: (weekendId: string) => void;
  updateWeekendMinorDetails: (
    weekendId: string,
    patch: Partial<Omit<WeekendBatch, 'id'>>
  ) => void;
  updateCandidateMinorDetails: (
    candidateId: string,
    patch: Partial<Omit<CandidateCouple, 'id' | 'weekendId'>>
  ) => void;

  // Pillar 2: Weekend Presenting Teams (Discernment, Deeper, Workshopping, Rookie)
  presentingTeamsManifest: PresentingTeamManifest[];
  addPresentingTeamManifest: (
    item: Omit<PresentingTeamManifest, 'id' | 'updatedAt'>
  ) => void;
  updatePresentingTeamStatus: (id: string, status: PreTeamStatus) => void;
  updatePresentingTeamManifest: (
    id: string,
    patch: Partial<Omit<PresentingTeamManifest, 'id'>>
  ) => void;
  teamWorkshoppingLogs: TeamWorkshoppingLog[];
  addTeamWorkshoppingLog: (
    log: Omit<TeamWorkshoppingLog, 'id' | 'createdAt'>
  ) => void;
  toggleWorkshoppingApproval: (id: string) => void;

  resetDemoData: () => void;
}

export const useCommunioStore = create<CommunioState>()(
  persist(
    (set, get) => ({
      authenticatedRole: 'encountered_member',
      activeRole: 'encountered_member',
      testRolePresetId: null,
      setActiveRole: (role) => {
        const allowed = getSwitchableRolesForAuthenticatedRole(get().authenticatedRole);
        if (!allowed.includes(role)) return;
        set({ activeRole: role });
      },
      resetActiveRoleToAuthenticated: () =>
        set((state) => ({
          activeRole: state.authenticatedRole,
          testRolePresetId: null,
        })),
      applyTestRolePreset: (presetId) => {
        const preset = getTestRolePreset(presetId);
        if (!preset) return;
        set((state) => ({
          testRolePresetId: presetId,
          // Keep the user's real authenticatedRole intact when signed in (so ZET can always switch back)
          authenticatedRole: state.isAuthenticated ? state.authenticatedRole : preset.role,
          activeRole: preset.role,
        }));
      },

      auditLogs: [],

      weekends: SEED_WEEKENDS,
      activeWeekendId: 'wknd-feb-27',
      setActiveWeekendId: (id) => set({ activeWeekendId: id }),
      updateWeekendClassPhoto: (weekendId, classPhotoUrl) =>
        set((state) => {
          const prev = state.weekends.find((w) => w.id === weekendId);
          const nextWeekends = state.weekends.map((w) =>
            w.id === weekendId ? { ...w, classPhotoUrl } : w
          );
          const next = nextWeekends.find((w) => w.id === weekendId);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'weekend',
                  entry_id: weekendId,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            weekends: nextWeekends,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      updateWeekendStatus: (weekendId, status) => {
        set((state) => {
          const prev = state.weekends.find((w) => w.id === weekendId);
          const nextWeekends = state.weekends.map((w) =>
            w.id === weekendId ? { ...w, status } : w
          );
          const next = nextWeekends.find((w) => w.id === weekendId);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'weekend',
                  entry_id: weekendId,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            weekends: nextWeekends,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        });
        if (status === 'completed') {
          get().purgeWeekendEphemeralContacts(weekendId);
        }
      },
      purgeWeekendEphemeralContacts: (weekendId) => {
        let purgedCandidates = 0;
        let purgedProfiles = 0;
        set((state) => {
          const targetWeekend = state.weekends.find((w) => w.id === weekendId);
          const rosterProfileIds = new Set(
            state.weekendRosters
              .filter((r) => r.weekendId === weekendId)
              .map((r) => r.participantId)
          );

          const nextCandidates = state.candidates.map((c) => {
            if (c.weekendId !== weekendId || c.retainPhonePostWeekend === true) return c;
            if (!c.contactNumber && !c.carpoolPickupAddress) return c;
            purgedCandidates += 1;
            return {
              ...c,
              contactNumber: '',
              carpoolPickupAddress: undefined,
              userProvidedPhone: false,
              userProvidedAddress: false,
            };
          });

          const nextProfiles = state.communityProfiles.map((p) => {
            const belongsToBatch =
              rosterProfileIds.has(p.id) ||
              (targetWeekend &&
                typeof p.batchNumber === 'number' &&
                p.batchNumber === targetWeekend.batchNumber);
            if (!belongsToBatch || p.retainPhonePostWeekend === true) return p;
            const hasEphemeral = Boolean(
              p.husbandPhone || p.wifePhone || p.clergyPhone || p.homeAddress
            );
            if (!hasEphemeral) return p;
            purgedProfiles += 1;
            const cleaned: CommunityProfile = { ...p };
            delete cleaned.husbandPhone;
            delete cleaned.wifePhone;
            delete cleaned.clergyPhone;
            delete cleaned.homeAddress;
            delete cleaned.phoneConsentTimestamp;
            delete cleaned.addressConsentTimestamp;
            cleaned.userProvidedPhone = false;
            cleaned.userProvidedAddress = false;
            cleaned.updatedAt = new Date().toISOString().slice(0, 10);
            return cleaned;
          });

          const totalPurged = purgedCandidates + purgedProfiles;
          if (totalPurged === 0) {
            return { candidates: nextCandidates, communityProfiles: nextProfiles };
          }
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'privacy_ephemeral_purge',
              tab_name: 'RA10173_Privacy',
              entry_id: weekendId,
              action: 'UPDATE',
              old_data: { weekendId, status: 'pre_purge' },
              new_data: {
                weekendId,
                purgedCandidates,
                purgedProfiles,
                policy: 'RA 10173 Post-Weekend Ephemeral Contact Purge',
              },
            }
          );
          return {
            candidates: nextCandidates,
            communityProfiles: nextProfiles,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return { purgedCandidates, purgedProfiles };
      },
      sanitizeLegacyPiiRecords: () => {
        let sanitizedCount = 0;
        let phonesRemoved = 0;
        let addressesRemoved = 0;
        set((state) => {
          const nextProfiles = state.communityProfiles.map((p) => {
            let dirty = false;
            const cleaned: CommunityProfile = { ...p };

            if (cleaned.userProvidedAddress !== true && cleaned.homeAddress) {
              delete cleaned.homeAddress;
              delete cleaned.addressConsentTimestamp;
              cleaned.userProvidedAddress = false;
              addressesRemoved += 1;
              dirty = true;
            }

            if (
              cleaned.userProvidedPhone !== true &&
              (cleaned.husbandPhone ||
                cleaned.wifePhone ||
                cleaned.clergyPhone ||
                cleaned.survivingSpousePhone ||
                cleaned.emergencyContactPhone)
            ) {
              delete cleaned.husbandPhone;
              delete cleaned.wifePhone;
              delete cleaned.clergyPhone;
              delete cleaned.survivingSpousePhone;
              delete cleaned.emergencyContactPhone;
              delete cleaned.phoneConsentTimestamp;
              cleaned.userProvidedPhone = false;
              phonesRemoved += 1;
              dirty = true;
            }

            if (!dirty) return p;
            sanitizedCount += 1;
            cleaned.updatedAt = new Date().toISOString().slice(0, 10);
            return cleaned;
          });

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'privacy_legacy_sanitization',
              tab_name: 'RA10173_Privacy',
              entry_id: `sanitize-${Date.now()}`,
              action: 'UPDATE',
              old_data: { policy: 'RA 10173 Zero-Harvesting Scan' },
              new_data: {
                sanitizedCount,
                phonesRemoved,
                addressesRemoved,
                piiLogged: false,
              },
            }
          );

          return {
            communityProfiles: nextProfiles,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return { sanitizedCount, phonesRemoved, addressesRemoved };
      },
      addHistoricalCompletedWeekend: (payload) => {
        const dateSlug = payload.startDate.replace(/[^0-9]/g, '').slice(0, 6) || String(Date.now());
        const newId = `wknd-past-${dateSlug}-${Date.now().toString(36).slice(-4)}`;
        const createdWeekend: WeekendBatch = {
          id: newId,
          batchNumber: payload.batchNumber,
          theme: payload.theme?.trim() || undefined,
          venueName: payload.venueName.trim(),
          venueAddress: payload.venueAddress?.trim() || '',
          startDate: payload.startDate,
          endDate: payload.endDate || payload.startDate,
          status: 'completed',
          classPhotoUrl: payload.classPhotoUrl || undefined,
        };

        const teamEntries: WeekendTeamAssignment[] = [];
        if (payload.presentingTeam) {
          for (const [roleKey, name] of Object.entries(payload.presentingTeam)) {
            if (name && name.trim()) {
              teamEntries.push({
                id: `tm-${newId}-${roleKey}`,
                weekendId: newId,
                roleType: roleKey as TeamRoleType,
                coupleOrPriestName: name.trim(),
                contactPhone: '',
              });
            }
          }
        }

        const nowIso = new Date().toISOString();
        const newProfiles: CommunityProfile[] = (payload.participants ?? [])
          .filter((p) => p.displayName.trim().length > 0)
          .map((p, idx) => ({
            id: `cp-${newId}-${idx + 1}`,
            entityType: p.entityType,
            displayName: p.displayName.trim(),
            homeParish: p.homeParish?.trim() || 'Diocese of Parañaque',
            batchNumber: payload.batchNumber,
            weekendDate: payload.startDate,
            originalWeekendVenue: payload.venueName.trim(),
            memberStatus: 'encountered' as const,
            approvalStatus: 'approved' as const,
            isClaimed: false,
            consentGiven: true,
            consentTimestamp: nowIso,
            directoryOptIn: true,
            mediaOptIn: true,
            updatedAt: nowIso.slice(0, 10),
          }));

        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend',
              entry_id: newId,
              action: 'CREATE',
              old_data: null,
              new_data: {
                ...createdWeekend,
                teamCount: teamEntries.length,
                participantCount: newProfiles.length,
              },
            }
          );
          const newSundayProgram: WeekendSundayProgram = {
            id: `sun-prog-${newId}`,
            weekendId: newId,
            sundayDate: createdWeekend.endDate,
            enrichmentStartTime: '13:30',
            enrichmentEndTime: '15:15',
            enrichmentTopic: 'Living the Sacramental Life',
            enrichmentVenueHall: 'Auxiliary Conference Hall',
            salubongStartTime: '15:30',
            salubongEndTime: '17:30',
            salubongVenueHall: 'Main Conference Hall / Chapel',
            massCelebrant: payload.presentingTeam?.presenting_priest?.trim() || undefined,
            updatedAt: nowIso,
          };
          return {
            weekends: [createdWeekend, ...state.weekends],
            weekendTeams: [...state.weekendTeams, ...teamEntries],
            communityProfiles: [...newProfiles, ...state.communityProfiles],
            sundayPrograms: [newSundayProgram, ...state.sundayPrograms],
            activeWeekendId: newId,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        return newId;
      },

      weekendTeams: SEED_WEEKEND_TEAMS,
      updateTeamAssignment: (weekendId, roleType, coupleOrPriestName, contactPhone) =>
        set((state) => {
          const trimmed = coupleOrPriestName.trim();
          const trimmedNorm = normalizeMemberNameKey(trimmed);
          const exists = state.weekendTeams.find(
            (t) => t.weekendId === weekendId && t.roleType === roleType
          );
          const isPresentingRole =
            roleType === 'set_1' ||
            roleType === 'set_2' ||
            roleType === 'set_3_mentor' ||
            roleType === 'presenting_priest';
          const mappedRosterRole: WeekendRosterRole =
            roleType === 'presenting_priest'
              ? 'Team Priest'
              : isPresentingRole
              ? 'Presenting Couple'
              : 'Team Couple';
          const targetWeekend = state.weekends.find((w) => w.id === weekendId);
          const defaultAttendance: WeekendRosterAttendance =
            targetWeekend?.status === 'completed' ? 'Attended' : 'Confirmed';

          let nextTeams = state.weekendTeams;
          let nextRosters = state.weekendRosters;
          let nextProfiles = state.communityProfiles;

          // If clearing or replacing an existing team member, clean up their old presenting roster row if no other team slot on this Weekend references them
          if (
            exists &&
            (!trimmed || normalizeMemberNameKey(exists.coupleOrPriestName) !== trimmedNorm)
          ) {
            const oldNorm = normalizeMemberNameKey(exists.coupleOrPriestName);
            nextTeams = nextTeams.filter((t) => t.id !== exists.id);
            const stillOnWeekendTeam = nextTeams.some(
              (t) =>
                t.weekendId === weekendId &&
                normalizeMemberNameKey(t.coupleOrPriestName) === oldNorm
            );
            if (!stillOnWeekendTeam) {
              nextRosters = nextRosters.filter(
                (r) =>
                  !(
                    r.weekendId === weekendId &&
                    normalizeMemberNameKey(r.participantName) === oldNorm &&
                    r.role !== 'Weekender'
                  )
              );
            }
          }

          if (!trimmed) {
            const auditEntry = exists
              ? createNextAuditEntry(
                  state.auditLogs,
                  state.authEmail || state.activeRole,
                  {
                    entity_type: 'weekend_team',
                    entry_id: weekendId,
                    parent_record_id: weekendId,
                    action: 'DELETE',
                    old_data: { ...exists },
                    new_data: null,
                  }
                )
              : null;
            return {
              weekendTeams: nextTeams,
              weekendRosters: nextRosters,
              ...(auditEntry ? { auditLogs: [...state.auditLogs, auditEntry] } : {}),
            };
          }

          // Upsert weekendTeams row
          let nextTeamRecord: WeekendTeamAssignment;
          if (exists && normalizeMemberNameKey(exists.coupleOrPriestName) === trimmedNorm) {
            nextTeamRecord = { ...exists, coupleOrPriestName: trimmed, contactPhone };
            nextTeams = nextTeams.map((t) => (t.id === exists.id ? nextTeamRecord : t));
          } else {
            nextTeamRecord = {
              id: `tm-${Date.now()}-${roleType}-${Math.random().toString(36).slice(2, 5)}`,
              weekendId,
              roleType,
              coupleOrPriestName: trimmed,
              contactPhone,
            };
            nextTeams = [...nextTeams, nextTeamRecord];
          }

          // Find matching CommunityProfile to link & upgrade memberStatus -> 'presenter'
          const matchedProfile = state.communityProfiles.find((p) =>
            doesNameMatchProfile(trimmed, p)
          );
          if (matchedProfile && isPresentingRole && matchedProfile.memberStatus !== 'presenter') {
            nextProfiles = nextProfiles.map((p) =>
              p.id === matchedProfile.id
                ? { ...p, memberStatus: 'presenter', updatedAt: new Date().toISOString().slice(0, 10) }
                : p
            );
          }

          // Upsert matching Weekend_Rosters entry for this Weekend
          const nowIso = new Date().toISOString();
          const existingRoster = nextRosters.find(
            (r) =>
              r.weekendId === weekendId &&
              (matchedProfile
                ? r.participantId === matchedProfile.id ||
                  doesNameMatchProfile(r.participantName, matchedProfile)
                : normalizeMemberNameKey(r.participantName) === trimmedNorm) &&
              r.role !== 'Weekender'
          );
          if (existingRoster) {
            nextRosters = nextRosters.map((r) =>
              r.rosterId === existingRoster.rosterId
                ? {
                    ...r,
                    participantId: matchedProfile?.id ?? r.participantId,
                    participantName: trimmed,
                    role: mappedRosterRole,
                    updatedAt: nowIso,
                  }
                : r
            );
          } else {
            nextRosters = [
              {
                rosterId: `ros-team-${Date.now()}-${roleType}`,
                weekendId,
                participantType:
                  roleType === 'presenting_priest' ||
                  matchedProfile?.entityType === 'clergy_religious'
                    ? 'Priest'
                    : 'Couple',
                participantId: matchedProfile?.id ?? `team-${roleType}-${weekendId}`,
                participantName: trimmed,
                role: mappedRosterRole,
                attendanceStatus: defaultAttendance,
                updatedAt: nowIso,
              },
              ...nextRosters,
            ];
          }

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_team',
              entry_id: weekendId,
              parent_record_id: weekendId,
              action: exists ? 'UPDATE' : 'CREATE',
              old_data: exists ? { ...exists } : null,
              new_data: { ...nextTeamRecord },
            }
          );

          return {
            weekendTeams: nextTeams,
            weekendRosters: nextRosters,
            communityProfiles: nextProfiles,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      reassignTeamAssignment: (assignmentId, patch) =>
        set((state) => {
          const existing = state.weekendTeams.find((t) => t.id === assignmentId);
          if (!existing) return state;

          const nextWeekendId = patch.weekendId ?? existing.weekendId;
          const nextRoleType = patch.roleType ?? existing.roleType;
          const nextName = (patch.coupleOrPriestName ?? existing.coupleOrPriestName).trim();
          const nextPhone = patch.contactPhone ?? existing.contactPhone;

          if (!nextName) {
            // Treat blank name as removal
            const oldNorm = normalizeMemberNameKey(existing.coupleOrPriestName);
            const nextTeams = state.weekendTeams.filter((t) => t.id !== assignmentId);
            const stillOnOld = nextTeams.some(
              (t) =>
                t.weekendId === existing.weekendId &&
                normalizeMemberNameKey(t.coupleOrPriestName) === oldNorm
            );
            const nextRosters = stillOnOld
              ? state.weekendRosters
              : state.weekendRosters.filter(
                  (r) =>
                    !(
                      r.weekendId === existing.weekendId &&
                      normalizeMemberNameKey(r.participantName) === oldNorm &&
                      r.role !== 'Weekender'
                    )
                );
            const auditEntry = createNextAuditEntry(
              state.auditLogs,
              state.authEmail || state.activeRole,
              {
                entity_type: 'weekend_team',
                entry_id: existing.weekendId,
                parent_record_id: existing.weekendId,
                action: 'DELETE',
                old_data: { ...existing },
                new_data: null,
              }
            );
            return {
              weekendTeams: nextTeams,
              weekendRosters: nextRosters,
              auditLogs: [...state.auditLogs, auditEntry],
            };
          }

          const oldNorm = normalizeMemberNameKey(existing.coupleOrPriestName);
          const nextNorm = normalizeMemberNameKey(nextName);
          const isPresentingRole =
            nextRoleType === 'set_1' ||
            nextRoleType === 'set_2' ||
            nextRoleType === 'set_3_mentor' ||
            nextRoleType === 'presenting_priest';
          const mappedRosterRole: WeekendRosterRole =
            nextRoleType === 'presenting_priest'
              ? 'Team Priest'
              : isPresentingRole
              ? 'Presenting Couple'
              : 'Team Couple';

          // Check if another assignment already occupies the destination (weekendId, roleType)
          const displaced = state.weekendTeams.find(
            (t) =>
              t.id !== assignmentId &&
              t.weekendId === nextWeekendId &&
              t.roleType === nextRoleType
          );

          const updatedRecord: WeekendTeamAssignment = {
            ...existing,
            weekendId: nextWeekendId,
            roleType: nextRoleType,
            coupleOrPriestName: nextName,
            contactPhone: nextPhone,
          };

          // Replace existing record and drop any displaced record in that destination slot
          const nextTeams = state.weekendTeams
            .filter((t) => !displaced || t.id !== displaced.id)
            .map((t) => (t.id === assignmentId ? updatedRecord : t));

          let nextRosters = state.weekendRosters;
          let nextProfiles = state.communityProfiles;

          // Clean up old person's roster entry on old weekend if they moved weekends or got replaced
          if (existing.weekendId !== nextWeekendId || oldNorm !== nextNorm) {
            const stillOnOldWeekend = nextTeams.some(
              (t) =>
                t.weekendId === existing.weekendId &&
                normalizeMemberNameKey(t.coupleOrPriestName) === oldNorm
            );
            if (!stillOnOldWeekend) {
              nextRosters = nextRosters.filter(
                (r) =>
                  !(
                    r.weekendId === existing.weekendId &&
                    normalizeMemberNameKey(r.participantName) === oldNorm &&
                    r.role !== 'Weekender'
                  )
              );
            }
          }

          // Clean up displaced person's roster entry if they no longer have a team slot on destination weekend
          if (displaced) {
            const displacedNorm = normalizeMemberNameKey(displaced.coupleOrPriestName);
            const displacedStillOnTeam = nextTeams.some(
              (t) =>
                t.weekendId === nextWeekendId &&
                normalizeMemberNameKey(t.coupleOrPriestName) === displacedNorm
            );
            if (!displacedStillOnTeam) {
              nextRosters = nextRosters.filter(
                (r) =>
                  !(
                    r.weekendId === nextWeekendId &&
                    normalizeMemberNameKey(r.participantName) === displacedNorm &&
                    r.role !== 'Weekender'
                  )
              );
            }
          }

          // Link profile and upsert destination roster entry
          const matchedProfile = state.communityProfiles.find((p) =>
            doesNameMatchProfile(nextName, p)
          );
          if (matchedProfile && isPresentingRole && matchedProfile.memberStatus !== 'presenter') {
            nextProfiles = nextProfiles.map((p) =>
              p.id === matchedProfile.id
                ? { ...p, memberStatus: 'presenter', updatedAt: new Date().toISOString().slice(0, 10) }
                : p
            );
          }

          const nowIso = new Date().toISOString();
          const targetWeekend = state.weekends.find((w) => w.id === nextWeekendId);
          const defaultAttendance: WeekendRosterAttendance =
            targetWeekend?.status === 'completed' ? 'Attended' : 'Confirmed';

          const existingDestRoster = nextRosters.find(
            (r) =>
              r.weekendId === nextWeekendId &&
              (matchedProfile
                ? r.participantId === matchedProfile.id ||
                  doesNameMatchProfile(r.participantName, matchedProfile)
                : normalizeMemberNameKey(r.participantName) === nextNorm) &&
              r.role !== 'Weekender'
          );

          if (existingDestRoster) {
            nextRosters = nextRosters.map((r) =>
              r.rosterId === existingDestRoster.rosterId
                ? {
                    ...r,
                    participantId: matchedProfile?.id ?? r.participantId,
                    participantName: nextName,
                    role: mappedRosterRole,
                    updatedAt: nowIso,
                  }
                : r
            );
          } else {
            nextRosters = [
              {
                rosterId: `ros-team-${Date.now()}-${nextRoleType}`,
                weekendId: nextWeekendId,
                participantType:
                  nextRoleType === 'presenting_priest' ||
                  matchedProfile?.entityType === 'clergy_religious'
                    ? 'Priest'
                    : 'Couple',
                participantId: matchedProfile?.id ?? `team-${nextRoleType}-${nextWeekendId}`,
                participantName: nextName,
                role: mappedRosterRole,
                attendanceStatus: defaultAttendance,
                updatedAt: nowIso,
              },
              ...nextRosters,
            ];
          }

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_team',
              entry_id: nextWeekendId,
              parent_record_id: nextWeekendId,
              action: 'UPDATE',
              old_data: { ...existing },
              new_data: { ...updatedRecord },
            }
          );

          return {
            weekendTeams: nextTeams,
            weekendRosters: nextRosters,
            communityProfiles: nextProfiles,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      removeTeamAssignmentById: (assignmentId) =>
        set((state) => {
          const existing = state.weekendTeams.find((t) => t.id === assignmentId);
          if (!existing) return state;
          const oldNorm = normalizeMemberNameKey(existing.coupleOrPriestName);
          const nextTeams = state.weekendTeams.filter((t) => t.id !== assignmentId);
          const stillOnWeekend = nextTeams.some(
            (t) =>
              t.weekendId === existing.weekendId &&
              normalizeMemberNameKey(t.coupleOrPriestName) === oldNorm
          );
          const nextRosters = stillOnWeekend
            ? state.weekendRosters
            : state.weekendRosters.filter(
                (r) =>
                  !(
                    r.weekendId === existing.weekendId &&
                    normalizeMemberNameKey(r.participantName) === oldNorm &&
                    r.role !== 'Weekender'
                  )
              );
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_team',
              entry_id: existing.weekendId,
              parent_record_id: existing.weekendId,
              action: 'DELETE',
              old_data: { ...existing },
              new_data: null,
            }
          );
          return {
            weekendTeams: nextTeams,
            weekendRosters: nextRosters,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      candidates: SEED_CANDIDATES,
      deletedRegistrationTombstones: [],
      addDeletedRegistrationTombstones: (keys) =>
        set((state) => {
          const merged = Array.from(
            new Set([
              ...(state.deletedRegistrationTombstones ?? []),
              ...keys.map((k) => k.trim()).filter(Boolean),
            ])
          );
          return { deletedRegistrationTombstones: merged };
        }),
      setDeletedRegistrationTombstones: (keys) =>
        set((state) => {
          const merged = Array.from(
            new Set([
              ...(state.deletedRegistrationTombstones ?? []),
              ...keys.map((k) => k.trim()).filter(Boolean),
            ])
          );
          const keySet = new Set(merged);
          const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          const filteredCandidates = state.candidates.filter((c) => {
            if (keySet.has(`id:${c.id}`) || keySet.has(`id:${c.id.replace(/^reg-/, '')}`)) {
              return false;
            }
            const wk = c.weekendId.toLowerCase();
            const isClergy =
              c.applicantType === 'priest' ||
              c.applicantType === 'religious' ||
              !c.wifeName.trim();
            if (isClergy) {
              const ck = `clergy:${wk}:${norm(c.husbandName)}`;
              if (keySet.has(ck)) return false;
            } else {
              const pair = `couple_pair:${wk}:${norm(c.husbandName)}|${norm(c.wifeName)}`;
              if (keySet.has(pair)) return false;
            }
            return true;
          });
          return {
            deletedRegistrationTombstones: merged,
            candidates: filteredCandidates,
          };
        }),
      addCandidate: (candidate) =>
        set((state) => {
          const created: CandidateCouple = { ...candidate, id: `cand-${Date.now()}` };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'candidate',
              entry_id: created.id,
              action: 'CREATE',
              old_data: null,
              new_data: created as unknown as Record<string, unknown>,
            }
          );
          return {
            candidates: [created, ...state.candidates],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      removeCandidate: (weekendId, candidateId, normalizedNameKey, options) =>
        set((state) => {
          const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
          const strippedId = candidateId.replace(/^reg-/, '');
          const incomingTombstones = options?.tombstoneKeys ?? [];
          const removedList: CandidateCouple[] = [];

          const nextCandidates = state.candidates.filter((c) => {
            if (c.weekendId !== weekendId) return true;
            if (c.id === candidateId || c.id === strippedId || `reg-${c.id}` === candidateId) {
              removedList.push(c);
              return false;
            }
            if (normalizedNameKey) {
              const candKey = norm(`${c.husbandName} ${c.wifeName}`);
              const candNickKey = norm(`${c.husbandNickname} ${c.wifeNickname}`);
              if (candKey === normalizedNameKey || candNickKey === normalizedNameKey) {
                removedList.push(c);
                return false;
              }
            }
            return true;
          });

          const nextTombstones = Array.from(
            new Set([
              ...(state.deletedRegistrationTombstones ?? []),
              `id:${candidateId}`,
              `id:${strippedId}`,
              ...incomingTombstones,
            ])
          );

          const primaryRemoved = removedList[0] ?? null;
          const isClergy = primaryRemoved
            ? primaryRemoved.applicantType === 'priest' ||
              primaryRemoved.applicantType === 'religious' ||
              !primaryRemoved.wifeName.trim()
            : false;
          const applicantLabel = primaryRemoved
            ? isClergy
              ? primaryRemoved.husbandName
              : `${primaryRemoved.husbandName} ❤️ ${primaryRemoved.wifeName}`
            : normalizedNameKey || candidateId;

          // Zero-PII DELETE audit record (explicitly omits phone, email, address, dietary/medical, financial care)
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.activeRole || 'pillar_weekend',
            {
              entity_type: 'weekend_registration',
              entry_id: candidateId,
              parent_record_id: weekendId,
              action: 'DELETE',
              old_data: {
                id: candidateId,
                weekendId,
                applicantLabel,
                reason: options?.reason?.trim() || 'Removed by coordinator',
                deletedByRole: state.activeRole,
              },
              new_data: null,
            }
          );

          return {
            candidates: nextCandidates,
            deletedRegistrationTombstones: nextTombstones,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      updateCandidatePayment: (id, regFeeStatus, amountPaid) =>
        set((state) => {
          const prev = state.candidates.find((c) => c.id === id);
          const nextCandidates = state.candidates.map((c) =>
            c.id === id ? { ...c, regFeeStatus, amountPaid } : c
          );
          const next = nextCandidates.find((c) => c.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'candidate',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            candidates: nextCandidates,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      toggleCandidatePalanca: (id) =>
        set((state) => ({
          candidates: state.candidates.map((c) =>
            c.id === id
              ? {
                  ...c,
                  palancaReceived: !c.palancaReceived,
                  loveLetterCount: !c.palancaReceived ? Math.max(c.loveLetterCount, 5) : c.loveLetterCount,
                }
              : c
          ),
        })),
      updateCandidateRoom: (id, roomNumber) =>
        set((state) => {
          const prev = state.candidates.find((c) => c.id === id);
          const nextCandidates = state.candidates.map((c) =>
            c.id === id ? { ...c, roomNumber } : c
          );
          const next = nextCandidates.find((c) => c.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'candidate',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            candidates: nextCandidates,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      updateCandidatePipelineStage: (id, pipelineStage) =>
        set((state) => {
          const prev = state.candidates.find((c) => c.id === id);
          const nextCandidates = state.candidates.map((c) =>
            c.id === id ? { ...c, pipelineStage } : c
          );
          const next = nextCandidates.find((c) => c.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'candidate',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            candidates: nextCandidates,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      toggleCandidateCheckIn: (id, field) =>
        set((state) => ({
          candidates: state.candidates.map((c) => (c.id === id ? { ...c, [field]: !c[field] } : c)),
        })),
      graduateCandidateToDirectory: (candidateId, loveCircleId) =>
        set((state) => {
          const cand = state.candidates.find((c) => c.id === candidateId);
          if (!cand || cand.graduatedToDirectory) return state;
          const wknd = state.weekends.find((w) => w.id === cand.weekendId);
          const newEncountered: EncounteredCouple = {
            id: `ec-grad-${Date.now()}`,
            husbandName: cand.husbandName,
            wifeName: cand.wifeName,
            coupleNickname: `${cand.husbandNickname}❤️${cand.wifeNickname}`,
            weekendBatch: wknd?.batchNumber ?? 148,
            weekendYear: wknd ? Number(wknd.startDate.slice(0, 4)) : 2026,
            homeParish: cand.homeParish,
            loveCircleId,
            weddingDate: cand.weddingAnniversary,
            contactPhone: cand.retainPhonePostWeekend === true ? cand.contactNumber : '',
            email: '',
            isActive: true,
          };
          return {
            candidates: state.candidates.map((c) =>
              c.id === candidateId ? { ...c, graduatedToDirectory: true } : c
            ),
            encounteredCouples: [newEncountered, ...state.encounteredCouples],
          };
        }),

      scheduleItems: SEED_SCHEDULE,
      updateScheduleStatus: (id, status) =>
        set((state) => ({
          scheduleItems: state.scheduleItems.map((item) =>
            item.id === id ? { ...item, status } : item
          ),
        })),
      shiftScheduleTimes: (weekendId, dayNumber, deltaMinutes) =>
        set((state) => ({
          scheduleItems: state.scheduleItems.map((item) =>
            item.weekendId === weekendId && item.dayNumber === dayNumber && item.status !== 'done'
              ? { ...item, scheduledTime: addMinutesToTime(item.scheduledTime, deltaMinutes) }
              : item
          ),
        })),

      prayerVigilSlots: SEED_PRAYER_VIGIL,
      addPrayerVigilSlot: (slot) =>
        set((state) => ({
          prayerVigilSlots: [
            {
              ...slot,
              id: `vigil-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            },
            ...state.prayerVigilSlots,
          ],
        })),
      assignPrayerVigilSlot: (id, volunteerCouple, parishOrCircle) =>
        set((state) => ({
          prayerVigilSlots: state.prayerVigilSlots.map((slot) =>
            slot.id === id
              ? { ...slot, volunteerCouple, parishOrCircle, confirmed: Boolean(volunteerCouple.trim()) }
              : slot
          ),
        })),
      dispatchVigilReminder: (id) =>
        set((state) => ({
          prayerVigilSlots: state.prayerVigilSlots.map((slot) =>
            slot.id === id ? { ...slot, reminderDispatched: true } : slot
          ),
        })),

      liturgyChecklist: SEED_LITURGY_CHECKLIST,
      toggleLiturgyChecklist: (id) =>
        set((state) => ({
          liturgyChecklist: state.liturgyChecklist.map((item) =>
            item.id === id ? { ...item, ready: !item.ready } : item
          ),
        })),

      salubongTasks: SEED_SALUBONG_TASKS,
      toggleSalubongTask: (id) =>
        set((state) => ({
          salubongTasks: state.salubongTasks.map((t) =>
            t.id === id ? { ...t, completed: !t.completed } : t
          ),
        })),

      loveCircles: SEED_LOVE_CIRCLES,
      encounteredCouples: [],
      addEncounteredCouple: (couple) =>
        set((state) => ({
          encounteredCouples: [{ ...couple, id: `ec-${Date.now()}` }, ...state.encounteredCouples],
        })),

      formationPipeline: SEED_FORMATION_PIPELINE,
      updateFormationStage: (id, stage) =>
        set((state) => ({
          formationPipeline: state.formationPipeline.map((f) =>
            f.id === id ? { ...f, stage } : f
          ),
        })),
      toggleFormationChecklist: (id, field) =>
        set((state) => ({
          formationPipeline: state.formationPipeline.map((f) =>
            f.id === id ? { ...f, [field]: !f[field] } : f
          ),
        })),

      ledgerEntries: SEED_LEDGER_ENTRIES,
      addLedgerEntry: (entry) => {
        const newEntry: WeekendLedgerEntry = {
          ...entry,
          id: `led-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          status: entry.status ?? 'active',
        };
        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'treasury_ledger',
              tab_name: 'Diocesan_Treasury_Ledger',
              entry_id: newEntry.id,
              parent_record_id: newEntry.weekendId || null,
              action: 'CREATE',
              old_data: null,
              new_data: {
                entryType: newEntry.entryType,
                category: newEntry.category,
                amount: newEntry.amount,
                description: newEntry.description,
                recordedAt: newEntry.recordedAt,
                paymentMethod: newEntry.paymentMethod ?? 'cash',
                referenceNumber: newEntry.referenceNumber ?? null,
                fundraisingApprovalRef: newEntry.fundraisingApprovalRef ?? null,
                attachmentsCount: newEntry.attachments?.length ?? 0,
                status: newEntry.status ?? 'active',
              },
            }
          );
          return {
            ledgerEntries: [newEntry, ...state.ledgerEntries],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return newEntry;
      },
      updateLedgerEntry: (id, patch) =>
        set((state) => {
          const existing = state.ledgerEntries.find((e) => e.id === id);
          if (!existing) return state;
          const updated: WeekendLedgerEntry = { ...existing, ...patch };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'treasury_ledger',
              tab_name: 'Diocesan_Treasury_Ledger',
              entry_id: id,
              parent_record_id: updated.weekendId || null,
              action: 'UPDATE',
              old_data: {
                entryType: existing.entryType,
                category: existing.category,
                amount: existing.amount,
                description: existing.description,
                paymentMethod: existing.paymentMethod ?? null,
                referenceNumber: existing.referenceNumber ?? null,
                fundraisingApprovalRef: existing.fundraisingApprovalRef ?? null,
                attachmentsCount: existing.attachments?.length ?? 0,
                status: existing.status ?? 'active',
              },
              new_data: {
                entryType: updated.entryType,
                category: updated.category,
                amount: updated.amount,
                description: updated.description,
                paymentMethod: updated.paymentMethod ?? null,
                referenceNumber: updated.referenceNumber ?? null,
                fundraisingApprovalRef: updated.fundraisingApprovalRef ?? null,
                attachmentsCount: updated.attachments?.length ?? 0,
                status: updated.status ?? 'active',
              },
            }
          );
          return {
            ledgerEntries: state.ledgerEntries.map((e) => (e.id === id ? updated : e)),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      voidLedgerEntry: (id, voidReason, voidedByName) =>
        set((state) => {
          const existing = state.ledgerEntries.find((e) => e.id === id);
          if (!existing || existing.status === 'voided') return state;
          const nowIso = new Date().toISOString();
          const trimmedReason = voidReason.trim() || 'Voided by Finance Couple';
          const actorLabel = voidedByName?.trim() || state.authEmail || state.activeRole;
          const updated: WeekendLedgerEntry = {
            ...existing,
            status: 'voided',
            voidedAt: nowIso,
            voidedByName: actorLabel,
            voidReason: trimmedReason,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'treasury_ledger',
              tab_name: 'Diocesan_Treasury_Ledger',
              entry_id: id,
              parent_record_id: existing.weekendId || null,
              action: 'UPDATE',
              old_data: {
                status: existing.status ?? 'active',
                amount: existing.amount,
                description: existing.description,
              },
              new_data: {
                status: 'voided',
                voidReason: trimmedReason,
                voidedByName: actorLabel,
                voidedAt: nowIso,
              },
            }
          );
          return {
            ledgerEntries: state.ledgerEntries.map((e) => (e.id === id ? updated : e)),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      monthlyReconciliations: SEED_MONTHLY_RECONCILIATIONS,
      recordMonthlyReconciliation: (payload) => {
        const nowIso = new Date().toISOString();
        const id = `mrec-${payload.monthKey}-${payload.bucket}`;
        const saved: MonthlyAccountReconciliation = {
          ...payload,
          id,
          reconciledAt: nowIso,
        };
        set((state) => {
          const existing = state.monthlyReconciliations.find((r) => r.id === id);
          const nextList = existing
            ? state.monthlyReconciliations.map((r) => (r.id === id ? saved : r))
            : [saved, ...state.monthlyReconciliations];
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'monthly_reconciliation',
              tab_name: 'Finance_Monthly_Reconciliation',
              entry_id: id,
              parent_record_id: payload.monthKey,
              action: existing ? 'UPDATE' : 'CREATE',
              old_data: existing
                ? {
                    actualEndingBalancePhp: existing.actualEndingBalancePhp,
                    variancePhp: existing.variancePhp,
                    reconciledAt: existing.reconciledAt,
                  }
                : null,
              new_data: {
                monthKey: saved.monthKey,
                bucket: saved.bucket,
                openingBalancePhp: saved.openingBalancePhp,
                loggedInflowsPhp: saved.loggedInflowsPhp,
                loggedOutflowsPhp: saved.loggedOutflowsPhp,
                expectedEndingBalancePhp: saved.expectedEndingBalancePhp,
                actualEndingBalancePhp: saved.actualEndingBalancePhp,
                variancePhp: saved.variancePhp,
                note: saved.note ?? null,
                statementAttachmentsCount: saved.statementAttachments?.length ?? 0,
                reconciledByName: saved.reconciledByName,
                reconciledByRole: saved.reconciledByRole,
              },
            }
          );
          return {
            monthlyReconciliations: nextList,
            financeCheckbook:
              payload.bucket === 'bank_checkbook'
                ? {
                    ...state.financeCheckbook,
                    lastReconciledDate: nowIso.slice(0, 10),
                    lastReconciledBy: `${payload.reconciledByName} (${payload.reconciledByRole})`,
                  }
                : state.financeCheckbook,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return saved;
      },
      purgeLedgerEntryProofs: (entryIds, purgedByName, purgedByRole, reason) => {
        const idSet = new Set(entryIds);
        let purgedEntries = 0;
        let purgedFiles = 0;
        const nowIso = new Date().toISOString();
        set((state) => {
          const nextEntries = state.ledgerEntries.map((entry) => {
            if (!idSet.has(entry.id)) return entry;
            const fileCount = entry.attachments?.length ?? 0;
            if (fileCount === 0) return entry;
            purgedEntries += 1;
            purgedFiles += fileCount;
            const stamp: FinanceProofPurgeStamp = {
              purgedAt: nowIso,
              purgedByName,
              purgedByRole,
              purgedCount: fileCount,
              reason: reason?.trim() || 'RA 10173 Retention Policy — Reconciled Period Purge',
            };
            return {
              ...entry,
              attachments: [],
              proofPurged: stamp,
            };
          });
          if (purgedEntries === 0) return state;
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ra10173_proof_purge',
              tab_name: 'Diocesan_Treasury_Ledger',
              entry_id: `purge-led-${Date.now()}`,
              parent_record_id: 'ra10173_retention',
              action: 'UPDATE',
              old_data: { targetEntryIds: entryIds, rawFilesAttached: purgedFiles },
              new_data: {
                purgedEntries,
                purgedFiles,
                purgedByName,
                purgedByRole,
                purgedAt: nowIso,
                accountingRecordsPreserved: true,
                reason: reason?.trim() || 'RA 10173 Retention Policy — Reconciled Period Purge',
              },
            }
          );
          return {
            ledgerEntries: nextEntries,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return { purgedEntries, purgedFiles };
      },
      purgeAuditedReportProofs: (reportId, purgedByName, purgedByRole, reason) => {
        let purgedFiles = 0;
        const nowIso = new Date().toISOString();
        set((state) => {
          const target = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!target || target.status !== 'audited_approved') return state;
          const nextExpenseReceipts: NonNullable<WeekendFinancialReport['expenseReceipts']> = {};
          const nextExpensePurged: NonNullable<WeekendFinancialReport['expenseReceiptsPurged']> = {
            ...(target.expenseReceiptsPurged ?? {}),
          };
          for (const [k, list] of Object.entries(target.expenseReceipts ?? {})) {
            const files = list ?? [];
            if (files.length > 0) {
              purgedFiles += files.length;
              nextExpensePurged[k as keyof typeof nextExpensePurged] = {
                purgedAt: nowIso,
                purgedByName,
                purgedByRole,
                purgedCount: files.length,
                reason: reason?.trim() || 'RA 10173 Retention Policy — Audited Report Purge',
              };
            }
            nextExpenseReceipts[k as keyof typeof nextExpenseReceipts] = [];
          }
          const nextChecks = target.checks.map((chk) => {
            const count = chk.attachments?.length ?? 0;
            if (count === 0) return chk;
            purgedFiles += count;
            return {
              ...chk,
              attachments: [],
              proofPurged: {
                purgedAt: nowIso,
                purgedByName,
                purgedByRole,
                purgedCount: count,
                reason: reason?.trim() || 'RA 10173 Retention Policy — Audited Report Purge',
              },
            };
          });
          const nextPledges = target.pledges.map((plg) => {
            const count = plg.attachments?.length ?? 0;
            if (count === 0) return plg;
            purgedFiles += count;
            return {
              ...plg,
              attachments: [],
              proofPurged: {
                purgedAt: nowIso,
                purgedByName,
                purgedByRole,
                purgedCount: count,
                reason: reason?.trim() || 'RA 10173 Retention Policy — Audited Report Purge',
              },
            };
          });
          if (purgedFiles === 0) return state;
          const updated: WeekendFinancialReport = {
            ...target,
            expenseReceipts: nextExpenseReceipts,
            expenseReceiptsPurged: nextExpensePurged,
            checks: nextChecks,
            pledges: nextPledges,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ra10173_proof_purge',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: reportId,
              parent_record_id: target.weekendId,
              action: 'UPDATE',
              old_data: { rawFilesAttached: purgedFiles },
              new_data: {
                purgedFiles,
                purgedByName,
                purgedByRole,
                purgedAt: nowIso,
                accountingRecordsPreserved: true,
                reason: reason?.trim() || 'RA 10173 Retention Policy — Audited Report Purge',
              },
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return { purgedFiles };
      },
      purgeMonthlyReconciliationProofs: (reconciliationIds, purgedByName, purgedByRole, reason) => {
        const idSet = new Set(reconciliationIds);
        let purgedRecords = 0;
        let purgedFiles = 0;
        const nowIso = new Date().toISOString();
        set((state) => {
          const nextRecs = state.monthlyReconciliations.map((rec) => {
            if (!idSet.has(rec.id)) return rec;
            const count = rec.statementAttachments?.length ?? 0;
            if (count === 0) return rec;
            purgedRecords += 1;
            purgedFiles += count;
            return {
              ...rec,
              statementAttachments: [],
              proofPurged: {
                purgedAt: nowIso,
                purgedByName,
                purgedByRole,
                purgedCount: count,
                reason: reason?.trim() || 'RA 10173 Retention Policy — Reconciled Statement Purge',
              },
            };
          });
          if (purgedRecords === 0) return state;
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ra10173_proof_purge',
              tab_name: 'Finance_Monthly_Reconciliation',
              entry_id: `purge-mrec-${Date.now()}`,
              parent_record_id: 'ra10173_retention',
              action: 'UPDATE',
              old_data: { targetReconciliationIds: reconciliationIds, rawFilesAttached: purgedFiles },
              new_data: {
                purgedRecords,
                purgedFiles,
                purgedByName,
                purgedByRole,
                purgedAt: nowIso,
                accountingRecordsPreserved: true,
              },
            }
          );
          return {
            monthlyReconciliations: nextRecs,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return { purgedRecords, purgedFiles };
      },

      weekendFeeHandoffSummaries: {},
      upsertWeekendFeeHandoffSummary: (summary) =>
        set((state) => {
          const prev = state.weekendFeeHandoffSummaries[summary.weekendId];
          if (
            prev &&
            prev.activeRegistrationsCount === summary.activeRegistrationsCount &&
            prev.reservationPaidCount === summary.reservationPaidCount &&
            prev.reservationFeesCollectedPhp === summary.reservationFeesCollectedPhp &&
            prev.assistanceFlaggedCount === summary.assistanceFlaggedCount &&
            prev.unpaidCount === summary.unpaidCount
          ) {
            return state;
          }
          return {
            weekendFeeHandoffSummaries: {
              ...state.weekendFeeHandoffSummaries,
              [summary.weekendId]: summary,
            },
          };
        }),

      financeAnnualBudget: SEED_FINANCE_ANNUAL_BUDGET,
      updateFinanceBudgetLine: (id, patch) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const existing = state.financeAnnualBudget.find((b) => b.id === id);
          if (!existing) return state;
          const updated: FinanceAnnualBudgetLine = {
            ...existing,
            ...patch,
            allocatedPhp: Math.max(0, Math.round(patch.allocatedPhp ?? existing.allocatedPhp)),
            actualSpentPhp: Math.max(0, Math.round(patch.actualSpentPhp ?? existing.actualSpentPhp)),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'finance_annual_budget',
              tab_name: 'Finance_Annual_Budget',
              entry_id: id,
              parent_record_id: existing.pillarKey,
              action: 'UPDATE',
              old_data: {
                allocatedPhp: existing.allocatedPhp,
                actualSpentPhp: existing.actualSpentPhp,
              },
              new_data: {
                allocatedPhp: updated.allocatedPhp,
                actualSpentPhp: updated.actualSpentPhp,
              },
            }
          );
          return {
            financeAnnualBudget: state.financeAnnualBudget.map((b) =>
              b.id === id ? updated : b
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      financeSpecialFunding: SEED_FINANCE_SPECIAL_FUNDING,
      addFinanceSpecialFunding: (record) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const created: FinanceSpecialFundingRecord = {
            ...record,
            id: `fsf-${Date.now()}`,
            targetOrSharePhp: Math.max(0, Math.round(record.targetOrSharePhp)),
            receivedOrSettledPhp: Math.max(0, Math.round(record.receivedOrSettledPhp)),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'finance_special_funding',
              tab_name: 'Finance_Special_Funding',
              entry_id: created.id,
              parent_record_id: created.kind,
              action: 'CREATE',
              old_data: null,
              new_data: {
                kind: created.kind,
                title: created.title,
                targetOrSharePhp: created.targetOrSharePhp,
                receivedOrSettledPhp: created.receivedOrSettledPhp,
                status: created.status,
              },
            }
          );
          return {
            financeSpecialFunding: [created, ...state.financeSpecialFunding],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      updateFinanceSpecialFunding: (id, patch) =>
        set((state) => {
          const existing = state.financeSpecialFunding.find((r) => r.id === id);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const updated: FinanceSpecialFundingRecord = {
            ...existing,
            ...patch,
            targetOrSharePhp: Math.max(
              0,
              Math.round(patch.targetOrSharePhp ?? existing.targetOrSharePhp)
            ),
            receivedOrSettledPhp: Math.max(
              0,
              Math.round(patch.receivedOrSettledPhp ?? existing.receivedOrSettledPhp)
            ),
            updatedAt: nowIso,
          };
          return {
            financeSpecialFunding: state.financeSpecialFunding.map((r) =>
              r.id === id ? updated : r
            ),
          };
        }),

      financeCheckbook: SEED_FINANCE_CHECKBOOK,
      updateFinanceCheckbook: (patch) =>
        set((state) => {
          const updated: FinanceCheckbookSummary = {
            ...state.financeCheckbook,
            ...patch,
            openingBankBalancePhp: Math.max(
              0,
              Math.round(patch.openingBankBalancePhp ?? state.financeCheckbook.openingBankBalancePhp)
            ),
            outstandingChecksPhp: Math.max(
              0,
              Math.round(patch.outstandingChecksPhp ?? state.financeCheckbook.outstandingChecksPhp)
            ),
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'finance_checkbook',
              tab_name: 'Finance_Checkbook',
              entry_id: 'diocesan-checkbook',
              parent_record_id: null,
              action: 'UPDATE',
              old_data: {
                openingBankBalancePhp: state.financeCheckbook.openingBankBalancePhp,
                outstandingChecksPhp: state.financeCheckbook.outstandingChecksPhp,
                lastReconciledDate: state.financeCheckbook.lastReconciledDate,
              },
              new_data: {
                openingBankBalancePhp: updated.openingBankBalancePhp,
                outstandingChecksPhp: updated.outstandingChecksPhp,
                lastReconciledDate: updated.lastReconciledDate,
              },
            }
          );
          return {
            financeCheckbook: updated,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      financeTalk12Offerings: SEED_FINANCE_TALK12_OFFERINGS,
      addFinanceTalk12Offering: (offering) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const created: FinanceTalk12Offering = {
            ...offering,
            id: `t12-${Date.now()}`,
            amountPhp: Math.max(0, Math.round(offering.amountPhp)),
            recordedAt: nowIso,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'talk12_love_offering',
              tab_name: 'Finance_Talk12_Offerings',
              entry_id: created.id,
              parent_record_id: created.weekendId ?? null,
              action: 'CREATE',
              old_data: null,
              new_data: {
                kind: created.kind,
                amountPhp: created.amountPhp,
                status: created.status,
                fulfillmentDate: created.fulfillmentDate,
              },
            }
          );
          return {
            financeTalk12Offerings: [created, ...state.financeTalk12Offerings],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      toggleFinanceTalk12Status: (id) =>
        set((state) => {
          const existing = state.financeTalk12Offerings.find((o) => o.id === id);
          if (!existing) return state;
          const nextStatus: FinanceTalk12Offering['status'] =
            existing.status === 'fulfilled' ? 'pledged' : 'fulfilled';
          const nowIso = new Date().toISOString();
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'talk12_love_offering',
              tab_name: 'Finance_Talk12_Offerings',
              entry_id: id,
              parent_record_id: existing.weekendId ?? null,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: { status: nextStatus, amountPhp: existing.amountPhp },
            }
          );
          return {
            financeTalk12Offerings: state.financeTalk12Offerings.map((o) =>
              o.id === id ? { ...o, status: nextStatus, updatedAt: nowIso } : o
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      financeComplianceFilings: SEED_FINANCE_COMPLIANCE_FILINGS,
      cycleFinanceComplianceStatus: (id) =>
        set((state) => {
          const existing = state.financeComplianceFilings.find((f) => f.id === id);
          if (!existing) return state;
          const nextStatus: FinanceComplianceFilingRecord['status'] =
            existing.status === 'scheduled'
              ? 'preparing'
              : existing.status === 'preparing'
                ? 'current'
                : 'scheduled';
          const nowIso = new Date().toISOString();
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'finance_compliance_filing',
              tab_name: 'Finance_Compliance_Filings',
              entry_id: id,
              parent_record_id: existing.authority,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: { status: nextStatus, title: existing.title },
            }
          );
          return {
            financeComplianceFilings: state.financeComplianceFilings.map((f) =>
              f.id === id ? { ...f, status: nextStatus, updatedAt: nowIso } : f
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      addFinanceComplianceFiling: (filing) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const created: FinanceComplianceFilingRecord = {
            ...filing,
            id: `fcomp-${Date.now()}`,
            updatedAt: nowIso,
          };
          return {
            financeComplianceFilings: [created, ...state.financeComplianceFilings],
          };
        }),

      financeTransmissionBundle: SEED_FINANCE_TRANSMISSION_BUNDLE,
      toggleFinanceTransmissionItem: (id, verifierName) =>
        set((state) => {
          const existing = state.financeTransmissionBundle.find((t) => t.id === id);
          if (!existing) return state;
          const nextCompleted = !existing.completed;
          const today = new Date().toISOString().slice(0, 10);
          return {
            financeTransmissionBundle: state.financeTransmissionBundle.map((t) =>
              t.id === id
                ? {
                    ...t,
                    completed: nextCompleted,
                    verifiedBy: nextCompleted ? verifierName : undefined,
                    verifiedAt: nextCompleted ? today : undefined,
                  }
                : t
            ),
          };
        }),

      ticketCampaigns: SEED_TICKET_CAMPAIGNS,
      ticketAssignments: SEED_TICKET_ASSIGNMENTS,
      addTicketAssignment: (assignment) =>
        set((state) => ({
          ticketAssignments: [
            {
              ...assignment,
              id: `ta-${Date.now()}`,
              updatedAt: new Date().toISOString().slice(0, 10),
            },
            ...state.ticketAssignments,
          ],
        })),
      recordTicketPayment: (id, payload) =>
        set((state) => ({
          ticketAssignments: state.ticketAssignments.map((a) =>
            a.id === id
              ? {
                  ...a,
                  amountPaid: payload.amountPaid,
                  paymentMethod: payload.paymentMethod,
                  paymentReference: payload.paymentReference,
                  proofFileName: payload.proofFileName ?? a.proofFileName,
                  settled: payload.settled,
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : a
          ),
        })),

      boardMeetings: SEED_BOARD_MEETINGS,
      updateBoardMeeting: (id, patch) =>
        set((state) => ({
          boardMeetings: state.boardMeetings.map((m) =>
            m.id === id ? { ...m, ...patch } : m
          ),
        })),
      actionItems: SEED_ACTION_ITEMS,
      toggleActionItem: (id) =>
        set((state) => ({
          actionItems: state.actionItems.map((a) =>
            a.id === id ? { ...a, completed: !a.completed } : a
          ),
        })),
      addActionItem: (item) =>
        set((state) => ({
          actionItems: [...state.actionItems, { ...item, id: `act-${Date.now()}` }],
        })),

      potluckItems: SEED_POTLUCK_ITEMS,
      addPotluckItem: (item) =>
        set((state) => ({
          potluckItems: [...state.potluckItems, { ...item, id: `pot-${Date.now()}` }],
        })),
      removePotluckItem: (id) =>
        set((state) => ({
          potluckItems: state.potluckItems.filter((p) => p.id !== id),
        })),

      provisionDriveFolder: (weekendId, folderPath, folderId) =>
        set((state) => ({
          weekends: state.weekends.map((w) =>
            w.id === weekendId ? { ...w, driveFolderPath: folderPath, driveFolderId: folderId } : w
          ),
        })),

      messengerTemplates: SEED_MESSENGER_TEMPLATES,

      safeguardingAudits: SEED_SAFEGUARDING_AUDITS,
      toggleAuditCompliance: (id, verifierName) =>
        set((state) => ({
          safeguardingAudits: state.safeguardingAudits.map((a) =>
            a.id === id
              ? {
                  ...a,
                  isCompliant: !a.isCompliant,
                  verifiedBy: !a.isCompliant ? verifierName : undefined,
                  verifiedAt: !a.isCompliant ? new Date().toISOString().slice(0, 10) : undefined,
                }
              : a
          ),
        })),

      safeguardingIncidents: SEED_SAFEGUARDING_INCIDENTS,
      addSafeguardingIncident: (incident) =>
        set((state) => ({
          safeguardingIncidents: [{ ...incident, id: `inc-${Date.now()}` }, ...state.safeguardingIncidents],
        })),

      communityEvents: SEED_COMMUNITY_EVENTS,
      addCommunityEvent: (event) =>
        set((state) => ({
          communityEvents: [{ ...event, id: `evt-${Date.now()}` }, ...state.communityEvents],
        })),
      updateCommunityEvent: (id, patch) =>
        set((state) => ({
          communityEvents: state.communityEvents.map((e) =>
            e.id === id ? { ...e, ...patch } : e
          ),
        })),
      deleteCommunityEvent: (id) =>
        set((state) => ({
          communityEvents: state.communityEvents.filter((e) => e.id !== id),
        })),

      eventRsvps: [],
      upsertEventRsvp: (rsvp) =>
        set((state) => {
          const existing = state.eventRsvps.find(
            (r) => r.eventId === rsvp.eventId && r.profileId === rsvp.profileId
          );
          if (existing) {
            return {
              eventRsvps: state.eventRsvps.map((r) =>
                r.id === existing.id ? { ...r, ...rsvp } : r
              ),
            };
          }
          return {
            eventRsvps: [...state.eventRsvps, { ...rsvp, id: `rsvp-${Date.now()}` }],
          };
        }),

      eventRoleAssignments: SEED_EVENT_ROLES,
      addEventRoleAssignment: (role) =>
        set((state) => ({
          eventRoleAssignments: [...state.eventRoleAssignments, { ...role, id: `role-${Date.now()}` }],
        })),

      sundayPrograms: SEED_SUNDAY_PROGRAMS,
      sundayCommunityRsvps: SEED_SUNDAY_RSVPS,
      ensureSundayTwinEventsForWeekend: (weekendId) =>
        set((state) => {
          const weekend = state.weekends.find((w) => w.id === weekendId);
          if (!weekend) return state;

          const nowIso = new Date().toISOString();
          let nextPrograms = state.sundayPrograms;
          let prog = state.sundayPrograms.find((p) => p.weekendId === weekendId);
          if (!prog) {
            prog = {
              id: `sun-prog-${weekendId}`,
              weekendId,
              sundayDate: weekend.endDate,
              enrichmentStartTime: '13:30',
              enrichmentEndTime: '15:15',
              enrichmentTopic: 'Living the Sacramental Life',
              enrichmentVenueHall: 'Auxiliary Conference Hall',
              salubongStartTime: '15:30',
              salubongEndTime: '17:30',
              salubongVenueHall: 'Main Conference Hall / Chapel',
              updatedAt: nowIso,
            };
            nextPrograms = [prog, ...state.sundayPrograms];
          }

          const hasEnrichment = state.communityEvents.some(
            (e) => e.linkedWeekendId === weekendId && e.isPreSalubongEnrichment
          );
          const hasSalubong = state.communityEvents.some(
            (e) => e.linkedWeekendId === weekendId && e.isSundaySalubong
          );

          if (hasEnrichment && hasSalubong && nextPrograms === state.sundayPrograms) {
            return state;
          }

          const additions: CommunityEvent[] = [];
          if (!hasEnrichment) {
            additions.push({
              id: `evt-${weekendId}-enrichment`,
              title: `Sunday Community Enrichment: ${prog.enrichmentTopic}`,
              eventType: 'enrichment_session',
              startDatetime: `${prog.sundayDate}T${prog.enrichmentStartTime}:00+08:00`,
              endDatetime: `${prog.sundayDate}T${prog.enrichmentEndTime}:00+08:00`,
              isAllDay: false,
              recurrence: 'none',
              venueName: `${weekend.venueName} — ${prog.enrichmentVenueHall}`,
              venueAddress: weekend.venueAddress,
              targetAudience: 'community_wide',
              topicOrModuleTitle: prog.enrichmentTopic,
              speakerOrFacilitator: [prog.enrichmentSpeakerCouple, prog.enrichmentSpeakerPriest]
                .filter(Boolean)
                .join(' + ') || 'Pillar 3 Community Enrichment Team',
              description: `Pillar 3 Pre-Salubong Community Enrichment session for ${formatWeekendName(weekend.startDate)}.`,
              driveFolderUrl: prog.enrichmentHandoutUrl,
              linkedWeekendId: weekendId,
              isPreSalubongEnrichment: true,
            });
          }
          if (!hasSalubong) {
            additions.push({
              id: `evt-${weekendId}-salubong`,
              title: `${formatWeekendName(weekend.startDate)} Grand Salubong & Closing Mass`,
              eventType: 'other',
              startDatetime: `${prog.sundayDate}T${prog.salubongStartTime}:00+08:00`,
              endDatetime: `${prog.sundayDate}T${prog.salubongEndTime}:00+08:00`,
              isAllDay: false,
              recurrence: 'none',
              venueName: `${weekend.venueName} — ${prog.salubongVenueHall}`,
              venueAddress: weekend.venueAddress,
              targetAudience: 'open_to_all',
              speakerOrFacilitator: [
                prog.massCelebrant ? `${prog.massCelebrant} (Celebrant)` : '',
                prog.salubongLeadCouple ? `${prog.salubongLeadCouple} (Salubong Lead)` : '',
              ]
                .filter(Boolean)
                .join(' • ') || 'Pillar 1 Weekend Team',
              description: `Pillar 1 Grand Salubong, Closing Mass, candidate graduation, and Prayer Couple reveal for ${formatWeekendName(weekend.startDate)}.`,
              linkedWeekendId: weekendId,
              isSundaySalubong: true,
            });
          }

          return {
            sundayPrograms: nextPrograms,
            communityEvents:
              additions.length > 0 ? [...additions, ...state.communityEvents] : state.communityEvents,
          };
        }),
      upsertSundayProgram: (program) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const existing = state.sundayPrograms.find((p) => p.weekendId === program.weekendId);
          const saved: WeekendSundayProgram = {
            ...program,
            id: existing?.id ?? `sun-prog-${program.weekendId}`,
            updatedAt: nowIso,
          };
          const nextPrograms = existing
            ? state.sundayPrograms.map((p) => (p.id === existing.id ? saved : p))
            : [saved, ...state.sundayPrograms];

          const weekend = state.weekends.find((w) => w.id === program.weekendId);
          const batchLabel = weekend ? formatWeekendName(weekend.startDate) : 'WWME DOP Weekend';
          const venuePrefix = weekend?.venueName || 'Retreat House';

          const enrichmentPayload: Omit<CommunityEvent, 'id'> = {
            title: `Sunday Community Enrichment: ${saved.enrichmentTopic}`,
            eventType: 'enrichment_session',
            startDatetime: `${saved.sundayDate}T${saved.enrichmentStartTime}:00+08:00`,
            endDatetime: `${saved.sundayDate}T${saved.enrichmentEndTime}:00+08:00`,
            isAllDay: false,
            recurrence: 'none',
            venueName: `${venuePrefix} — ${saved.enrichmentVenueHall}`,
            venueAddress: weekend?.venueAddress,
            targetAudience: 'community_wide',
            topicOrModuleTitle: saved.enrichmentTopic,
            speakerOrFacilitator:
              [saved.enrichmentSpeakerCouple, saved.enrichmentSpeakerPriest]
                .filter(Boolean)
                .join(' + ') || 'Pillar 3 Community Enrichment Team',
            description: `Pillar 3 Pre-Salubong Community Enrichment session for ${batchLabel}.`,
            driveFolderUrl: saved.enrichmentHandoutUrl,
            linkedWeekendId: saved.weekendId,
            isPreSalubongEnrichment: true,
          };

          const salubongPayload: Omit<CommunityEvent, 'id'> = {
            title: `${batchLabel} Grand Salubong & Closing Mass`,
            eventType: 'other',
            startDatetime: `${saved.sundayDate}T${saved.salubongStartTime}:00+08:00`,
            endDatetime: `${saved.sundayDate}T${saved.salubongEndTime}:00+08:00`,
            isAllDay: false,
            recurrence: 'none',
            venueName: `${venuePrefix} — ${saved.salubongVenueHall}`,
            venueAddress: weekend?.venueAddress,
            targetAudience: 'open_to_all',
            speakerOrFacilitator:
              [
                saved.massCelebrant ? `${saved.massCelebrant} (Celebrant)` : '',
                saved.salubongLeadCouple ? `${saved.salubongLeadCouple} (Salubong Lead)` : '',
              ]
                .filter(Boolean)
                .join(' • ') || 'Pillar 1 Weekend Team',
            description: `Pillar 1 Grand Salubong, Closing Mass, candidate graduation, and Prayer Couple reveal for ${batchLabel}.`,
            linkedWeekendId: saved.weekendId,
            isSundaySalubong: true,
          };

          let foundEnrichment = false;
          let foundSalubong = false;
          const syncedEvents = state.communityEvents.map((ev) => {
            if (ev.linkedWeekendId === saved.weekendId && ev.isPreSalubongEnrichment) {
              foundEnrichment = true;
              return { ...ev, ...enrichmentPayload };
            }
            if (ev.linkedWeekendId === saved.weekendId && ev.isSundaySalubong) {
              foundSalubong = true;
              return { ...ev, ...salubongPayload };
            }
            return ev;
          });

          if (!foundEnrichment) {
            syncedEvents.unshift({ id: `evt-${saved.weekendId}-enrichment`, ...enrichmentPayload });
          }
          if (!foundSalubong) {
            syncedEvents.unshift({ id: `evt-${saved.weekendId}-salubong`, ...salubongPayload });
          }

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_sunday_program',
              entry_id: saved.id,
              action: existing ? 'UPDATE' : 'CREATE',
              old_data: existing ? { ...existing } : null,
              new_data: { ...saved },
            }
          );

          return {
            sundayPrograms: nextPrograms,
            communityEvents: syncedEvents,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      addSundayCommunityRsvp: (rsvp) =>
        set((state) => {
          const created: SundayCommunityRsvp = {
            ...rsvp,
            id: `sun-rsvp-${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'sunday_community_rsvp',
              entry_id: created.id,
              action: 'CREATE',
              old_data: null,
              new_data: { ...created },
            }
          );
          return {
            sundayCommunityRsvps: [created, ...state.sundayCommunityRsvps],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      deleteSundayCommunityRsvp: (id) =>
        set((state) => {
          const target = state.sundayCommunityRsvps.find((r) => r.id === id);
          const auditEntry = target
            ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                entity_type: 'sunday_community_rsvp',
                entry_id: id,
                action: 'DELETE',
                old_data: { ...target },
                new_data: null,
              })
            : null;
          return {
            sundayCommunityRsvps: state.sundayCommunityRsvps.filter((r) => r.id !== id),
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),

      ecclesialMandates: SEED_ECCLESIAL_MANDATES,
      addEcclesialMandate: (mandate) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const created: EcclesialMandate = {
            ...mandate,
            id: `mand-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            recordedBy: mandate.recordedBy || state.authEmail || state.activeRole,
            createdAt: nowIso,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ecclesial_mandate',
              entry_id: created.id,
              action: 'CREATE',
              old_data: null,
              new_data: { ...created },
            }
          );
          return {
            ecclesialMandates: [created, ...state.ecclesialMandates],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      updateEcclesialMandate: (id, patch) =>
        set((state) => {
          const existing = state.ecclesialMandates.find((m) => m.id === id);
          if (!existing) return state;
          const updated: EcclesialMandate = {
            ...existing,
            ...patch,
            updatedAt: new Date().toISOString(),
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ecclesial_mandate',
              entry_id: id,
              action: 'UPDATE',
              old_data: { ...existing },
              new_data: { ...updated },
            }
          );
          return {
            ecclesialMandates: state.ecclesialMandates.map((m) => (m.id === id ? updated : m)),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      deleteEcclesialMandate: (id) =>
        set((state) => {
          const target = state.ecclesialMandates.find((m) => m.id === id);
          const auditEntry = target
            ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                entity_type: 'ecclesial_mandate',
                entry_id: id,
                action: 'DELETE',
                old_data: { ...target },
                new_data: null,
              })
            : null;
          return {
            ecclesialMandates: state.ecclesialMandates.filter((m) => m.id !== id),
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      recordHistoricalLeader: (payload) => {
        const nowIso = new Date().toISOString();
        const profileId = `cp-hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const mandateId = `mand-hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        set((state) => {
          const existingProfile = state.communityProfiles.find(
            (p) => p.displayName.toLowerCase() === payload.displayName.trim().toLowerCase()
          );
          const resolvedProfileId = existingProfile?.id ?? profileId;

          const newProfile: CommunityProfile | null = existingProfile
            ? null
            : {
                id: resolvedProfileId,
                entityType: payload.entityType,
                displayName: payload.displayName.trim(),
                homeParish: payload.homeParish.trim() || 'Diocese of Parañaque',
                weekendDate: payload.encounteredYear
                  ? `${payload.encounteredYear}-01-01`
                  : undefined,
                memberStatus: payload.isInMemoriam ? 'inactive' : 'encountered',
                isClaimed: false,
                consentGiven: true,
                consentTimestamp: nowIso,
                directoryOptIn: true,
                mediaOptIn: true,
                updatedAt: nowIso.slice(0, 10),
              };

          const createdMandate: EcclesialMandate = {
            id: mandateId,
            profileId: resolvedProfileId,
            leaderDisplayName: payload.displayName.trim(),
            entityType: payload.entityType,
            level: payload.level,
            position: payload.position,
            zoneName: payload.zoneName.trim() || 'Diocese of Parañaque',
            termLabel: payload.termLabel.trim(),
            startDate: payload.startDate,
            endDate: payload.endDate?.trim() || undefined,
            isPioneer: payload.isPioneer,
            isInMemoriam: payload.isInMemoriam,
            historicalNotes: payload.historicalNotes?.trim() || undefined,
            recordedBy: state.authEmail || state.activeRole,
            createdAt: nowIso,
            updatedAt: nowIso,
          };

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ecclesial_mandate',
              entry_id: mandateId,
              action: 'CREATE',
              old_data: null,
              new_data: { ...createdMandate, historicalOnboarding: true },
            }
          );

          return {
            communityProfiles: newProfile
              ? [newProfile, ...state.communityProfiles]
              : state.communityProfiles,
            ecclesialMandates: [createdMandate, ...state.ecclesialMandates],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        return mandateId;
      },
      bulkImportEcclesialMandates: (rows) => {
        if (rows.length === 0) return 0;
        const nowIso = new Date().toISOString();
        let importedCount = 0;

        set((state) => {
          const nextProfiles = [...state.communityProfiles];
          const addedMandates: EcclesialMandate[] = [];

          rows.forEach((row, idx) => {
            const name = row.displayName.trim();
            if (!name) return;

            let profile = nextProfiles.find(
              (p) => p.displayName.toLowerCase() === name.toLowerCase()
            );
            if (!profile) {
              profile = {
                id: `cp-imp-${Date.now()}-${idx}`,
                entityType: row.entityType,
                displayName: name,
                homeParish: row.homeParish?.trim() || row.zoneName || 'Diocese of Parañaque',
                memberStatus: row.isInMemoriam ? 'inactive' : 'encountered',
                isClaimed: false,
                consentGiven: true,
                consentTimestamp: nowIso,
                directoryOptIn: true,
                mediaOptIn: true,
                updatedAt: nowIso.slice(0, 10),
              };
              nextProfiles.unshift(profile);
            }

            addedMandates.push({
              id: `mand-imp-${Date.now()}-${idx}`,
              profileId: profile.id,
              leaderDisplayName: name,
              entityType: row.entityType,
              level: row.level,
              position: row.position,
              zoneName: row.zoneName.trim() || 'Diocese of Parañaque',
              termLabel: row.termLabel.trim() || `${row.startDate.slice(0, 4)} Mandate`,
              startDate: row.startDate,
              endDate: row.endDate?.trim() || undefined,
              isPioneer: row.isPioneer,
              isInMemoriam: row.isInMemoriam,
              historicalNotes: row.historicalNotes?.trim() || undefined,
              recordedBy: state.authEmail || state.activeRole,
              createdAt: nowIso,
              updatedAt: nowIso,
            });
            importedCount += 1;
          });

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'ecclesial_mandate_bulk_import',
              entry_id: `bulk-${Date.now()}`,
              action: 'CREATE',
              old_data: null,
              new_data: { importedCount },
            }
          );

          return {
            communityProfiles: nextProfiles,
            ecclesialMandates: [...addedMandates, ...state.ecclesialMandates],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        return importedCount;
      },

      weekendRosters: SEED_WEEKEND_ROSTERS,
      createManagedWeekend: (payload) => {
        const nowIso = new Date().toISOString();
        const weekendId = `wknd-${Date.now()}`;
        const weekendCode = formatWeekendName(payload.startDate);
        const mappedStatus: WeekendBatch['status'] =
          payload.sheetStatus === 'Completed'
            ? 'completed'
            : payload.sheetStatus === 'Open'
            ? 'active'
            : 'planning';

        const created: WeekendBatch = {
          id: weekendId,
          batchNumber: Math.max(153, Date.now() % 10000),
          title: payload.title.trim() || `${weekendCode} Weekend`,
          format: payload.format,
          sheetStatus: payload.sheetStatus,
          venueName: payload.venueName.trim() || 'Venue TBA',
          venueAddress: payload.venueAddress.trim() || 'Diocese of Parañaque / Tagaytay',
          startDate: payload.startDate,
          endDate: payload.endDate,
          status: mappedStatus,
          notes: payload.notes?.trim() || undefined,
          createdAt: nowIso,
        };

        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekends',
              tab_name: 'Weekends',
              entry_id: weekendId,
              parent_record_id: null,
              action: 'CREATE',
              old_data: null,
              new_data: {
                weekend_id: weekendId,
                weekend_code: weekendCode,
                title: created.title,
                format: created.format,
                start_date: created.startDate,
                end_date: created.endDate,
                venue_name: created.venueName,
                venue_address: created.venueAddress,
                status: payload.sheetStatus,
                notes: created.notes ?? '',
                created_at: nowIso,
              },
            }
          );

          return {
            weekends: [created, ...state.weekends],
            activeWeekendId: weekendId,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        if (typeof window !== 'undefined') {
          const inferredMode =
            payload.format === 'Live-in 3-Day'
              ? 'Live-In (3-Day Residential)'
              : payload.format === 'Non-Live-in'
              ? 'Live-Out (Non-Residential)'
              : 'Live-In (2-Day Compressed)';
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'weekend_mutation',
              action: 'CREATE',
              record_id: weekendId,
              weekendRow: {
                weekend_id: weekendId,
                weekend_code: weekendCode,
                title: created.title ?? weekendCode,
                format: payload.format,
                start_date: payload.startDate,
                end_date: payload.endDate,
                venue_name: created.venueName,
                venue_address: created.venueAddress,
                status: payload.sheetStatus,
                notes: created.notes ?? '',
                created_at: nowIso,
                conducted_mode: inferredMode,
              },
              new_data: { ...created, weekend_code: weekendCode, conducted_mode: inferredMode },
            }),
          }).catch(() => {});
        }

        return weekendId;
      },
      deletedWeekendIds: [],
      deletedProfileIds: [],
      updateManagedWeekend: (weekendId, patch) => {
        const stateBefore = get();
        const existing = stateBefore.weekends.find((w) => w.id === weekendId);
        if (!existing) return;

        const nextSheetStatus = patch.sheetStatus ?? existing.sheetStatus;
        const nextStatus: WeekendBatch['status'] = nextSheetStatus
          ? nextSheetStatus === 'Completed'
            ? 'completed'
            : nextSheetStatus === 'Open'
            ? 'active'
            : 'planning'
          : existing.status;

        const updated: WeekendBatch = {
          ...existing,
          ...patch,
          status: nextStatus,
        };

        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekends',
              tab_name: 'Weekends',
              entry_id: weekendId,
              parent_record_id: null,
              action: 'UPDATE',
              old_data: { ...existing },
              new_data: { ...updated },
            }
          );

          return {
            weekends: state.weekends.map((w) => (w.id === weekendId ? updated : w)),
            communityProfiles: state.communityProfiles.map((p) =>
              p.batchNumber !== undefined && p.batchNumber === existing.batchNumber
                ? {
                    ...p,
                    weekendDate: updated.startDate,
                    originalWeekendVenue: updated.venueName,
                  }
                : p
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        if (typeof window !== 'undefined') {
          const modeLabel = updated.mode
            ? WEEKEND_MODE_META[updated.mode].label
            : updated.format === 'Compressed 2-Day'
            ? WEEKEND_MODE_META.live_in_2day.label
            : updated.format === 'Non-Live-in'
            ? WEEKEND_MODE_META.live_out.label
            : WEEKEND_MODE_META.live_in_3day.label;
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'weekend_mutation',
              action: 'UPDATE',
              record_id: weekendId,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              weekendRow: {
                weekend_id: weekendId,
                weekend_code: formatWeekendName(updated.startDate),
                title: updated.title ?? `${formatWeekendName(updated.startDate)} Weekend`,
                format: updated.format ?? 'Compressed 2-Day',
                start_date: updated.startDate,
                end_date: updated.endDate,
                venue_name: updated.venueName,
                venue_address: updated.venueAddress,
                status: updated.sheetStatus ?? (updated.status === 'completed' ? 'Completed' : updated.status === 'active' ? 'Open' : 'Planned'),
                notes: updated.notes ?? '',
                created_at: updated.createdAt ?? new Date().toISOString(),
                conducted_mode: modeLabel,
              },
              old_data: { ...existing },
              new_data: { ...updated },
            }),
          }).catch(() => {});
        }
      },
      deleteManagedWeekend: (weekendId) => {
        const stateBefore = get();
        const target = stateBefore.weekends.find((w) => w.id === weekendId);
        if (!target) return;

        set((state) => {
          const remaining = state.weekends.filter((w) => w.id !== weekendId);
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekends',
              tab_name: 'Weekends',
              entry_id: weekendId,
              parent_record_id: null,
              action: 'DELETE',
              old_data: { ...target },
              new_data: null,
            }
          );
          return {
            weekends: remaining,
            activeWeekendId:
              state.activeWeekendId === weekendId
                ? (remaining[0]?.id ?? '')
                : state.activeWeekendId,
            weekendRosters: state.weekendRosters.filter((r) => r.weekendId !== weekendId),
            weekendTeams: state.weekendTeams.filter((t) => t.weekendId !== weekendId),
            deletedWeekendIds: Array.from(new Set([...state.deletedWeekendIds, weekendId])),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        if (typeof window !== 'undefined') {
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'weekend_mutation',
              action: 'DELETE',
              record_id: weekendId,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              old_data: { ...target },
              new_data: null,
            }),
          }).catch(() => {});
        }
      },
      createMultiModeWeekend: (payload) => {
        const nowIso = new Date().toISOString();
        const weekendId = `wknd-${Date.now()}`;
        const startDate =
          payload.mode === 'format_3re' && payload.sessionDates?.length
            ? payload.sessionDates[0].date
            : payload.startDate;
        const endDate =
          payload.mode === 'format_3re' && payload.sessionDates?.length
            ? payload.sessionDates[payload.sessionDates.length - 1].date
            : payload.endDate;
        const weekendCode = formatWeekendName(startDate);
        const mappedFormat: WeekendFormat =
          payload.mode === 'live_in_3day' || payload.mode === 'live_in_weekday'
            ? 'Live-in 3-Day'
            : payload.mode === 'live_in_2day'
            ? 'Compressed 2-Day'
            : 'Non-Live-in';
        const conductedModeLabel = WEEKEND_MODE_META[payload.mode].label;

        const created: WeekendBatch = {
          id: weekendId,
          batchNumber: Math.max(153, Date.now() % 10000),
          title: `${weekendCode} Weekend`,
          mode: payload.mode,
          format: mappedFormat,
          sheetStatus: 'Planned',
          extendedDialogueMinutes: payload.extendedDialogueMinutes ?? 90,
          virtualMeetingUrl: payload.virtualMeetingUrl?.trim() || undefined,
          virtualMeetingId: payload.virtualMeetingId?.trim() || undefined,
          virtualPasscode: payload.virtualPasscode?.trim() || undefined,
          techHostCouple: payload.techHostCouple?.trim() || undefined,
          sessionDates: payload.sessionDates,
          curfewTime: payload.curfewTime || undefined,
          parkingCapacity: payload.parkingCapacity?.trim() || undefined,
          roomCount: payload.roomCount,
          venueName:
            payload.mode === 'virtual_online'
              ? 'Virtual / Online Video Conference'
              : payload.venueName.trim() || 'Venue TBA',
          venueAddress:
            payload.mode === 'virtual_online'
              ? payload.virtualMeetingUrl?.trim() || 'Zoom / Google Meet'
              : payload.venueAddress.trim() || 'Diocese of Parañaque',
          startDate,
          endDate,
          status: 'active',
          notes: payload.notes?.trim() || undefined,
          createdAt: nowIso,
        };

        const generatedSchedule = generateModeSchedule(
          weekendId,
          payload.mode,
          created.extendedDialogueMinutes ?? 90
        );

        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekends',
              tab_name: 'Weekends',
              entry_id: weekendId,
              parent_record_id: null,
              action: 'CREATE',
              old_data: null,
              new_data: { ...created, weekend_code: weekendCode, conducted_mode: conductedModeLabel },
            }
          );

          const sundayProgram: WeekendSundayProgram = {
            id: `sun-prog-${weekendId}`,
            weekendId,
            sundayDate: endDate,
            enrichmentStartTime: '13:30',
            enrichmentEndTime: '15:15',
            enrichmentTopic:
              payload.mode === 'virtual_online'
                ? 'Virtual Community Enrichment & Dialogue'
                : payload.mode === 'format_3re'
                ? 'Session 6 Pre-Salubong Community Enrichment'
                : 'Living the Sacramental Life',
            enrichmentVenueHall:
              payload.mode === 'virtual_online'
                ? 'Video Breakout Room'
                : payload.mode === 'live_out'
                ? 'Parish Auxiliary Hall'
                : 'Auxiliary Conference Hall',
            salubongStartTime: '15:30',
            salubongEndTime: '17:30',
            salubongVenueHall:
              payload.mode === 'virtual_online'
                ? 'Main Video Plenary Room (Virtual Salubong)'
                : payload.mode === 'live_out'
                ? 'Parish Assembly Hall'
                : payload.mode === 'format_3re'
                ? 'Session 6 Closing Hall (Week 2 Sunday)'
                : 'Main Conference Hall / Chapel',
            updatedAt: nowIso,
          };

          return {
            weekends: [created, ...state.weekends],
            activeWeekendId: weekendId,
            scheduleItems: [...generatedSchedule, ...state.scheduleItems],
            sundayPrograms: [sundayProgram, ...state.sundayPrograms],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        if (typeof window !== 'undefined') {
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'weekend_mutation',
              action: 'CREATE',
              record_id: weekendId,
              weekendRow: {
                weekend_id: weekendId,
                weekend_code: weekendCode,
                title: created.title ?? weekendCode,
                format: mappedFormat,
                start_date: startDate,
                end_date: endDate,
                venue_name: created.venueName,
                venue_address: created.venueAddress,
                status: 'Planned',
                notes: created.notes ?? '',
                created_at: nowIso,
                conducted_mode: conductedModeLabel,
              },
              new_data: { ...created, weekend_code: weekendCode, conducted_mode: conductedModeLabel },
            }),
          }).catch(() => {});
        }

        return weekendId;
      },
      updateWeekendModeConfig: (weekendId, patch) => {
        let syncPayload: {
          oldMode: string;
          newMode: string;
          actor: string;
        } | null = null;

        set((state) => {
          const existing = state.weekends.find((w) => w.id === weekendId);
          if (!existing) return state;
          const updated: WeekendBatch = { ...existing, ...patch };
          const modeChanged =
            (patch.mode && patch.mode !== existing.mode) ||
            (patch.extendedDialogueMinutes &&
              patch.extendedDialogueMinutes !== existing.extendedDialogueMinutes);
          const nextSchedule = modeChanged
            ? [
                ...generateModeSchedule(
                  weekendId,
                  updated.mode ?? 'live_in_2day',
                  updated.extendedDialogueMinutes ?? 90
                ),
                ...state.scheduleItems.filter((s) => s.weekendId !== weekendId),
              ]
            : state.scheduleItems;

          const oldModeLabel = WEEKEND_MODE_META[existing.mode ?? 'live_in_2day'].label;
          const newModeLabel = WEEKEND_MODE_META[updated.mode ?? 'live_in_2day'].label;
          const actor = state.authEmail || state.activeRole;
          syncPayload = { oldMode: oldModeLabel, newMode: newModeLabel, actor };

          const auditEntry = createNextAuditEntry(state.auditLogs, actor, {
            entity_type: 'Weekends',
            tab_name: 'Weekends',
            entry_id: weekendId,
            parent_record_id: null,
            action: 'UPDATE',
            old_data: {
              mode: existing.mode ?? 'live_in_2day',
              conducted_mode: oldModeLabel,
              extendedDialogueMinutes: existing.extendedDialogueMinutes ?? 90,
            },
            new_data: { ...patch, conducted_mode: newModeLabel },
          });

          return {
            weekends: state.weekends.map((w) => (w.id === weekendId ? updated : w)),
            scheduleItems: nextSchedule,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        if (typeof window !== 'undefined' && syncPayload) {
          const payload = syncPayload as { oldMode: string; newMode: string; actor: string };
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'weekend_mutation',
              action: 'UPDATE',
              record_id: weekendId,
              changed_by: payload.actor,
              weekendRow: {
                weekend_id: weekendId,
                weekend_code: '',
                title: '',
                format: '',
                start_date: '',
                end_date: '',
                venue_name: '',
                venue_address: '',
                status: '',
                notes: '',
                created_at: '',
                conducted_mode: payload.newMode,
              },
              old_data: { conducted_mode: payload.oldMode },
              new_data: { conducted_mode: payload.newMode },
            }),
          }).catch(() => {});
        }
      },
      assignWeekendRosterMember: (payload) => {
        const nowIso = new Date().toISOString();
        const rosterId = `ros-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const entry: WeekendRosterEntry = {
          rosterId,
          weekendId: payload.weekendId,
          participantType: payload.participantType,
          participantId: payload.participantId,
          participantName: payload.participantName,
          role: payload.role,
          attendanceStatus: payload.attendanceStatus,
          updatedAt: nowIso,
        };

        set((state) => {
          const isPresentingRole =
            payload.role === 'Presenting Couple' ||
            payload.role === 'Head Couple' ||
            payload.role === 'Team Couple' ||
            payload.role === 'Team Priest';

          let nextTeams = state.weekendTeams;
          let nextProfiles = state.communityProfiles;

          if (isPresentingRole) {
            const prof = state.communityProfiles.find((p) => p.id === payload.participantId);
            const phone =
              prof?.entityType === 'clergy_religious'
                ? prof.clergyPhone ?? ''
                : prof?.husbandPhone || prof?.wifePhone || '';
            const alreadyOnTeam = nextTeams.some(
              (t) =>
                t.weekendId === payload.weekendId &&
                t.coupleOrPriestName.toLowerCase() === payload.participantName.toLowerCase()
            );
            if (!alreadyOnTeam) {
              if (payload.role === 'Team Priest' || payload.participantType === 'Priest') {
                nextTeams = [
                  ...nextTeams.filter(
                    (t) => !(t.weekendId === payload.weekendId && t.roleType === 'presenting_priest')
                  ),
                  {
                    id: `tm-${Date.now()}-presenting_priest`,
                    weekendId: payload.weekendId,
                    roleType: 'presenting_priest',
                    coupleOrPriestName: payload.participantName,
                    contactPhone: phone,
                  },
                ];
              } else {
                const candidateSlots: TeamRoleType[] = ['set_1', 'set_2', 'set_3_mentor', 'coordinators'];
                const takenSlots = new Set(
                  nextTeams
                    .filter((t) => t.weekendId === payload.weekendId)
                    .map((t) => t.roleType)
                );
                const openSlot =
                  candidateSlots.find((s) => !takenSlots.has(s)) ?? 'set_1';
                nextTeams = [
                  ...nextTeams,
                  {
                    id: `tm-${Date.now()}-${openSlot}`,
                    weekendId: payload.weekendId,
                    roleType: openSlot,
                    coupleOrPriestName: payload.participantName,
                    contactPhone: phone,
                  },
                ];
              }
            }
            if (prof && prof.memberStatus !== 'presenter') {
              nextProfiles = nextProfiles.map((p) =>
                p.id === prof.id
                  ? { ...p, memberStatus: 'presenter', updatedAt: nowIso.slice(0, 10) }
                  : p
              );
            }
          }

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekend_Rosters',
              tab_name: 'Weekend_Rosters',
              entry_id: rosterId,
              parent_record_id: payload.weekendId,
              action: 'CREATE',
              old_data: null,
              new_data: { ...entry },
            }
          );
          return {
            weekendRosters: [entry, ...state.weekendRosters],
            weekendTeams: nextTeams,
            communityProfiles: nextProfiles,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });

        if (typeof window !== 'undefined') {
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'roster_mutation',
              action: 'CREATE',
              record_id: rosterId,
              parent_record_id: payload.weekendId,
              rosterRow: {
                roster_id: rosterId,
                weekend_id: payload.weekendId,
                participant_type: payload.participantType,
                participant_id: payload.participantId,
                role: payload.role,
                attendance_status: payload.attendanceStatus,
                updated_at: nowIso,
              },
              new_data: { ...entry },
            }),
          }).catch(() => {});
        }
      },
      updateWeekendRosterMember: (rosterId, patch) => {
        const stateBefore = get();
        const existing = stateBefore.weekendRosters.find((r) => r.rosterId === rosterId);
        if (!existing) return;
        const nowIso = new Date().toISOString();
        const updated: WeekendRosterEntry = {
          ...existing,
          ...patch,
          updatedAt: nowIso,
        };
        set((state) => {
          const isPresentingRole =
            updated.role === 'Presenting Couple' ||
            updated.role === 'Head Couple' ||
            updated.role === 'Team Couple' ||
            updated.role === 'Team Priest';

          let nextTeams = state.weekendTeams;
          let nextProfiles = state.communityProfiles;

          const oldNorm = normalizeMemberNameKey(existing.participantName);
          const newNorm = normalizeMemberNameKey(updated.participantName);
          const nameChanged = oldNorm !== newNorm;

          const prof = state.communityProfiles.find(
            (p) =>
              p.id === updated.participantId ||
              doesNameMatchProfile(updated.participantName, p)
          );
          const phone =
            prof?.entityType === 'clergy_religious'
              ? prof.clergyPhone ?? ''
              : prof?.husbandPhone || prof?.wifePhone || '';

          if (isPresentingRole) {
            if (nameChanged) {
              // If the old participant had a team slot on this Weekend, transfer that slot to the replacement!
              const existingOldSlot = nextTeams.find(
                (t) =>
                  t.weekendId === updated.weekendId &&
                  normalizeMemberNameKey(t.coupleOrPriestName) === oldNorm
              );
              if (existingOldSlot) {
                nextTeams = nextTeams.map((t) =>
                  t.id === existingOldSlot.id
                    ? {
                        ...t,
                        coupleOrPriestName: updated.participantName,
                        contactPhone: phone || t.contactPhone,
                      }
                    : t
                );
              }
            }

            const alreadyOnTeam = nextTeams.some(
              (t) =>
                t.weekendId === updated.weekendId &&
                normalizeMemberNameKey(t.coupleOrPriestName) === newNorm
            );
            if (!alreadyOnTeam) {
              const roleType: TeamRoleType =
                updated.role === 'Team Priest' || updated.participantType === 'Priest'
                  ? 'presenting_priest'
                  : (['set_1', 'set_2', 'set_3_mentor', 'coordinators'] as TeamRoleType[]).find(
                      (slot) =>
                        !nextTeams.some(
                          (t) => t.weekendId === updated.weekendId && t.roleType === slot
                        )
                    ) ?? 'set_1';
              nextTeams = [
                ...nextTeams,
                {
                  id: `tm-${Date.now()}-${roleType}`,
                  weekendId: updated.weekendId,
                  roleType,
                  coupleOrPriestName: updated.participantName,
                  contactPhone: phone,
                },
              ];
            }
            if (prof && prof.memberStatus !== 'presenter') {
              nextProfiles = nextProfiles.map((p) =>
                p.id === prof.id
                  ? { ...p, memberStatus: 'presenter', updatedAt: nowIso.slice(0, 10) }
                  : p
              );
            }
          } else {
            // Demoted to Weekender -> remove both old & new names from weekendTeams for this Weekend
            nextTeams = nextTeams.filter(
              (t) =>
                !(
                  t.weekendId === updated.weekendId &&
                  (normalizeMemberNameKey(t.coupleOrPriestName) === oldNorm ||
                    normalizeMemberNameKey(t.coupleOrPriestName) === newNorm)
                )
            );
          }

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekend_Rosters',
              tab_name: 'Weekend_Rosters',
              entry_id: rosterId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { ...existing },
              new_data: { ...updated },
            }
          );
          return {
            weekendRosters: state.weekendRosters.map((r) =>
              r.rosterId === rosterId ? updated : r
            ),
            weekendTeams: nextTeams,
            communityProfiles: nextProfiles,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        if (typeof window !== 'undefined') {
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'roster_mutation',
              action: 'UPDATE',
              record_id: rosterId,
              parent_record_id: existing.weekendId,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              rosterRow: {
                roster_id: rosterId,
                weekend_id: updated.weekendId,
                participant_type: updated.participantType,
                participant_id: updated.participantId,
                role: updated.role,
                attendance_status: updated.attendanceStatus,
                updated_at: nowIso,
              },
              old_data: { ...existing },
              new_data: { ...updated },
            }),
          }).catch(() => {});
        }
      },
      removeWeekendRosterMember: (rosterId) => {
        const stateBefore = get();
        const target = stateBefore.weekendRosters.find((r) => r.rosterId === rosterId);
        if (!target) return;
        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'Weekend_Rosters',
              tab_name: 'Weekend_Rosters',
              entry_id: rosterId,
              parent_record_id: target.weekendId,
              action: 'DELETE',
              old_data: { ...target },
              new_data: null,
            }
          );
          return {
            weekendRosters: state.weekendRosters.filter((r) => r.rosterId !== rosterId),
            weekendTeams: state.weekendTeams.filter(
              (t) =>
                !(
                  t.weekendId === target.weekendId &&
                  t.coupleOrPriestName.toLowerCase() === target.participantName.toLowerCase()
                )
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        if (typeof window !== 'undefined') {
          fetch('/api/sheets/weekends', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              operation: 'roster_mutation',
              action: 'DELETE',
              record_id: rosterId,
              parent_record_id: target.weekendId,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              old_data: { ...target },
              new_data: null,
            }),
          }).catch(() => {});
        }
      },

      weekendAdminReports: SEED_WEEKEND_ADMIN_REPORTS,
      saveWeekendAdminReport: (report) => {
        const nowIso = new Date().toISOString();
        const reportId = report.id || `war-${report.weekendId}-${Date.now()}`;
        set((state) => {
          const existing = state.weekendAdminReports.find(
            (r) => r.id === reportId || (!report.id && r.weekendId === report.weekendId)
          );
          const finalId = existing?.id ?? reportId;
          const saved: WeekendAdminReport = {
            ...report,
            id: finalId,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_admin_report',
              tab_name: 'Weekend_Admin_Reports',
              entry_id: finalId,
              parent_record_id: saved.weekendId,
              action: existing ? 'UPDATE' : 'CREATE',
              old_data: existing ? { ...existing } : null,
              new_data: { ...saved },
            }
          );
          return {
            weekendAdminReports: existing
              ? state.weekendAdminReports.map((r) => (r.id === existing.id ? saved : r))
              : [saved, ...state.weekendAdminReports],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return reportId;
      },
      submitWeekendAdminReportForConcurrence: (reportId) =>
        set((state) => {
          const existing = state.weekendAdminReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const nextConcurrences = existing.concurrences.map((c) =>
            c.status === 'revision_requested' ? { ...c, status: 'pending' as const } : c
          );
          const allAlreadyConcurred =
            nextConcurrences.length >= 2 &&
            nextConcurrences.every((c) => c.status === 'concurred');
          const updated: WeekendAdminReport = {
            ...existing,
            status: allAlreadyConcurred ? 'pending_approval' : 'pending_concurrence',
            concurrences: nextConcurrences,
            submittedAt: nowIso,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_admin_report',
              tab_name: 'Weekend_Admin_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: { status: updated.status, submittedAt: nowIso },
            }
          );
          // Auto-ingest recommended Pre-Team Candidates into Pillar 2 Discernment Pipeline
          const existingManifestNames = new Set(
            state.presentingTeamsManifest.map((m) => m.displayName.trim().toLowerCase())
          );
          const ingestedPreTeams: PresentingTeamManifest[] = (existing.preTeamCandidates ?? [])
            .filter((row) => row.coupleNames.trim().length > 0)
            .filter((row) => !existingManifestNames.has(row.coupleNames.trim().toLowerCase()))
            .map((row, idx) => ({
              id: `pt-ingest-${reportId}-${idx}-${Date.now()}`,
              displayName: row.coupleNames.trim(),
              entityType: 'couple' as const,
              homeParish: row.residenceArea.trim() || 'Diocese of Parañaque',
              status: 'discerned' as const,
              currentSetWriting: 'none' as const,
              talksCompletedCount: 0,
              notes: `Auto-ingested from Weekend Admin Report (${existing.weekendScheduleLabel}). Contact: ${row.contactNo || 'N/A'}`,
              updatedAt: nowIso,
            }));

          return {
            weekendAdminReports: state.weekendAdminReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            presentingTeamsManifest:
              ingestedPreTeams.length > 0
                ? [...ingestedPreTeams, ...state.presentingTeamsManifest]
                : state.presentingTeamsManifest,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      recordPresentingCoupleConcurrence: (reportId, slot, note) =>
        set((state) => {
          const existing = state.weekendAdminReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const nextConcurrences = existing.concurrences.map((c) =>
            c.slot === slot
              ? {
                  ...c,
                  status: 'concurred' as const,
                  decidedAt: nowIso,
                  note: note?.trim() || c.note,
                }
              : c
          );
          const bothConcurred =
            nextConcurrences.length >= 2 &&
            nextConcurrences.every((c) => c.status === 'concurred');
          const updated: WeekendAdminReport = {
            ...existing,
            concurrences: nextConcurrences,
            status: bothConcurred ? 'pending_approval' : existing.status,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_admin_report',
              tab_name: 'Weekend_Admin_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { slot, status: existing.status },
              new_data: {
                slot,
                concurrence: 'concurred',
                bothConcurred,
                nextStatus: updated.status,
                note: note ?? '',
              },
            }
          );
          return {
            weekendAdminReports: state.weekendAdminReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      suggestAdminReportRevision: (reportId, payload) =>
        set((state) => {
          const existing = state.weekendAdminReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const newRev = {
            id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            authorSlot: payload.authorSlot,
            authorName: payload.authorName,
            section: payload.section,
            suggestion: payload.suggestion.trim(),
            createdAt: nowIso,
            resolved: false,
          };
          const nextConcurrences = existing.concurrences.map((c) =>
            c.slot === payload.authorSlot
              ? { ...c, status: 'revision_requested' as const, decidedAt: nowIso }
              : c
          );
          const updated: WeekendAdminReport = {
            ...existing,
            status: 'revisions_requested',
            concurrences: nextConcurrences,
            revisions: [newRev, ...existing.revisions],
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || payload.authorName,
            {
              entity_type: 'weekend_admin_report',
              tab_name: 'Weekend_Admin_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: { status: 'revisions_requested', revision: newRev },
            }
          );
          return {
            weekendAdminReports: state.weekendAdminReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      resolveAdminReportRevision: (reportId, revisionId, adminResponse) =>
        set((state) => {
          const existing = state.weekendAdminReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const updated: WeekendAdminReport = {
            ...existing,
            revisions: existing.revisions.map((rev) =>
              rev.id === revisionId
                ? {
                    ...rev,
                    resolved: true,
                    adminResponse: adminResponse.trim() || 'Addressed by Admin Team.',
                    resolvedAt: nowIso,
                  }
                : rev
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_admin_report',
              tab_name: 'Weekend_Admin_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { revisionId, resolved: false },
              new_data: { revisionId, resolved: true, adminResponse },
            }
          );
          return {
            weekendAdminReports: state.weekendAdminReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      approveWeekendAdminReport: (reportId, approverName, approverRole, remarks) => {
        let approved = false;
        set((state) => {
          const existing = state.weekendAdminReports.find((r) => r.id === reportId);
          if (!existing) return state;

          // Gate 1: Both other presenting couples MUST concur before approval
          const allConcurred =
            existing.concurrences.length >= 2 &&
            existing.concurrences.every((c) => c.status === 'concurred');
          if (!allConcurred) return state;

          // Gate 2: Conflict-of-interest check — if Admin Team is ZET, Weekend Pillar approves; otherwise ZET approves
          const requiredRole: 'ZET' | 'Pillar 1: The Weekend' = existing.adminTeamIsZet
            ? 'Pillar 1: The Weekend'
            : 'ZET';
          if (approverRole !== requiredRole) return state;

          const nowIso = new Date().toISOString();
          const updated: WeekendAdminReport = {
            ...existing,
            status: 'approved',
            approvedBy: approverName,
            approvedByRole: approverRole,
            approvedAt: nowIso,
            approvalRemarks: remarks?.trim() || undefined,
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || approverName,
            {
              entity_type: 'weekend_admin_report',
              tab_name: 'Weekend_Admin_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: {
                status: 'approved',
                approvedBy: approverName,
                approvedByRole: approverRole,
                approvedAt: nowIso,
              },
            }
          );
          approved = true;
          return {
            weekendAdminReports: state.weekendAdminReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return approved;
      },

      // Weekend Financial Report & Diocesan Collation Engine (Migration 024)
      weekendFinancialReports: SEED_WEEKEND_FINANCIAL_REPORTS,
      saveWeekendFinancialReport: (report) => {
        const nowIso = new Date().toISOString();
        const id = report.id || `wfr-${report.weekendId}`;
        set((state) => {
          const existing = state.weekendFinancialReports.find(
            (r) => r.id === id || r.weekendId === report.weekendId
          );
          const nextReport: WeekendFinancialReport = {
            ...report,
            id: existing?.id ?? id,
            createdAt: existing?.createdAt ?? report.createdAt ?? nowIso,
            updatedAt: nowIso,
          };
          const totals = computeWeekendFinancialTotals(nextReport);
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || nextReport.preparedByName,
            {
              entity_type: 'weekend_financial_report',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: nextReport.id,
              parent_record_id: nextReport.weekendId,
              action: existing ? 'UPDATE' : 'CREATE',
              old_data: existing
                ? {
                    status: existing.status,
                    totalWeekendTake: computeWeekendFinancialTotals(existing).totalWeekendTake,
                    totalExpenses: computeWeekendFinancialTotals(existing).totalExpenses,
                  }
                : null,
              new_data: {
                status: nextReport.status,
                totalWeekendTake: totals.totalWeekendTake,
                totalExpenses: totals.totalExpenses,
                netFinancialPosition: totals.netFinancialPosition,
              },
            }
          );
          return {
            weekendFinancialReports: existing
              ? state.weekendFinancialReports.map((r) =>
                  r.id === existing.id ? nextReport : r
                )
              : [nextReport, ...state.weekendFinancialReports],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return id;
      },
      toggleFinancialTeamSignOff: (reportId, slot, signerName) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const patch: Partial<WeekendFinancialReport> = {};

          if (slot === 'admin') {
            patch.adminSignerName = signerName.trim() || existing.adminSignerName;
            patch.signedByAdminAt = existing.signedByAdminAt ? undefined : nowIso;
          } else if (slot === 'priest') {
            patch.priestSignerName = signerName.trim() || existing.priestSignerName;
            patch.signedByPriestAt = existing.signedByPriestAt ? undefined : nowIso;
          } else if (slot === 'setter_1') {
            patch.setter1SignerName = signerName.trim() || existing.setter1SignerName;
            patch.signedBySetter1At = existing.signedBySetter1At ? undefined : nowIso;
          } else if (slot === 'setter_2') {
            patch.setter2SignerName = signerName.trim() || existing.setter2SignerName;
            patch.signedBySetter2At = existing.signedBySetter2At ? undefined : nowIso;
          } else if (slot === 'setter_3') {
            patch.setter3SignerName = signerName.trim() || existing.setter3SignerName;
            patch.signedBySetter3At = existing.signedBySetter3At ? undefined : nowIso;
          }

          const provisional: WeekendFinancialReport = {
            ...existing,
            ...patch,
            updatedAt: nowIso,
          };
          const totals = computeWeekendFinancialTotals(provisional);
          let nextStatus = provisional.status;
          if (provisional.status === 'draft' || provisional.status === 'returned_for_revision') {
            if (totals.allTeamCertified) nextStatus = 'certified_by_team';
          } else if (provisional.status === 'certified_by_team' && !totals.allTeamCertified) {
            nextStatus = 'draft';
          }

          const updated: WeekendFinancialReport = {
            ...provisional,
            status: nextStatus,
          };

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || signerName,
            {
              entity_type: 'weekend_financial_report',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { slot, status: existing.status },
              new_data: { slot, signerName, status: updated.status },
            }
          );

          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      submitWeekendFinancialReport: (reportId, submittedByName) => {
        let result: { ok: boolean; error?: string } = { ok: false, error: 'Report not found.' };
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;

          if (!existing.confidentialityAcknowledged) {
            result = {
              ok: false,
              error:
                'Please affirm the Talk 12 Love Offering closed-door confidentiality before submitting.',
            };
            return state;
          }

          const totals = computeWeekendFinancialTotals(existing);
          if (!totals.allTeamCertified) {
            result = {
              ok: false,
              error:
                'All Presenting Team members (Admin Couple, Team Priest, 1st Setter, 2nd Setter, and 3rd Setter) must digitally certify the report before submission.',
            };
            return state;
          }

          const nowIso = new Date().toISOString();
          const weekend = state.weekends.find((w) => w.id === existing.weekendId);
          const weekendCode = weekend
            ? weekend.title || `Batch #${weekend.batchNumber}`
            : existing.weekendId;

          const updated: WeekendFinancialReport = {
            ...existing,
            status: 'submitted',
            submittedAt: nowIso,
            submittedByName: submittedByName.trim() || existing.preparedByName,
            updatedAt: nowIso,
          };

          const notification: PortalNotification = {
            id: `notif-wfr-submit-${Date.now()}`,
            recipientRoles: ['pillar_structure', 'zet_couple', 'zet_priest'],
            eventType: 'general',
            title: `Weekend Financial Report Submitted — ${weekendCode}`,
            message: `${updated.submittedByName} submitted the certified Weekend Financial Report for ${weekendCode} (${weekend?.venueName ?? 'Diocese of Parañaque'}) for Finance Couple audit.`,
            applicantName: updated.submittedByName,
            weekendCode,
            href: '/structure/finance/weekends',
            channelsDispatched: ['in_app'],
            readByRoles: [],
            createdAt: nowIso,
          };

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || submittedByName,
            {
              entity_type: 'weekend_financial_report',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: {
                status: 'submitted',
                submittedByName: updated.submittedByName,
                submittedAt: nowIso,
                totalWeekendTake: totals.totalWeekendTake,
                totalExpenses: totals.totalExpenses,
                netFinancialPosition: totals.netFinancialPosition,
              },
            }
          );

          result = { ok: true };
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            portalNotifications: [notification, ...state.portalNotifications],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return result;
      },
      auditWeekendFinancialReport: (
        reportId,
        decision,
        auditorName,
        auditorProfileId,
        notes
      ) => {
        let result: { ok: boolean; error?: string } = { ok: false, error: 'Report not found.' };
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;

          if (decision === 'return' && !notes.trim()) {
            result = {
              ok: false,
              error: 'Please enter audit revision notes before returning the report to the Admin Couple.',
            };
            return state;
          }

          const nowIso = new Date().toISOString();
          const weekend = state.weekends.find((w) => w.id === existing.weekendId);
          const weekendCode = weekend
            ? weekend.title || `Batch #${weekend.batchNumber}`
            : existing.weekendId;
          const nextStatus =
            decision === 'approve' ? 'audited_approved' : 'returned_for_revision';
          const postedLedgerEntryId =
            decision === 'approve'
              ? existing.postedLedgerEntryId || `led-wfr-${existing.weekendId}`
              : existing.postedLedgerEntryId;

          const updated: WeekendFinancialReport = {
            ...existing,
            status: nextStatus,
            financeAuditedBy: auditorProfileId,
            financeAuditedByName: auditorName,
            financeAuditNotes: notes.trim() || existing.financeAuditNotes,
            auditedAt: nowIso,
            postedLedgerEntryId,
            updatedAt: nowIso,
          };

          const computedTotals = computeWeekendFinancialTotals(updated);
          const netPos = computedTotals.netFinancialPosition;

          // Automatically post (or idempotently update) the audited net Excess/(Deficit)
          // into the Diocesan Treasury Ledger when Finance marks the report Audited ✓
          let nextLedgerEntries = state.ledgerEntries;
          if (decision === 'approve' && postedLedgerEntryId) {
            const postedEntry: WeekendLedgerEntry = {
              id: postedLedgerEntryId,
              weekendId: existing.weekendId,
              entryType: netPos >= 0 ? 'income' : 'expense',
              category: netPos >= 0 ? 'love_offering' : 'hotel_venue',
              description: `${weekendCode} — Audited Weekend Net ${
                netPos >= 0 ? 'Excess' : 'Deficit'
              } (Take ₱${computedTotals.totalWeekendTake.toLocaleString('en-PH')} less Expenses ₱${computedTotals.totalExpenses.toLocaleString('en-PH')})`,
              amount: Math.abs(Math.round(netPos)),
              recordedAt: nowIso.slice(0, 10),
            };
            const alreadyPosted = state.ledgerEntries.some(
              (entry) => entry.id === postedLedgerEntryId
            );
            nextLedgerEntries = alreadyPosted
              ? state.ledgerEntries.map((entry) =>
                  entry.id === postedLedgerEntryId ? postedEntry : entry
                )
              : [postedEntry, ...state.ledgerEntries];
          }

          const notification: PortalNotification = {
            id: `notif-wfr-audit-${Date.now()}`,
            recipientRoles: ['pillar_weekend', 'zet_couple'],
            eventType: 'general',
            title:
              decision === 'approve'
                ? `Financial Report Audited & Posted to Treasury — ${weekendCode}`
                : `Financial Report Returned for Revision — ${weekendCode}`,
            message:
              decision === 'approve'
                ? `${auditorName} audited and approved the ${weekendCode} Weekend Financial Report and posted the net position to the Diocesan Treasury Ledger.`
                : `${auditorName} returned the ${weekendCode} Weekend Financial Report with notes: ${notes.trim()}`,
            applicantName: auditorName,
            weekendCode,
            href: '/structure/finance/weekends',
            channelsDispatched: ['in_app'],
            readByRoles: [],
            createdAt: nowIso,
          };

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || auditorName,
            {
              entity_type: 'weekend_financial_report',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: reportId,
              parent_record_id: existing.weekendId,
              action: 'UPDATE',
              old_data: { status: existing.status },
              new_data: {
                status: nextStatus,
                financeAuditedByName: auditorName,
                financeAuditNotes: updated.financeAuditNotes,
                auditedAt: nowIso,
                postedLedgerEntryId: decision === 'approve' ? postedLedgerEntryId : undefined,
                netWeekendFinancialPosition: netPos,
              },
            }
          );

          result = { ok: true };
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            ledgerEntries: nextLedgerEntries,
            portalNotifications: [notification, ...state.portalNotifications],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return result;
      },
      toggleFinancialCheckCleared: (reportId, checkId) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const targetCheck = existing.checks.find((c) => c.id === checkId);
          if (!targetCheck) return state;
          const nowIso = new Date().toISOString();
          const nextCleared = !targetCheck.cleared;
          const updated: WeekendFinancialReport = {
            ...existing,
            checks: existing.checks.map((c) =>
              c.id === checkId ? { ...c, cleared: nextCleared } : c
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_check',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: checkId,
              parent_record_id: reportId,
              action: 'UPDATE',
              old_data: { cleared: targetCheck.cleared, checkNumber: targetCheck.checkNumber },
              new_data: {
                cleared: nextCleared,
                checkNumber: targetCheck.checkNumber,
                amount: targetCheck.amount,
              },
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      toggleFinancialPledgeFulfilled: (reportId, pledgeId) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const targetPledge = existing.pledges.find((p) => p.id === pledgeId);
          if (!targetPledge) return state;
          const nowIso = new Date().toISOString();
          const nextFulfilled = !targetPledge.isFulfilled;
          const updated: WeekendFinancialReport = {
            ...existing,
            pledges: existing.pledges.map((p) =>
              p.id === pledgeId ? { ...p, isFulfilled: nextFulfilled } : p
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_pledge',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: pledgeId,
              parent_record_id: reportId,
              action: 'UPDATE',
              old_data: { isFulfilled: targetPledge.isFulfilled },
              new_data: {
                isFulfilled: nextFulfilled,
                amount: targetPledge.amount,
              },
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      attachReportExpenseReceipt: (reportId, expenseKey, attachment) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const prevMap = existing.expenseReceipts ?? {};
          const prevList = prevMap[expenseKey] ?? [];
          const nextList = [...prevList.filter((a) => a.id !== attachment.id), attachment].slice(0, 10);
          const updated: WeekendFinancialReport = {
            ...existing,
            expenseReceipts: { ...prevMap, [expenseKey]: nextList },
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_receipt',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: attachment.id,
              parent_record_id: reportId,
              action: 'CREATE',
              old_data: null,
              new_data: {
                expenseKey,
                fileName: attachment.fileName,
                path: attachment.path,
              },
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      removeReportExpenseReceipt: (reportId, expenseKey, attachmentId) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const prevMap = existing.expenseReceipts ?? {};
          const prevList = prevMap[expenseKey] ?? [];
          const removed = prevList.find((a) => a.id === attachmentId);
          const nextList = prevList.filter((a) => a.id !== attachmentId);
          const updated: WeekendFinancialReport = {
            ...existing,
            expenseReceipts: { ...prevMap, [expenseKey]: nextList },
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_receipt',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: attachmentId,
              parent_record_id: reportId,
              action: 'DELETE',
              old_data: removed ? { expenseKey, fileName: removed.fileName } : { expenseKey },
              new_data: null,
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      attachReportCheckReceipt: (reportId, checkId, attachment) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const updated: WeekendFinancialReport = {
            ...existing,
            checks: existing.checks.map((c) =>
              c.id === checkId
                ? {
                    ...c,
                    attachments: [
                      ...(c.attachments ?? []).filter((a) => a.id !== attachment.id),
                      attachment,
                    ].slice(0, 6),
                  }
                : c
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_check_receipt',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: attachment.id,
              parent_record_id: `${reportId}:${checkId}`,
              action: 'CREATE',
              old_data: null,
              new_data: { checkId, fileName: attachment.fileName },
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      removeReportCheckReceipt: (reportId, checkId, attachmentId) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const updated: WeekendFinancialReport = {
            ...existing,
            checks: existing.checks.map((c) =>
              c.id === checkId
                ? {
                    ...c,
                    attachments: (c.attachments ?? []).filter((a) => a.id !== attachmentId),
                  }
                : c
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_check_receipt',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: attachmentId,
              parent_record_id: `${reportId}:${checkId}`,
              action: 'DELETE',
              old_data: { checkId, attachmentId },
              new_data: null,
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      attachReportPledgeReceipt: (reportId, pledgeId, attachment) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const updated: WeekendFinancialReport = {
            ...existing,
            pledges: existing.pledges.map((p) =>
              p.id === pledgeId
                ? {
                    ...p,
                    attachments: [
                      ...(p.attachments ?? []).filter((a) => a.id !== attachment.id),
                      attachment,
                    ].slice(0, 6),
                  }
                : p
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_pledge_receipt',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: attachment.id,
              parent_record_id: `${reportId}:${pledgeId}`,
              action: 'CREATE',
              old_data: null,
              new_data: { pledgeId, fileName: attachment.fileName },
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      removeReportPledgeReceipt: (reportId, pledgeId, attachmentId) =>
        set((state) => {
          const existing = state.weekendFinancialReports.find((r) => r.id === reportId);
          if (!existing) return state;
          const nowIso = new Date().toISOString();
          const updated: WeekendFinancialReport = {
            ...existing,
            pledges: existing.pledges.map((p) =>
              p.id === pledgeId
                ? {
                    ...p,
                    attachments: (p.attachments ?? []).filter((a) => a.id !== attachmentId),
                  }
                : p
            ),
            updatedAt: nowIso,
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_financial_pledge_receipt',
              tab_name: 'Weekend_Financial_Reports',
              entry_id: attachmentId,
              parent_record_id: `${reportId}:${pledgeId}`,
              action: 'DELETE',
              old_data: { pledgeId, attachmentId },
              new_data: null,
            }
          );
          return {
            weekendFinancialReports: state.weekendFinancialReports.map((r) =>
              r.id === reportId ? updated : r
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      // Weekend Staging Sub-Portal & T-60 Collaborative Command Center (Migration 025)
      weekendStagingCockpits: SEED_WEEKEND_STAGING_COCKPITS,
      weekendPreTeamDiscernments: [],
      ensureWeekendStagingCockpit: (weekendId) =>
        set((state) => {
          if (state.weekendStagingCockpits.some((c) => c.weekendId === weekendId)) {
            return state;
          }
          const weekend = state.weekends.find((w) => w.id === weekendId);
          if (!weekend) return state;
          const created = createDefaultStagingCockpit(weekend, state.weekendTeams);
          return {
            weekendStagingCockpits: [created, ...state.weekendStagingCockpits],
          };
        }),
      updateWeekendStagingCockpit: (weekendId, patch) =>
        set((state) => {
          const weekend = state.weekends.find((w) => w.id === weekendId);
          const existing =
            state.weekendStagingCockpits.find((c) => c.weekendId === weekendId) ??
            (weekend ? createDefaultStagingCockpit(weekend, state.weekendTeams) : null);
          if (!existing) return state;

          const nowIso = new Date().toISOString();
          const updated: WeekendStagingCockpit = {
            ...existing,
            ...patch,
            updatedAt: nowIso,
          };
          const existsInList = state.weekendStagingCockpits.some(
            (c) => c.weekendId === weekendId
          );
          return {
            weekendStagingCockpits: existsInList
              ? state.weekendStagingCockpits.map((c) =>
                  c.weekendId === weekendId ? updated : c
                )
              : [updated, ...state.weekendStagingCockpits],
          };
        }),
      updateStagingTalkReadiness: (weekendId, talkNumber, patch) =>
        set((state) => {
          const weekend = state.weekends.find((w) => w.id === weekendId);
          const existing =
            state.weekendStagingCockpits.find((c) => c.weekendId === weekendId) ??
            (weekend ? createDefaultStagingCockpit(weekend, state.weekendTeams) : null);
          if (!existing) return state;

          const nowIso = new Date().toISOString();
          const updatedTalks = existing.talks.map((t) => {
            if (t.talkNumber !== talkNumber) return t;
            const nextStatus = patch.status ?? t.status;
            const certified =
              patch.certifiedByWorkshopper !== undefined
                ? patch.certifiedByWorkshopper
                : nextStatus === 'certified_locked';
            return {
              ...t,
              ...patch,
              status: certified && patch.status === undefined ? 'certified_locked' : nextStatus,
              certifiedByWorkshopper: certified,
              certifiedAt: certified ? patch.certifiedAt ?? t.certifiedAt ?? nowIso : undefined,
            };
          });
          const updated: WeekendStagingCockpit = {
            ...existing,
            talks: updatedTalks,
            updatedAt: nowIso,
          };
          const existsInList = state.weekendStagingCockpits.some(
            (c) => c.weekendId === weekendId
          );
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'weekend_talk_readiness',
              tab_name: 'Weekend_Staging_Cockpits',
              entry_id: `${existing.id}-talk-${talkNumber}`,
              parent_record_id: weekendId,
              action: 'UPDATE',
              old_data: {
                status: existing.talks.find((t) => t.talkNumber === talkNumber)?.status,
              },
              new_data: {
                talkNumber,
                status: updatedTalks.find((t) => t.talkNumber === talkNumber)?.status,
                workshopperCoupleName: updatedTalks.find((t) => t.talkNumber === talkNumber)
                  ?.workshopperCoupleName,
              },
            }
          );
          return {
            weekendStagingCockpits: existsInList
              ? state.weekendStagingCockpits.map((c) =>
                  c.weekendId === weekendId ? updated : c
                )
              : [updated, ...state.weekendStagingCockpits],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      toggleStagingKitItem: (weekendId, itemId, verifierName) =>
        set((state) => {
          const weekend = state.weekends.find((w) => w.id === weekendId);
          const existing =
            state.weekendStagingCockpits.find((c) => c.weekendId === weekendId) ??
            (weekend ? createDefaultStagingCockpit(weekend, state.weekendTeams) : null);
          if (!existing) return state;

          const nowIso = new Date().toISOString();
          const nextKitItems = existing.kitItems.map((item) =>
            item.id === itemId
              ? {
                  ...item,
                  verified: !item.verified,
                  verifiedBy: !item.verified ? verifierName : undefined,
                  verifiedAt: !item.verified ? nowIso : undefined,
                }
              : item
          );
          const paraphernaliaAll = nextKitItems
            .filter((i) => i.group === 'paraphernalia')
            .every((i) => i.verified);
          const liturgyAll = nextKitItems
            .filter((i) => i.group === 'liturgy')
            .every((i) => i.verified);

          const updated: WeekendStagingCockpit = {
            ...existing,
            kitItems: nextKitItems,
            paraphernaliaKitVerified: paraphernaliaAll,
            liturgyKitVerified: liturgyAll,
            updatedAt: nowIso,
          };
          const existsInList = state.weekendStagingCockpits.some(
            (c) => c.weekendId === weekendId
          );
          return {
            weekendStagingCockpits: existsInList
              ? state.weekendStagingCockpits.map((c) =>
                  c.weekendId === weekendId ? updated : c
                )
              : [updated, ...state.weekendStagingCockpits],
          };
        }),
      setStagingScriptsLockedByZet: (weekendId, approverName, locked) =>
        set((state) => {
          const weekend = state.weekends.find((w) => w.id === weekendId);
          const existing =
            state.weekendStagingCockpits.find((c) => c.weekendId === weekendId) ??
            (weekend ? createDefaultStagingCockpit(weekend, state.weekendTeams) : null);
          if (!existing) return state;

          const nowIso = new Date().toISOString();
          const updated: WeekendStagingCockpit = {
            ...existing,
            scriptsLockedByZet: locked,
            scriptsLockedAt: locked ? nowIso : undefined,
            scriptsLockedByName: locked ? approverName : undefined,
            updatedAt: nowIso,
          };
          const existsInList = state.weekendStagingCockpits.some(
            (c) => c.weekendId === weekendId
          );
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || approverName,
            {
              entity_type: 'weekend_staging_cockpit',
              tab_name: 'Weekend_Staging_Cockpits',
              entry_id: existing.id,
              parent_record_id: weekendId,
              action: 'UPDATE',
              old_data: { scriptsLockedByZet: existing.scriptsLockedByZet },
              new_data: { scriptsLockedByZet: locked, scriptsLockedByName: approverName },
            }
          );
          return {
            weekendStagingCockpits: existsInList
              ? state.weekendStagingCockpits.map((c) =>
                  c.weekendId === weekendId ? updated : c
                )
              : [updated, ...state.weekendStagingCockpits],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      setStagingZetFinalFlightApproved: (weekendId, approverName, approved) =>
        set((state) => {
          const weekend = state.weekends.find((w) => w.id === weekendId);
          const existing =
            state.weekendStagingCockpits.find((c) => c.weekendId === weekendId) ??
            (weekend ? createDefaultStagingCockpit(weekend, state.weekendTeams) : null);
          if (!existing) return state;

          const nowIso = new Date().toISOString();
          const updated: WeekendStagingCockpit = {
            ...existing,
            zetFinalFlightApproved: approved,
            zetFinalFlightApprovedAt: approved ? nowIso : undefined,
            zetFinalFlightApprovedBy: approved ? approverName : undefined,
            updatedAt: nowIso,
          };
          const existsInList = state.weekendStagingCockpits.some(
            (c) => c.weekendId === weekendId
          );
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || approverName,
            {
              entity_type: 'weekend_staging_cockpit',
              tab_name: 'Weekend_Staging_Cockpits',
              entry_id: existing.id,
              parent_record_id: weekendId,
              action: 'UPDATE',
              old_data: { zetFinalFlightApproved: existing.zetFinalFlightApproved },
              new_data: { zetFinalFlightApproved: approved, approverName },
            }
          );
          return {
            weekendStagingCockpits: existsInList
              ? state.weekendStagingCockpits.map((c) =>
                  c.weekendId === weekendId ? updated : c
                )
              : [updated, ...state.weekendStagingCockpits],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      castPreTeamDiscernmentVote: (payload) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const existing = state.weekendPreTeamDiscernments.find(
            (v) =>
              v.weekendId === payload.weekendId &&
              v.candidateId === payload.candidateId &&
              v.voterSlot === payload.voterSlot
          );
          const nextVote: WeekendPreTeamDiscernmentVote = {
            id:
              existing?.id ??
              `ptv-${payload.weekendId}-${payload.candidateId}-${payload.voterSlot}`,
            weekendId: payload.weekendId,
            candidateId: payload.candidateId,
            voterSlot: payload.voterSlot,
            voterProfileId: payload.voterProfileId,
            voterName: payload.voterName,
            vote: payload.vote,
            pastoralComments: payload.pastoralComments?.trim() || undefined,
            createdAt: nowIso,
          };
          // Audit log records submission event without exposing confidential ballot value
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || payload.voterName,
            {
              entity_type: 'weekend_preteam_discernment',
              tab_name: 'Weekend_PreTeam_Discernments',
              entry_id: nextVote.id,
              parent_record_id: payload.weekendId,
              action: existing ? 'UPDATE' : 'CREATE',
              old_data: existing ? { submitted: true } : null,
              new_data: {
                candidateId: payload.candidateId,
                voterSlot: payload.voterSlot,
                ballotStatus: 'sealed',
              },
            }
          );
          return {
            weekendPreTeamDiscernments: existing
              ? state.weekendPreTeamDiscernments.map((v) =>
                  v.id === existing.id ? nextVote : v
                )
              : [nextVote, ...state.weekendPreTeamDiscernments],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      preWeekendTasks: SEED_PRE_WEEKEND_TASKS,
      updatePreWeekendTaskStatus: (id, status) =>
        set((state) => ({
          preWeekendTasks: state.preWeekendTasks.map((t) =>
            t.id === id
              ? {
                  ...t,
                  status,
                  completedAt: status === 'completed' ? new Date().toISOString().slice(0, 10) : undefined,
                }
              : t
          ),
        })),
      addPreWeekendTask: (task) =>
        set((state) => ({
          preWeekendTasks: [...state.preWeekendTasks, { ...task, id: `pwt-${Date.now()}` }],
        })),

      palancaManifests: [],
      togglePalancaManifestFlag: (candidateId, field) =>
        set((state) => ({
          palancaManifests: state.palancaManifests.map((m) =>
            m.candidateId === candidateId ? { ...m, [field]: !m[field] } : m
          ),
        })),
      updateFamilyLettersCount: (candidateId, count) =>
        set((state) => ({
          palancaManifests: state.palancaManifests.map((m) =>
            m.candidateId === candidateId ? { ...m, familyLettersCount: Math.max(0, count) } : m
          ),
        })),

      prayerCouplePairings: [],
      togglePrayerGuidelinesSent: (candidateId) =>
        set((state) => ({
          prayerCouplePairings: state.prayerCouplePairings.map((p) =>
            p.candidateId === candidateId ? { ...p, guidelinesSent: !p.guidelinesSent } : p
          ),
        })),

      libraryDocuments: SEED_LIBRARY_DOCUMENTS,
      addLibraryDocument: (doc) =>
        set((state) => {
          const created: LibraryDocument = {
            ...doc,
            id: `lib-${Date.now()}`,
            updatedAt: new Date().toISOString().slice(0, 10),
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'library_document',
              entry_id: created.id,
              action: 'CREATE',
              old_data: null,
              new_data: created as unknown as Record<string, unknown>,
            }
          );
          return {
            libraryDocuments: [created, ...state.libraryDocuments],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      updateLibraryDocument: (id, patch) =>
        set((state) => {
          const prev = state.libraryDocuments.find((d) => d.id === id);
          const nextDocs = state.libraryDocuments.map((d) =>
            d.id === id
              ? { ...d, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
              : d
          );
          const next = nextDocs.find((d) => d.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'library_document',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            libraryDocuments: nextDocs,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      deleteLibraryDocument: (id) =>
        set((state) => {
          const prev = state.libraryDocuments.find((d) => d.id === id);
          const auditEntry = prev
            ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                entity_type: 'library_document',
                entry_id: id,
                action: 'DELETE',
                old_data: prev as unknown as Record<string, unknown>,
                new_data: null,
              })
            : null;
          return {
            libraryDocuments: state.libraryDocuments.filter((d) => d.id !== id),
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),

      // Auth Session & Master ZET Onboarding (Master ZET credentials verified strictly server-side via /api/auth/login)
      isAuthenticated: false,
      authEmail: '',
      isProfileCompleted: true,
      registeredAccounts: [],
      setAuthenticatedSession: ({ email, role, profileId }) =>
        set((state) => ({
          isAuthenticated: true,
          authEmail: email,
          authenticatedRole: role,
          activeRole: role,
          testRolePresetId: null,
          claimedProfileId: profileId || null,
          communityProfiles: profileId
            ? state.communityProfiles.map((p) =>
                p.id === profileId && !p.husbandEmail && p.entityType === 'couple'
                  ? { ...p, husbandEmail: email }
                  : p
              )
            : state.communityProfiles,
        })),
      verifyLocalRegisteredAccount: (email, password) => {
        const normalized = email.trim().toLowerCase();
        const acct = get().registeredAccounts.find(
          (a) => a.email.toLowerCase() === normalized
        );
        if (!acct) {
          return { found: false, ok: false };
        }
        if (!verifyAccountPassword(normalized, password, acct.password)) {
          return {
            found: true,
            ok: false,
            error: 'Incorrect password for this account. Please try again.',
          };
        }
        const linkedProfile = get().communityProfiles.find(
          (p) => p.id === acct.profileId
        );
        if (!linkedProfile) {
          return {
            found: true,
            ok: false,
            error:
              'We could not find an approved WWME DOP roster record for this account. Please register or contact the Secretariat.',
          };
        }
        if (linkedProfile.approvalStatus === 'pending_review') {
          return {
            found: true,
            ok: false,
            error: `Your profile (${linkedProfile.displayName}) is currently pending verification by our Continuity Pillar & ZET. We will notify you by email once your account is approved and live.`,
          };
        }
        if (linkedProfile.approvalStatus === 'rejected') {
          return {
            found: true,
            ok: false,
            error:
              'Your registration could not be verified at this time. Please reach out to the WWME DOP Secretariat or ZET for assistance.',
          };
        }
        const resolvedFromProfile = resolvePortalRoleForProfile(
          linkedProfile,
          get().ecclesialMandates,
          get().weekendTeams
        );
        const effectiveRole: UserRole =
          acct.role === 'zet_couple' ? 'zet_couple' : resolvedFromProfile;
        const upgradedHash = hashAccountPassword(normalized, password);
        set((state) => ({
          isAuthenticated: true,
          authEmail: acct.email,
          authenticatedRole: effectiveRole,
          activeRole: effectiveRole,
          claimedProfileId: acct.profileId,
          registeredAccounts:
            acct.password !== upgradedHash || acct.role !== effectiveRole
              ? state.registeredAccounts.map((a) =>
                  a.email.toLowerCase() === normalized
                    ? { ...a, password: upgradedHash, role: effectiveRole }
                    : a
                )
              : state.registeredAccounts,
        }));
        return { found: true, ok: true, role: effectiveRole };
      },
      logout: () => {
        if (typeof window !== 'undefined') {
          void fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
          void firebaseSignOut(firebaseAuth).catch(() => {});
          try {
            window.localStorage.removeItem('wwme-ph-portal-live-v1');
          } catch {
            // Ignore storage errors in private browsing modes
          }
        }
        set((state) => ({
          isAuthenticated: false,
          authEmail: '',
          activeRole: 'encountered_member',
          authenticatedRole: 'encountered_member',
          claimedProfileId: null,
          communityProfiles: state.communityProfiles.map(sanitizeProfileForPublic),
          registeredAccounts: [],
          ledgerEntries: [],
          ticketCampaigns: [],
          ticketAssignments: [],
          weekendFinancialReports: [],
          weekendAdminReports: [],
          safeguardingIncidents: [],
          safeguardingAudits: [],
          pastoralCareAlerts: [],
          weekendPreTeamDiscernments: [],
          auditLogs: [],
          boardInvitations: [],
          pillarInvitations: [],
          boardAccountClaims: [],
          pillarSubmissions: [],
          candidateReferrals: [],
          portalNotifications: [],
        }));
      },
      eventPhotos: [],
      addEventPhoto: (photo) => {
        const id = `evp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const nowIso = new Date().toISOString();
        set((state) => ({
          eventPhotos: [
            {
              ...photo,
              id,
              uploadedAt: nowIso,
            },
            ...(state.eventPhotos ?? []),
          ],
        }));
        return id;
      },
      updateEventPhoto: (id, patch) =>
        set((state) => ({
          eventPhotos: (state.eventPhotos ?? []).map((p) =>
            p.id === id ? { ...p, ...patch } : p
          ),
        })),
      deleteEventPhoto: (id) =>
        set((state) => ({
          eventPhotos: (state.eventPhotos ?? []).filter((p) => p.id !== id),
        })),
      setProfilePhotoPath: (profileId, photoPath) =>
        set((state) => ({
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === profileId
              ? {
                  ...p,
                  photoPath,
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : p
          ),
        })),
      presenterAvailabilities: [],
      submitPresenterAvailability: (entry) => {
        const id = `avail-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const nowIso = new Date().toISOString();
        const wk = get().weekends.find((w) => w.id === entry.weekendId);
        const wkLabel = wk ? wk.title || wk.startDate : entry.weekendId;
        const roleLabel =
          entry.rolePreferred === 'presenting_priest'
            ? 'Presenting Priest'
            : entry.rolePreferred === 'admin_couple'
            ? 'Admin Couple'
            : 'Presenting Couple';
        set((state) => ({
          presenterAvailabilities: [
            { ...entry, id, status: 'submitted', createdAt: nowIso },
            ...(state.presenterAvailabilities ?? []),
          ],
          portalNotifications: [
            {
              id: `notif-avail-${Date.now()}`,
              recipientRoles: ['zet_couple', 'zet_priest', 'pillar_teams'] as BoardNotificationRoleKey[],
              eventType: 'general' as const,
              title: `Presenter Availability: ${entry.presenterName}`,
              message: `${entry.presenterName} expressed availability to serve as ${roleLabel} for ${wkLabel}${
                entry.preferredTalkSet && entry.preferredTalkSet !== 'any'
                  ? ` (${entry.preferredTalkSet.toUpperCase().replace('_', ' ')})`
                  : ''
              }.`,
              applicantName: entry.presenterName,
              href: '/teams',
              channelsDispatched: ['in_app'] as BoardNotificationChannel[],
              readByRoles: [],
              createdAt: nowIso,
            },
            ...state.portalNotifications,
          ].slice(0, 100),
        }));
        return id;
      },
      candidateReferrals: [],
      submitCandidateReferral: (entry) => {
        const id = `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const nowIso = new Date().toISOString();
        const prospectName =
          entry.prospectType === 'clergy_religious'
            ? entry.clergyName || 'Priest / Religious'
            : [entry.husbandName, entry.wifeName].filter(Boolean).join(' ❤️ ') || 'Candidate Couple';
        const wk = entry.targetWeekendId
          ? get().weekends.find((w) => w.id === entry.targetWeekendId)
          : undefined;
        set((state) => ({
          candidateReferrals: [
            {
              ...entry,
              id,
              status: 'submitted_to_pillar_1',
              flaggedPillars: ['pillar_weekend', 'pillar_community'],
              createdAt: nowIso,
            },
            ...(state.candidateReferrals ?? []),
          ],
          portalNotifications: [
            {
              id: `notif-ref-${Date.now()}`,
              recipientRoles: ['zet_couple', 'zet_priest', 'pillar_weekend', 'pillar_community'] as BoardNotificationRoleKey[],
              eventType: 'weekend_registration' as const,
              title: `Pass on the Light Referral: ${prospectName}`,
              message: `${entry.referringName} invited ${prospectName}${
                wk ? ` for ${wk.title || wk.startDate}` : ''
              }. Flagged for Pillar 1 (follow-up) and Pillar 3 (inviting momentum).`,
              applicantName: prospectName,
              href: '/weekend',
              channelsDispatched: ['in_app'] as BoardNotificationChannel[],
              readByRoles: [],
              createdAt: nowIso,
            },
            ...state.portalNotifications,
          ].slice(0, 100),
        }));
        return id;
      },
      updateCandidateReferral: (id, patch) =>
        set((state) => ({
          candidateReferrals: (state.candidateReferrals ?? []).map((r) =>
            r.id === id ? { ...r, ...patch } : r
          ),
        })),
      activeDialect: 'english',
      setActiveDialect: (dialect) =>
        set((state) => ({
          activeDialect: dialect,
          communityProfiles: state.claimedProfileId
            ? state.communityProfiles.map((p) =>
                p.id === state.claimedProfileId
                  ? { ...p, spokenDialect: dialect, updatedAt: new Date().toISOString().slice(0, 10) }
                  : p
              )
            : state.communityProfiles,
        })),
      completeFirstTimeZetSetup: (patch) =>
        set((state) => ({
          isProfileCompleted: true,
          claimedProfileId: 'cp-master-zet',
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === 'cp-master-zet'
              ? {
                  ...p,
                  ...patch,
                  approvalStatus: 'approved',
                  isClaimed: true,
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : p
          ),
        })),

      communityProfiles: CLEAN_SLATE_COMMUNITY_PROFILES,
      claimedProfileId: 'cp-master-zet',
      setClaimedProfileId: (id) => set({ claimedProfileId: id }),
      addCommunityProfile: (profile) => {
        const stateBefore = get();
        const created: CommunityProfile = {
          ...profile,
          approvalStatus: profile.approvalStatus ?? 'approved',
          id: `cp-${Date.now()}`,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'community_profile',
              entry_id: created.id,
              action: 'CREATE',
              old_data: null,
              new_data: created as unknown as Record<string, unknown>,
            }
          );
          return {
            communityProfiles: [created, ...state.communityProfiles],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        if (typeof window !== 'undefined') {
          fetch('/api/sheets/roster', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'CREATE',
              record_id: created.id,
              entityType: created.entityType,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              profile: created,
              old_data: null,
              new_data: created,
            }),
          }).catch(() => {});
        }
      },
      mergeSheetCommunityProfiles: (incoming) => {
        const normalizeKey = (value: string) =>
          value
            .toLowerCase()
            .replace(/[❤️♥❤&+]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const today = new Date().toISOString().slice(0, 10);
        const current = get().communityProfiles;
        const byId = new Map<string, number>();
        const byName = new Map<string, number>();
        const next = [...current];
        next.forEach((p, idx) => {
          byId.set(p.id, idx);
          byName.set(normalizeKey(p.displayName), idx);
        });

        let addedCount = 0;
        let updatedCount = 0;
        const touchedProfiles: CommunityProfile[] = [];

        for (const item of incoming) {
          if (!item.displayName?.trim()) continue;
          const nameKey = normalizeKey(item.displayName);
          const matchIdx = byId.get(item.id) ?? byName.get(nameKey);

          if (matchIdx !== undefined) {
            const existing = next[matchIdx];
            // Merge only non-empty directory fields without clobbering claimed/voluntary PII
            const patch: Partial<CommunityProfile> = {};
            const copyIfPresent = <K extends keyof CommunityProfile>(key: K) => {
              const val = item[key];
              if (typeof val === 'string' && val.trim() && val.trim() !== existing[key]) {
                patch[key] = val.trim() as unknown as CommunityProfile[K];
              }
            };
            copyIfPresent('displayName');
            copyIfPresent('homeParish');
            copyIfPresent('vicariate');
            if (typeof item.batchNumber === 'number' && item.batchNumber !== existing.batchNumber) {
              patch.batchNumber = item.batchNumber;
            }
            copyIfPresent('weekendDate');
            copyIfPresent('originalWeekendVenue');
            copyIfPresent('loveCircleId');
            copyIfPresent('memberStatus');
            copyIfPresent('husbandFirstName');
            copyIfPresent('husbandLastName');
            copyIfPresent('husbandNickname');
            copyIfPresent('husbandEmail');
            copyIfPresent('wifeFirstName');
            copyIfPresent('wifeLastName');
            copyIfPresent('wifeNickname');
            copyIfPresent('wifeEmail');
            copyIfPresent('churchWeddingDate');
            copyIfPresent('civilWeddingDate');
            copyIfPresent('religiousVocation');
            copyIfPresent('religiousOrder');
            copyIfPresent('currentAssignment');
            copyIfPresent('ordinationOrProfessionDate');
            copyIfPresent('clergyEmail');
            copyIfPresent('clergyNickname');
            copyIfPresent('clergyLastName');

            if (Object.keys(patch).length > 0) {
              const merged: CommunityProfile = {
                ...existing,
                ...patch,
                updatedAt: today,
              };
              next[matchIdx] = merged;
              updatedCount += 1;
              touchedProfiles.push(merged);
            }
          } else {
            const created: CommunityProfile = {
              id: item.id || `sheet-${Date.now()}-${addedCount}`,
              entityType: item.entityType,
              displayName: item.displayName.trim(),
              memberStatus: item.memberStatus ?? 'encountered',
              homeParish: item.homeParish || 'Diocese of Parañaque',
              vicariate: item.vicariate,
              batchNumber: item.batchNumber,
              weekendDate: item.weekendDate,
              originalWeekendVenue: item.originalWeekendVenue,
              loveCircleId: item.loveCircleId,
              dietaryRestrictions: item.dietaryRestrictions,
              medicalMobilityNotes: item.medicalMobilityNotes,
              emergencyContactName: item.emergencyContactName,
              husbandFirstName: item.husbandFirstName,
              husbandLastName: item.husbandLastName,
              husbandNickname: item.husbandNickname,
              husbandEmail: item.husbandEmail,
              husbandBirthDate: item.husbandBirthDate,
              husbandMessengerName: item.husbandMessengerName,
              wifeFirstName: item.wifeFirstName,
              wifeLastName: item.wifeLastName,
              wifeNickname: item.wifeNickname,
              wifeEmail: item.wifeEmail,
              wifeBirthDate: item.wifeBirthDate,
              wifeMessengerName: item.wifeMessengerName,
              churchWeddingDate: item.churchWeddingDate,
              civilWeddingDate: item.civilWeddingDate,
              religiousVocation: item.religiousVocation,
              religiousOrder: item.religiousOrder,
              currentAssignment: item.currentAssignment,
              ordinationOrProfessionDate: item.ordinationOrProfessionDate,
              clergyEmail: item.clergyEmail,
              clergyNickname: item.clergyNickname,
              clergyLastName: item.clergyLastName,
              clergyBirthDate: item.clergyBirthDate,
              clergyMessengerName: item.clergyMessengerName,
              consentGiven: false,
              directoryOptIn: false,
              mediaOptIn: false,
              isClaimed: false,
              approvalStatus: 'approved',
              updatedAt: today,
            };
            const newIdx = next.push(created) - 1;
            byId.set(created.id, newIdx);
            byName.set(nameKey, newIdx);
            addedCount += 1;
            touchedProfiles.push(created);
          }
        }

        if (addedCount > 0 || updatedCount > 0) {
          set({ communityProfiles: next });
        }
        return { addedCount, updatedCount, touchedProfiles };
      },
      updateCommunityProfile: (id, patch) => {
        const stateBefore = get();
        const prev = stateBefore.communityProfiles.find((p) => p.id === id);
        if (!prev) return;
        const next: CommunityProfile = {
          ...prev,
          ...patch,
          updatedAt: new Date().toISOString().slice(0, 10),
        };
        set((state) => {
          const nextProfiles = state.communityProfiles.map((p) => (p.id === id ? next : p));
          const oldNameLower = prev.displayName.toLowerCase();
          const nameChanged = prev.displayName !== next.displayName;
          const nextPhone =
            next.entityType === 'clergy_religious'
              ? next.clergyPhone ?? ''
              : next.husbandPhone || next.wifePhone || '';

          const nextRosters = nameChanged
            ? state.weekendRosters.map((r) =>
                r.participantId === id || r.participantName.toLowerCase() === oldNameLower
                  ? { ...r, participantName: next.displayName }
                  : r
              )
            : state.weekendRosters;

          const nextTeams = state.weekendTeams.map((t) =>
            t.coupleOrPriestName.toLowerCase() === oldNameLower
              ? {
                  ...t,
                  coupleOrPriestName: next.displayName,
                  contactPhone: nextPhone || t.contactPhone,
                }
              : t
          );

          const nextMandates = nameChanged
            ? state.ecclesialMandates.map((m) =>
                m.profileId === id || m.leaderDisplayName.toLowerCase() === oldNameLower
                  ? { ...m, leaderDisplayName: next.displayName }
                  : m
              )
            : state.ecclesialMandates;

          const nextPreTasks = nameChanged
            ? state.preWeekendTasks.map((pt) =>
                pt.assignedCoupleName.toLowerCase() === oldNameLower
                  ? { ...pt, assignedCoupleName: next.displayName }
                  : pt
              )
            : state.preWeekendTasks;

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'community_profile',
              entry_id: id,
              action: 'UPDATE',
              old_data: prev as unknown as Record<string, unknown>,
              new_data: next as unknown as Record<string, unknown>,
            }
          );
          return {
            communityProfiles: nextProfiles,
            weekendRosters: nextRosters,
            weekendTeams: nextTeams,
            ecclesialMandates: nextMandates,
            preWeekendTasks: nextPreTasks,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        if (typeof window !== 'undefined') {
          fetch('/api/sheets/roster', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'UPDATE',
              record_id: id,
              entityType: next.entityType,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              profile: next,
              old_data: prev,
              new_data: next,
            }),
          }).catch(() => {});
        }
      },
      eraseProfileContactField: (profileId, field) => {
        set((state) => {
          const prev = state.communityProfiles.find((p) => p.id === profileId);
          if (!prev) return state;
          const next: CommunityProfile = {
            ...prev,
            updatedAt: new Date().toISOString().slice(0, 10),
          };
          if (field === 'homeAddress') {
            delete next.homeAddress;
            delete next.addressConsentTimestamp;
            next.userProvidedAddress = false;
          } else {
            delete next[field];
            const stillHasPhone = Boolean(
              next.husbandPhone?.trim() || next.wifePhone?.trim() || next.clergyPhone?.trim()
            );
            if (!stillHasPhone) {
              delete next.phoneConsentTimestamp;
              next.userProvidedPhone = false;
            }
          }
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'privacy_erasure',
              tab_name: 'RA10173_Privacy',
              entry_id: profileId,
              action: 'UPDATE',
              old_data: { field, status: 'present' },
              new_data: { field, status: 'erased_by_member' },
            }
          );
          return {
            communityProfiles: state.communityProfiles.map((p) =>
              p.id === profileId ? next : p
            ),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
      },
      deleteCommunityProfile: (id) => {
        const stateBefore = get();
        const target = stateBefore.communityProfiles.find((p) => p.id === id);
        if (!target) return;
        set((state) => {
          const targetNameLower = target.displayName.toLowerCase();
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'community_profile',
              entry_id: id,
              action: 'DELETE',
              old_data: target as unknown as Record<string, unknown>,
              new_data: null,
            }
          );
          return {
            communityProfiles: state.communityProfiles.filter((p) => p.id !== id),
            weekendRosters: state.weekendRosters.filter(
              (r) => r.participantId !== id && r.participantName.toLowerCase() !== targetNameLower
            ),
            weekendTeams: state.weekendTeams.filter(
              (t) => t.coupleOrPriestName.toLowerCase() !== targetNameLower
            ),
            deletedProfileIds: Array.from(new Set([...state.deletedProfileIds, id])),
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        if (typeof window !== 'undefined') {
          fetch('/api/sheets/roster', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'DELETE',
              record_id: id,
              entityType: target.entityType,
              changed_by: stateBefore.authEmail || stateBefore.activeRole,
              old_data: target,
              new_data: null,
            }),
          }).catch(() => {});
        }
      },
      generateProfileClaimToken: (id) => {
        const token = generateClaimToken();
        const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();
        set((state) => ({
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  claimToken: token,
                  claimTokenExpiresAt: expiresAt,
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : p
          ),
        }));
        return token;
      },
      claimCommunityProfile: (id, userId, inviteId) => {
        const stateBefore = get();
        const target = stateBefore.communityProfiles.find((p) => p.id === id);
        const nowIso = new Date().toISOString();
        set((state) => ({
          claimedProfileId: id,
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  isClaimed: true,
                  claimedByUid: userId ?? p.claimedByUid ?? `usr-claimed-${id}`,
                  claimedByUserId: userId ?? `usr-claimed-${id}`,
                  claimedAt: nowIso,
                  redeemedInviteId: inviteId ?? p.redeemedInviteId,
                  claimToken: undefined,
                  claimTokenExpiresAt: undefined,
                  updatedAt: nowIso.slice(0, 10),
                }
              : p
          ),
          portalNotifications: target
            ? [
                {
                  id: `notif-claim-${Date.now()}`,
                  recipientRoles: ['zet_couple', 'zet_priest'] as BoardNotificationRoleKey[],
                  eventType: 'profile_change' as const,
                  title: `Roster Entry Claimed: ${target.displayName}`,
                  message: `${target.displayName} (${target.homeParish || 'Diocese of Parañaque'}) claimed their roster entry and activated their portal account.`,
                  applicantName: target.displayName,
                  href: '/roster',
                  channelsDispatched: ['email', 'in_app'] as BoardNotificationChannel[],
                  readByRoles: [],
                  createdAt: nowIso,
                },
                ...state.portalNotifications,
              ].slice(0, 100)
            : state.portalNotifications,
        }));
        if (target && typeof window !== 'undefined') {
          const prefs = get().boardNotificationPrefs;
          fetch('/api/notifications/account-claim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventKind: 'roster_claim',
              memberName: target.displayName,
              entityType: target.entityType,
              homeParish: target.homeParish,
              registeredEmail:
                target.husbandEmail || target.wifeEmail || target.clergyEmail,
              profileId: target.id,
              zetRecipients: [prefs.zet_couple, prefs.zet_priest].filter(Boolean),
            }),
          }).catch(() => {});
        }
      },
      unlinkClaimedProfile: (id) =>
        set((state) => ({
          claimedProfileId: state.claimedProfileId === id ? null : state.claimedProfileId,
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  isClaimed: false,
                  claimedByUid: null,
                  claimedByUserId: undefined,
                  claimedAt: null,
                  redeemedInviteId: undefined,
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : p
          ),
        })),
      registerNewMember: (profile, credentials) => {
        const normalizedEmail = credentials.email.trim().toLowerCase();
        const exists = get().registeredAccounts.some(
          (a) => a.email.toLowerCase() === normalizedEmail
        );
        if (exists) {
          return {
            ok: false,
            error: 'An account with this email address is already registered.',
          };
        }
        const profileId = `cp-reg-${Date.now()}`;
        const nowIso = new Date().toISOString();
        const newProfile: CommunityProfile = {
          ...profile,
          id: profileId,
          approvalStatus: 'pending_review',
          isClaimed: true,
          claimedByUserId: `usr-${profileId}`,
          claimedAt: nowIso,
          updatedAt: nowIso.slice(0, 10),
        };
        set((state) => ({
          communityProfiles: [newProfile, ...state.communityProfiles],
          registeredAccounts: [
            ...state.registeredAccounts,
            {
              email: normalizedEmail,
              password: hashAccountPassword(normalizedEmail, credentials.password),
              profileId,
              role: 'encountered_member',
            },
          ],
          portalNotifications: [
            {
              id: `notif-reg-${Date.now()}`,
              recipientRoles: ['zet_couple', 'zet_priest'] as BoardNotificationRoleKey[],
              eventType: 'profile_change' as const,
              title: `New Portal Account Registered: ${newProfile.displayName}`,
              message: `${newProfile.displayName} (${normalizedEmail}) registered a new portal account and is awaiting review.`,
              applicantName: newProfile.displayName,
              href: '/roster?tab=pending',
              channelsDispatched: ['email', 'in_app'] as BoardNotificationChannel[],
              readByRoles: [],
              createdAt: nowIso,
            },
            ...state.portalNotifications,
          ].slice(0, 100),
        }));
        if (typeof window !== 'undefined') {
          const prefs = get().boardNotificationPrefs;
          fetch('/api/notifications/account-claim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventKind: 'new_registration',
              memberName: newProfile.displayName,
              entityType: newProfile.entityType,
              homeParish: newProfile.homeParish,
              registeredEmail: normalizedEmail,
              profileId,
              zetRecipients: [prefs.zet_couple, prefs.zet_priest].filter(Boolean),
            }),
          }).catch(() => {});
        }
        return { ok: true, profileId };
      },
      claimAndRegisterExistingProfile: (profileId, credentials) => {
        const normalizedEmail = credentials.email.trim().toLowerCase();
        if (!normalizedEmail || !normalizedEmail.includes('@')) {
          return { ok: false, error: 'Please enter a valid email address.' };
        }
        if (credentials.password.length < 6) {
          return { ok: false, error: 'Please choose a password with at least 6 characters.' };
        }
        const exists = get().registeredAccounts.some(
          (a) => a.email.toLowerCase() === normalizedEmail
        );
        if (exists) {
          return {
            ok: false,
            error: 'An account with this email address is already registered. Please sign in instead.',
          };
        }
        const stateSnap = get();
        const target = stateSnap.communityProfiles.find((p) => p.id === profileId);
        const memberName = target?.displayName ?? normalizedEmail;
        const resolvedRole: UserRole = target
          ? resolvePortalRoleForProfile(
              target,
              stateSnap.ecclesialMandates,
              stateSnap.weekendTeams
            )
          : 'encountered_member';
        const nowIso = new Date().toISOString();
        set((state) => ({
          isAuthenticated: true,
          authEmail: normalizedEmail,
          authenticatedRole: resolvedRole,
          activeRole: resolvedRole,
          claimedProfileId: profileId,
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === profileId
              ? {
                  ...p,
                  isClaimed: true,
                  claimedByUserId: `usr-claimed-${profileId}`,
                  claimedAt: nowIso,
                  consentGiven: true,
                  consentTimestamp: nowIso,
                  claimToken: undefined,
                  claimTokenExpiresAt: undefined,
                  updatedAt: nowIso.slice(0, 10),
                }
              : p
          ),
          registeredAccounts: [
            ...state.registeredAccounts,
            {
              email: normalizedEmail,
              password: hashAccountPassword(normalizedEmail, credentials.password),
              profileId,
              role: resolvedRole,
            },
          ],
          portalNotifications: [
            {
              id: `notif-claim-reg-${Date.now()}`,
              recipientRoles: ['zet_couple', 'zet_priest'] as BoardNotificationRoleKey[],
              eventType: 'profile_change' as const,
              title: `Roster Claimed & New Account: ${memberName}`,
              message: `${memberName} (${normalizedEmail}) claimed their WWME DOP roster entry and registered a new portal account.`,
              applicantName: memberName,
              href: '/roster',
              channelsDispatched: ['email', 'in_app'] as BoardNotificationChannel[],
              readByRoles: [],
              createdAt: nowIso,
            },
            ...state.portalNotifications,
          ].slice(0, 100),
        }));
        if (typeof window !== 'undefined') {
          const prefs = get().boardNotificationPrefs;
          fetch('/api/notifications/account-claim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              eventKind: 'roster_claim',
              memberName,
              entityType: target?.entityType ?? 'couple',
              homeParish: target?.homeParish,
              registeredEmail: normalizedEmail,
              profileId,
              zetRecipients: [prefs.zet_couple, prefs.zet_priest].filter(Boolean),
            }),
          }).catch(() => {});
        }
        return { ok: true };
      },
      approvePendingProfile: (id) =>
        set((state) => ({
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  approvalStatus: 'approved',
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : p
          ),
        })),
      rejectPendingProfile: (id) =>
        set((state) => ({
          communityProfiles: state.communityProfiles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  approvalStatus: 'rejected',
                  updatedAt: new Date().toISOString().slice(0, 10),
                }
              : p
          ),
        })),

      // ZET Governance: Board/Pillar Account Claims & Pillar Submission Approvals
      boardAccountClaims: [],
      submitBoardAccountClaim: (payload) =>
        set((state) => ({
          boardAccountClaims: [
            {
              id: `claim-board-${Date.now()}`,
              ...payload,
              submittedAt: new Date().toISOString(),
              status: 'pending',
            },
            ...state.boardAccountClaims,
          ],
        })),
      reviewBoardAccountClaim: (id, decision, reviewNotes, reviewedBy) =>
        set((state) => ({
          boardAccountClaims: state.boardAccountClaims.map((claim) =>
            claim.id === id
              ? {
                  ...claim,
                  status: decision,
                  reviewNotes: reviewNotes.trim() || undefined,
                  reviewedBy,
                  reviewedAt: new Date().toISOString(),
                }
              : claim
          ),
        })),

      pillarSubmissions: [],
      submitPillarProposal: (payload) =>
        set((state) => ({
          pillarSubmissions: [
            {
              id: `pillar-sub-${Date.now()}`,
              ...payload,
              submittedAt: new Date().toISOString(),
              status: 'pending',
            },
            ...state.pillarSubmissions,
          ],
        })),
      reviewPillarSubmission: (id, decision, reviewNotes, reviewedBy) => {
        const prevSub = get().pillarSubmissions.find((sub) => sub.id === id);
        set((state) => {
          const prev = state.pillarSubmissions.find((sub) => sub.id === id);
          const nextSubs = state.pillarSubmissions.map((sub) =>
            sub.id === id
              ? {
                  ...sub,
                  status: decision,
                  reviewNotes: reviewNotes.trim() || undefined,
                  reviewedBy,
                  reviewedAt: new Date().toISOString(),
                }
              : sub
          );
          const next = nextSubs.find((sub) => sub.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || reviewedBy, {
                  entity_type: 'pillar_submission',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            pillarSubmissions: nextSubs,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        });
        if (
          decision === 'approved' &&
          prevSub?.targetProfileId &&
          prevSub?.proposedProfilePatch
        ) {
          get().updateCommunityProfile(
            prevSub.targetProfileId,
            prevSub.proposedProfilePatch
          );
        }
      },

      // Zone Board Composition & Invitation System (Migration 019)
      boardInvitations: [],
      sendBoardInvitation: (payload) => {
        const now = new Date().toISOString();
        const token =
          payload.invitationToken ||
          `zbi-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        const invitation: BoardInvitation = {
          id: `board-inv-${Date.now()}`,
          profileId: payload.profileId,
          coupleDisplayName: payload.coupleDisplayName,
          coupleEmail: payload.coupleEmail,
          invitedBy: payload.invitedBy,
          role: payload.role,
          invitationToken: token,
          customMessage: payload.customMessage,
          status: 'pending',
          qualificationSnapshot: payload.qualificationSnapshot,
          deliveryChannel: payload.deliveryChannel ?? 'both',
          deliveryMode: payload.deliveryMode ?? 'in_app_and_link',
          acceptUrl: payload.acceptUrl,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => {
          // Rescind any older pending invitation for the exact same role
          const cleaned = state.boardInvitations.map((inv) =>
            inv.role === payload.role && inv.status === 'pending'
              ? { ...inv, status: 'rescinded' as const, updatedAt: now }
              : inv
          );
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || payload.invitedBy,
            {
              entity_type: 'board_invitation',
              entry_id: invitation.id,
              action: 'CREATE',
              old_data: null,
              new_data: {
                coupleDisplayName: invitation.coupleDisplayName,
                role: invitation.role,
                isFullyQualified: invitation.qualificationSnapshot.isFullyQualified,
                status: invitation.status,
              },
            }
          );
          return {
            boardInvitations: [invitation, ...cleaned],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return invitation;
      },
      respondToBoardInvitation: (invitationId, decision, responseNotes) => {
        const now = new Date().toISOString();
        set((state) => {
          const target = state.boardInvitations.find((inv) => inv.id === invitationId);
          if (!target) return state;

          const nextInvites = state.boardInvitations.map((inv) =>
            inv.id === invitationId
              ? {
                  ...inv,
                  status: decision,
                  responseNotes: responseNotes?.trim() || undefined,
                  respondedAt: now,
                  updatedAt: now,
                }
              : inv
          );

          let nextProfiles = state.communityProfiles;
          let nextMandates = state.ecclesialMandates;
          let nextRegisteredAccounts = state.registeredAccounts;

          if (decision === 'accepted') {
            const meta = getZoneBoardPortfolioMeta(target.role);
            const yesterdayIso = new Date(Date.now() - 86_400_000)
              .toISOString()
              .slice(0, 10);

            // Clear any previous holder of this exact board portfolio, then assign the accepting member
            nextProfiles = state.communityProfiles.map((p) => {
              if (p.id === target.profileId) {
                return {
                  ...p,
                  activeBoardRole: target.role,
                  boardAssignedAt: now,
                  updatedAt: now.slice(0, 10),
                };
              }
              if (p.activeBoardRole === target.role) {
                return {
                  ...p,
                  activeBoardRole: undefined,
                  boardAssignedAt: undefined,
                };
              }
              return p;
            });

            // Promote accepting account (and retire previous ZET Priest account role if replacing ZET Priest)
            nextRegisteredAccounts = state.registeredAccounts.map((acct) => {
              if (acct.profileId === target.profileId) {
                return { ...acct, role: meta.mappedPortalRole };
              }
              if (target.role === 'zet_priest' && acct.role === 'zet_priest') {
                return { ...acct, role: 'presenting_team' as const };
              }
              return acct;
            });

            const baseMandates =
              target.role === 'zet_priest'
                ? state.ecclesialMandates.map((m) =>
                    m.position === 'zet_priest' && isMandateCurrentlyActive(m)
                      ? { ...m, endDate: yesterdayIso, updatedAt: now }
                      : m
                  )
                : state.ecclesialMandates;

            const startYear = new Date().getFullYear();
            const newMandate = {
              id: `mandate-board-${Date.now()}`,
              profileId: target.profileId,
              leaderDisplayName: target.coupleDisplayName,
              entityType:
                state.communityProfiles.find((p) => p.id === target.profileId)
                  ?.entityType ?? ('couple' as const),
              level: meta.mandateLevel,
              position: meta.mandatePosition,
              zoneName: 'Diocese of Parañaque',
              termLabel:
                meta.mandateLevel === 'ZET'
                  ? `${startYear}–${startYear + 3} ZET Mandate`
                  : `${startYear}–${startYear + 3} Board (${meta.shortLabel})`,
              startDate: now.slice(0, 10),
              isPioneer: false,
              isInMemoriam: false,
              historicalNotes: `Accepted ZET invitation for ${meta.label}.`,
              createdAt: now,
              updatedAt: now,
            };
            nextMandates = [newMandate, ...baseMandates];
          }

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || target.coupleDisplayName,
            {
              entity_type: 'board_invitation',
              entry_id: invitationId,
              action: 'UPDATE',
              old_data: { status: target.status, role: target.role },
              new_data: {
                status: decision,
                role: target.role,
                coupleDisplayName: target.coupleDisplayName,
                responseNotes: responseNotes?.trim() || undefined,
              },
            }
          );

          return {
            boardInvitations: nextInvites,
            communityProfiles: nextProfiles,
            ecclesialMandates: nextMandates,
            registeredAccounts: nextRegisteredAccounts,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
      },
      rescindBoardInvitation: (invitationId) => {
        const now = new Date().toISOString();
        set((state) => ({
          boardInvitations: state.boardInvitations.map((inv) =>
            inv.id === invitationId
              ? { ...inv, status: 'rescinded' as const, updatedAt: now }
              : inv
          ),
        }));
      },
      assignBoardMemberDirectly: ({ profileId, role, assignedBy }) => {
        const now = new Date().toISOString();
        const yesterdayIso = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);
        set((state) => {
          const targetProfile = state.communityProfiles.find(
            (p) => p.id === profileId
          );
          if (!targetProfile) return state;

          const meta = getZoneBoardPortfolioMeta(role);

          const nextProfiles = state.communityProfiles.map((p) => {
            if (p.id === profileId) {
              return {
                ...p,
                activeBoardRole: role,
                boardAssignedAt: now,
                updatedAt: now.slice(0, 10),
              };
            }
            if (p.activeBoardRole === role) {
              return {
                ...p,
                activeBoardRole: undefined,
                boardAssignedAt: undefined,
              };
            }
            return p;
          });

          const nextInvites = state.boardInvitations.map((inv) =>
            inv.role === role && inv.status === 'pending'
              ? { ...inv, status: 'rescinded' as const, updatedAt: now }
              : inv
          );

          const baseMandates =
            role === 'zet_priest'
              ? state.ecclesialMandates.map((m) =>
                  m.position === 'zet_priest' && isMandateCurrentlyActive(m)
                    ? { ...m, endDate: yesterdayIso, updatedAt: now }
                    : m
                )
              : state.ecclesialMandates;

          const startYear = new Date().getFullYear();
          const newMandate = {
            id: `mandate-board-${Date.now()}`,
            profileId,
            leaderDisplayName: targetProfile.displayName,
            entityType: targetProfile.entityType,
            level: meta.mandateLevel,
            position: meta.mandatePosition,
            zoneName: 'Diocese of Parañaque',
            termLabel:
              meta.mandateLevel === 'ZET'
                ? `${startYear}–${startYear + 3} ZET Mandate`
                : `${startYear}–${startYear + 3} Board (${meta.shortLabel})`,
            startDate: now.slice(0, 10),
            isPioneer: false,
            isInMemoriam: false,
            historicalNotes: `Directly appointed as ${meta.label} by ${assignedBy}.`,
            createdAt: now,
            updatedAt: now,
          };

          const nextRegisteredAccounts = state.registeredAccounts.map((acct) => {
            if (acct.profileId === profileId) {
              return { ...acct, role: meta.mappedPortalRole };
            }
            if (role === 'zet_priest' && acct.role === 'zet_priest') {
              return { ...acct, role: 'presenting_team' as const };
            }
            return acct;
          });

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || assignedBy,
            {
              entity_type: 'board_assignment',
              entry_id: profileId,
              action: 'UPDATE',
              old_data: null,
              new_data: {
                memberName: targetProfile.displayName,
                activeBoardRole: role,
                assignedBy,
              },
            }
          );

          return {
            communityProfiles: nextProfiles,
            boardInvitations: nextInvites,
            ecclesialMandates: [newMandate, ...baseMandates],
            registeredAccounts: nextRegisteredAccounts,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
      },
      relieveBoardMember: (profileId, reason, portfolioRole) => {
        const now = new Date().toISOString();
        const yesterdayIso = new Date(Date.now() - 86_400_000)
          .toISOString()
          .slice(0, 10);
        set((state) => {
          const prev = state.communityProfiles.find((p) => p.id === profileId);
          if (!prev) return state;
          const roleToClear = portfolioRole ?? prev.activeBoardRole;
          if (!roleToClear) return state;

          const meta = getZoneBoardPortfolioMeta(roleToClear);
          const nextProfiles = state.communityProfiles.map((p) =>
            p.id === profileId
              ? {
                  ...p,
                  activeBoardRole: undefined,
                  boardAssignedAt: undefined,
                  updatedAt: now.slice(0, 10),
                }
              : p
          );

          const prevLower = prev.displayName.toLowerCase();
          const nextMandates = state.ecclesialMandates.map((m) =>
            (m.profileId === profileId ||
              m.leaderDisplayName.toLowerCase() === prevLower) &&
            m.position === meta.mandatePosition &&
            isMandateCurrentlyActive(m)
              ? { ...m, endDate: yesterdayIso, updatedAt: now }
              : m
          );

          const downgradedRole: UserRole =
            prev.memberStatus === 'presenter'
              ? 'presenting_team'
              : 'encountered_member';
          const nextRegisteredAccounts = state.registeredAccounts.map((a) =>
            a.profileId === profileId ? { ...a, role: downgradedRole } : a
          );

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || 'ZET',
            {
              entity_type: 'board_assignment',
              entry_id: profileId,
              action: 'UPDATE',
              old_data: {
                coupleDisplayName: prev.displayName,
                activeBoardRole: roleToClear,
              },
              new_data: {
                coupleDisplayName: prev.displayName,
                activeBoardRole: null,
                reason: reason || 'Relieved / Reassigned by ZET',
              },
            }
          );
          return {
            communityProfiles: nextProfiles,
            ecclesialMandates: nextMandates,
            registeredAccounts: nextRegisteredAccounts,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
      },

      // ZET & Board Multi-Channel Notification Preferences & In-App Alerts
      boardNotificationPrefs: {
        zet_couple: {
          roleKey: 'zet_couple',
          roleLabel: 'ZET Coordinator Couple',
          channels: {
            email: true,
            in_app: true,
            whatsapp: false,
            messenger: false,
            sms: false,
          },
          emailAddress: '',
          whatsappNumber: '',
          messengerHandle: '',
          smsNumber: '',
          notifyOnWeekendRegistration: true,
          notifyOnProfileApprovals: true,
          notifyOnBoardEvents: true,
          updatedAt: '2026-12-03',
        },
        zet_priest: {
          roleKey: 'zet_priest',
          roleLabel: 'ZET Ecclesial Priest',
          channels: {
            email: true,
            in_app: true,
            whatsapp: false,
            messenger: false,
            sms: false,
          },
          emailAddress: '',
          whatsappNumber: '',
          messengerHandle: '',
          smsNumber: '',
          notifyOnWeekendRegistration: true,
          notifyOnProfileApprovals: true,
          notifyOnBoardEvents: true,
          updatedAt: '2026-12-03',
        },
        pillar_weekend: {
          roleKey: 'pillar_weekend',
          roleLabel: 'Pillar 1: The Weekend Coordinator',
          channels: {
            email: true,
            in_app: true,
            whatsapp: false,
            messenger: false,
            sms: false,
          },
          emailAddress: '',
          whatsappNumber: '',
          messengerHandle: '',
          smsNumber: '',
          notifyOnWeekendRegistration: true,
          notifyOnProfileApprovals: false,
          notifyOnBoardEvents: true,
          updatedAt: '2026-12-03',
        },
        pillar_teams: {
          roleKey: 'pillar_teams',
          roleLabel: 'Pillar 2: Teams Coordinator',
          channels: {
            email: true,
            in_app: true,
            whatsapp: false,
            messenger: false,
            sms: false,
          },
          emailAddress: '',
          whatsappNumber: '',
          messengerHandle: '',
          smsNumber: '',
          notifyOnWeekendRegistration: false,
          notifyOnProfileApprovals: true,
          notifyOnBoardEvents: true,
          updatedAt: '2026-12-03',
        },
        pillar_community: {
          roleKey: 'pillar_community',
          roleLabel: 'Pillar 3: Community (Continuity) Coordinator',
          channels: {
            email: true,
            in_app: true,
            whatsapp: false,
            messenger: false,
            sms: false,
          },
          emailAddress: '',
          whatsappNumber: '',
          messengerHandle: '',
          smsNumber: '',
          notifyOnWeekendRegistration: false,
          notifyOnProfileApprovals: true,
          notifyOnBoardEvents: true,
          updatedAt: '2026-12-03',
        },
        pillar_structure: {
          roleKey: 'pillar_structure',
          roleLabel: 'Pillar 4: Structure (Secretariat & Finance)',
          channels: {
            email: true,
            in_app: true,
            whatsapp: false,
            messenger: false,
            sms: false,
          },
          emailAddress: '',
          whatsappNumber: '',
          messengerHandle: '',
          smsNumber: '',
          notifyOnWeekendRegistration: false,
          notifyOnProfileApprovals: false,
          notifyOnBoardEvents: true,
          updatedAt: '2026-12-03',
        },
      },
      updateBoardNotificationPreference: (roleKey, patch) =>
        set((state) => {
          const prev = state.boardNotificationPrefs[roleKey];
          if (!prev) return state;
          const nextPref: BoardNotificationPreference = {
            ...prev,
            ...patch,
            channels: patch.channels
              ? { ...prev.channels, ...patch.channels }
              : prev.channels,
            updatedAt: new Date().toISOString().slice(0, 10),
          };
          return {
            boardNotificationPrefs: {
              ...state.boardNotificationPrefs,
              [roleKey]: nextPref,
            },
          };
        }),
      portalNotifications: [],
      addPortalNotification: (payload) =>
        set((state) => ({
          portalNotifications: [
            {
              id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              ...payload,
              readByRoles: [],
              createdAt: new Date().toISOString(),
            },
            ...state.portalNotifications,
          ].slice(0, 100),
        })),
      markPortalNotificationRead: (id, roleKey) =>
        set((state) => ({
          portalNotifications: state.portalNotifications.map((n) =>
            n.id === id && !n.readByRoles.includes(roleKey)
              ? { ...n, readByRoles: [...n.readByRoles, roleKey] }
              : n
          ),
        })),
      markAllPortalNotificationsRead: (roleKey) =>
        set((state) => ({
          portalNotifications: state.portalNotifications.map((n) =>
            n.recipientRoles.includes(roleKey as BoardNotificationRoleKey) &&
            !n.readByRoles.includes(roleKey)
              ? { ...n, readByRoles: [...n.readByRoles, roleKey] }
              : n
          ),
        })),

      // ZET Pillar Email Invitations & Account Onboarding
      pillarInvitations: [],
      addPillarInvitation: (invitation) =>
        set((state) => {
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || invitation.invitedBy,
            {
              entity_type: 'pillar_invitation',
              entry_id: invitation.id,
              action: 'CREATE',
              old_data: null,
              new_data: {
                inviteeName: invitation.inviteeName,
                email: invitation.email,
                assignedRole: invitation.assignedRole,
                homeParish: invitation.homeParish,
                deliveryMode: invitation.deliveryMode,
                status: invitation.status,
              },
            }
          );
          return {
            pillarInvitations: [invitation, ...state.pillarInvitations],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      revokePillarInvitation: (id) =>
        set((state) => {
          const prev = state.pillarInvitations.find((inv) => inv.id === id);
          const nextInvites = state.pillarInvitations.map((inv) =>
            inv.id === id ? { ...inv, status: 'revoked' as const } : inv
          );
          const next = nextInvites.find((inv) => inv.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || 'ZET', {
                  entity_type: 'pillar_invitation',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: { status: prev.status, inviteeName: prev.inviteeName },
                  new_data: { status: next.status, inviteeName: next.inviteeName },
                })
              : null;
          return {
            pillarInvitations: nextInvites,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      acceptPillarInvitation: ({
        token,
        email,
        password,
        displayName,
        homeParish,
        entityType,
        assignedRole,
        phone,
        profileId,
      }) =>
        set((state) => {
          const normalizedEmail = email.trim().toLowerCase();
          const nowIso = new Date().toISOString();
          const existingAccount = state.registeredAccounts.find(
            (a) => a.email.toLowerCase() === normalizedEmail
          );
          const resolvedProfileId =
            existingAccount?.profileId ?? profileId ?? `cp-pillar-${Date.now()}`;

          const nextAccounts = existingAccount
            ? state.registeredAccounts.map((a) =>
                a.email.toLowerCase() === normalizedEmail
                  ? {
                      ...a,
                      password: password
                        ? hashAccountPassword(normalizedEmail, password)
                        : a.password,
                      role: assignedRole,
                    }
                  : a
              )
            : [
                ...state.registeredAccounts,
                {
                  email: normalizedEmail,
                  password: hashAccountPassword(normalizedEmail, password),
                  role: assignedRole,
                  profileId: resolvedProfileId,
                },
              ];

          const existingProfile = state.communityProfiles.find(
            (p) =>
              p.id === resolvedProfileId ||
              p.husbandEmail?.toLowerCase() === normalizedEmail ||
              p.wifeEmail?.toLowerCase() === normalizedEmail ||
              p.clergyEmail?.toLowerCase() === normalizedEmail
          );

          const nextProfiles = existingProfile
            ? state.communityProfiles.map((p) =>
                p.id === existingProfile.id
                  ? {
                      ...p,
                      displayName: displayName || p.displayName,
                      homeParish: homeParish || p.homeParish,
                      approvalStatus: 'approved' as const,
                      isClaimed: true,
                      updatedAt: nowIso.slice(0, 10),
                    }
                  : p
              )
            : [
                {
                  id: resolvedProfileId,
                  entityType,
                  displayName,
                  homeParish,
                  memberStatus: 'active' as const,
                  approvalStatus: 'approved' as const,
                  isClaimed: true,
                  claimedAt: nowIso,
                  consentGiven: true,
                  consentTimestamp: nowIso,
                  directoryOptIn: true,
                  mediaOptIn: false,
                  husbandEmail: entityType === 'couple' ? normalizedEmail : undefined,
                  husbandPhone: entityType === 'couple' ? phone : undefined,
                  clergyEmail: entityType === 'clergy_religious' ? normalizedEmail : undefined,
                  clergyPhone: entityType === 'clergy_religious' ? phone : undefined,
                  updatedAt: nowIso.slice(0, 10),
                },
                ...state.communityProfiles,
              ];

          const nextInvites = state.pillarInvitations.map((inv) =>
            inv.token === token
              ? { ...inv, status: 'accepted' as const, acceptedAt: nowIso }
              : inv
          );

          const auditEntry = createNextAuditEntry(state.auditLogs, normalizedEmail, {
            entity_type: 'pillar_invitation',
            entry_id: resolvedProfileId,
            action: 'UPDATE',
            old_data: { status: 'pending', email: normalizedEmail },
            new_data: {
              status: 'accepted',
              email: normalizedEmail,
              displayName,
              assignedRole,
              homeParish,
            },
          });

          return {
            registeredAccounts: nextAccounts,
            communityProfiles: nextProfiles,
            pillarInvitations: nextInvites,
            isAuthenticated: true,
            authEmail: normalizedEmail,
            authenticatedRole: assignedRole,
            activeRole: assignedRole,
            claimedProfileId: existingProfile?.id ?? resolvedProfileId,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),

      // Presenting Team Assigned Weekend Scope & Minor Edits
      assignedWeekendIdForTeam: 'wknd-feb-27',
      setAssignedWeekendIdForTeam: (weekendId) =>
        set({ assignedWeekendIdForTeam: weekendId }),
      updateWeekendMinorDetails: (weekendId, patch) =>
        set((state) => {
          const prev = state.weekends.find((w) => w.id === weekendId);
          const nextWeekends = state.weekends.map((w) =>
            w.id === weekendId ? { ...w, ...patch } : w
          );
          const next = nextWeekends.find((w) => w.id === weekendId);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'weekend',
                  entry_id: weekendId,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            weekends: nextWeekends,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      updateCandidateMinorDetails: (candidateId, patch) =>
        set((state) => {
          const prev = state.candidates.find((c) => c.id === candidateId);
          const nextCandidates = state.candidates.map((c) =>
            c.id === candidateId ? { ...c, ...patch } : c
          );
          const next = nextCandidates.find((c) => c.id === candidateId);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'candidate',
                  entry_id: candidateId,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            candidates: nextCandidates,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),

      // Pillar 2: Weekend Presenting Teams (Discernment, Deeper, Workshopping, Rookie)
      presentingTeamsManifest: [],
      addPresentingTeamManifest: (item) =>
        set((state) => {
          const created: PresentingTeamManifest = {
            ...item,
            id: `ptm-${Date.now()}`,
            updatedAt: new Date().toISOString().slice(0, 10),
          };
          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'presenting_team',
              entry_id: created.id,
              action: 'CREATE',
              old_data: null,
              new_data: created as unknown as Record<string, unknown>,
            }
          );
          return {
            presentingTeamsManifest: [created, ...state.presentingTeamsManifest],
            auditLogs: [...state.auditLogs, auditEntry],
          };
        }),
      updatePresentingTeamStatus: (id, status) =>
        set((state) => {
          const prev = state.presentingTeamsManifest.find((m) => m.id === id);
          const nextManifest = state.presentingTeamsManifest.map((m) =>
            m.id === id
              ? { ...m, status, updatedAt: new Date().toISOString().slice(0, 10) }
              : m
          );
          const next = nextManifest.find((m) => m.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'presenting_team',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            presentingTeamsManifest: nextManifest,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      updatePresentingTeamManifest: (id, patch) =>
        set((state) => {
          const prev = state.presentingTeamsManifest.find((m) => m.id === id);
          const nextManifest = state.presentingTeamsManifest.map((m) =>
            m.id === id
              ? { ...m, ...patch, updatedAt: new Date().toISOString().slice(0, 10) }
              : m
          );
          const next = nextManifest.find((m) => m.id === id);
          const auditEntry =
            prev && next
              ? createNextAuditEntry(state.auditLogs, state.authEmail || state.activeRole, {
                  entity_type: 'presenting_team',
                  entry_id: id,
                  action: 'UPDATE',
                  old_data: prev as unknown as Record<string, unknown>,
                  new_data: next as unknown as Record<string, unknown>,
                })
              : null;
          return {
            presentingTeamsManifest: nextManifest,
            auditLogs: auditEntry ? [...state.auditLogs, auditEntry] : state.auditLogs,
          };
        }),
      teamWorkshoppingLogs: [],
      addTeamWorkshoppingLog: (log) =>
        set((state) => ({
          teamWorkshoppingLogs: [
            {
              ...log,
              id: `twl-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...state.teamWorkshoppingLogs,
          ],
        })),
      toggleWorkshoppingApproval: (id) =>
        set((state) => ({
          teamWorkshoppingLogs: state.teamWorkshoppingLogs.map((l) =>
            l.id === id ? { ...l, isApproved: !l.isApproved } : l
          ),
        })),

      // Canonical Four Pillars Lifecycle Extensions (Migration 016)
      rookieWeekendRecords: SEED_ROOKIE_WEEKEND_RECORDS,
      addRookieWeekendRecord: (payload) => {
        const obs = payload.observingAdminCouple.trim().toLowerCase();
        const ws = payload.workshopperCouple.trim().toLowerCase();
        if (!obs || !ws) {
          return { ok: false, error: 'Both Observing Admin Couple and Workshopper Couple are required.' };
        }
        if (obs === ws) {
          return {
            ok: false,
            error: 'WWME Formation Guide: The Observing Admin Couple should be a different couple from the Workshopping Couple.',
          };
        }
        const nowIso = new Date().toISOString();
        set((state) => ({
          rookieWeekendRecords: [
            {
              ...payload,
              id: `rookie-${Date.now()}`,
              updatedAt: nowIso,
            },
            ...state.rookieWeekendRecords,
          ],
        }));
        return { ok: true };
      },
      updateRookieWeekendRecord: (id, patch) => {
        let result: { ok: boolean; error?: string } = { ok: true };
        set((state) => {
          const existing = state.rookieWeekendRecords.find((r) => r.id === id);
          if (!existing) return state;
          const nextObs = (patch.observingAdminCouple ?? existing.observingAdminCouple).trim().toLowerCase();
          const nextWs = (patch.workshopperCouple ?? existing.workshopperCouple).trim().toLowerCase();
          if (nextObs === nextWs) {
            result = {
              ok: false,
              error: 'WWME Formation Guide: Observing Admin Couple should be different from the Workshopping Couple.',
            };
            return state;
          }
          return {
            rookieWeekendRecords: state.rookieWeekendRecords.map((r) =>
              r.id === id ? { ...r, ...patch, updatedAt: new Date().toISOString() } : r
            ),
          };
        });
        return result;
      },

      candidatePrayerMatches: SEED_CANDIDATE_PRAYER_MATCHES,
      upsertCandidatePrayerMatch: (payload) =>
        set((state) => {
          const existing = state.candidatePrayerMatches.find(
            (m) => m.candidateId === payload.candidateId
          );
          if (existing) {
            return {
              candidatePrayerMatches: state.candidatePrayerMatches.map((m) =>
                m.candidateId === payload.candidateId
                  ? {
                      ...m,
                      prayerProfileId: payload.prayerProfileId,
                      prayerCoupleDisplayName: payload.prayerCoupleDisplayName,
                    }
                  : m
              ),
            };
          }
          return {
            candidatePrayerMatches: [
              ...state.candidatePrayerMatches,
              {
                id: `pmatch-${Date.now()}`,
                weekendId: payload.weekendId,
                candidateId: payload.candidateId,
                prayerProfileId: payload.prayerProfileId,
                prayerCoupleDisplayName: payload.prayerCoupleDisplayName,
                palancaLetterReceived: false,
                confirmedAttendingSalubong: false,
                createdAt: new Date().toISOString(),
              },
            ],
          };
        }),
      toggleCandidatePrayerMatchFlag: (candidateId, field) =>
        set((state) => ({
          candidatePrayerMatches: state.candidatePrayerMatches.map((m) =>
            m.candidateId === candidateId ? { ...m, [field]: !m[field] } : m
          ),
        })),
      updateWeekendAnonymousOffering: (weekendId, amount) =>
        set((state) => ({
          weekends: state.weekends.map((w) =>
            w.id === weekendId
              ? { ...w, anonymousOfferingCollected: Math.max(0, Number(amount) || 0) }
              : w
          ),
        })),

      postWeekendBridging: SEED_POST_WEEKEND_BRIDGING,
      upsertPostWeekendBridging: (payload) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const existing = payload.id
            ? state.postWeekendBridging.find((b) => b.id === payload.id)
            : state.postWeekendBridging.find(
                (b) =>
                  b.weekendId === payload.weekendId &&
                  b.coupleDisplayName.trim().toLowerCase() ===
                    payload.coupleDisplayName.trim().toLowerCase()
              );
          if (existing) {
            return {
              postWeekendBridging: state.postWeekendBridging.map((b) =>
                b.id === existing.id ? { ...b, ...payload, id: existing.id, updatedAt: nowIso } : b
              ),
            };
          }
          return {
            postWeekendBridging: [
              {
                ...payload,
                id: payload.id || `bridge-${Date.now()}`,
                updatedAt: nowIso,
              },
              ...state.postWeekendBridging,
            ],
          };
        }),
      advanceBridgingStage: (id, nextStage, extra) =>
        set((state) => ({
          postWeekendBridging: state.postWeekendBridging.map((b) =>
            b.id === id
              ? {
                  ...b,
                  currentStage: nextStage,
                  reunionAttended:
                    nextStage === 'reunion_attended' ||
                    nextStage === 'love_circle_assigned' ||
                    nextStage === 'active_dialoguing'
                      ? true
                      : b.reunionAttended,
                  reunionDate: extra?.reunionDate ?? b.reunionDate,
                  assignedLoveCircleId: extra?.assignedLoveCircleId ?? b.assignedLoveCircleId,
                  isBabyDj: extra?.isBabyDj ?? b.isBabyDj,
                  updatedAt: new Date().toISOString(),
                }
              : b
          ),
        })),
      toggleLoveCircleBabyDj: (loveCircleId) =>
        set((state) => ({
          loveCircles: state.loveCircles.map((lc) =>
            lc.id === loveCircleId
              ? { ...lc, isBabyDialogueJourney: !lc.isBabyDialogueJourney }
              : lc
          ),
        })),
      addLoveCircle: (circle) =>
        set((state) => {
          const id = circle.id || `lc-${Date.now()}`;
          return {
            loveCircles: [
              {
                ...circle,
                id,
              },
              ...state.loveCircles,
            ],
          };
        }),
      updateLoveCircle: (loveCircleId, patch) =>
        set((state) => ({
          loveCircles: state.loveCircles.map((lc) =>
            lc.id === loveCircleId ? { ...lc, ...patch } : lc
          ),
        })),
      weekendGraduates: [],
      upsertWeekendGraduate: (record) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const list = state.weekendGraduates ?? [];
          const existing = record.id ? list.find((g) => g.id === record.id) : undefined;
          if (existing) {
            return {
              weekendGraduates: list.map((g) =>
                g.id === existing.id
                  ? { ...g, ...record, id: existing.id, createdAt: existing.createdAt, updatedAt: nowIso }
                  : g
              ),
            };
          }
          return {
            weekendGraduates: [
              {
                ...record,
                id: record.id || `grad-${Date.now()}`,
                createdAt: record.createdAt || nowIso,
                updatedAt: nowIso,
              },
              ...list,
            ],
          };
        }),
      deleteWeekendGraduate: (id) =>
        set((state) => ({
          weekendGraduates: (state.weekendGraduates ?? []).filter((g) => g.id !== id),
        })),
      weekendVolunteerSignups: [],
      upsertWeekendVolunteerSignup: (signup) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const list = state.weekendVolunteerSignups ?? [];
          const existing = signup.id ? list.find((v) => v.id === signup.id) : undefined;
          if (existing) {
            return {
              weekendVolunteerSignups: list.map((v) =>
                v.id === existing.id
                  ? { ...v, ...signup, id: existing.id, createdAt: existing.createdAt, updatedAt: nowIso }
                  : v
              ),
            };
          }
          return {
            weekendVolunteerSignups: [
              {
                ...signup,
                id: signup.id || `vol-${Date.now()}`,
                createdAt: signup.createdAt || nowIso,
                updatedAt: nowIso,
              },
              ...list,
            ],
          };
        }),

      // =====================================================================
      // Universal "Sustain the Next Weekend" State & Cross-Pillar Sync Actions
      // =====================================================================
      prayerCoupleOffers: [
        {
          id: 'pco-seed-1',
          weekendId: 'wknd-feb-27',
          prayerProfileId: 'cp-benjie-chita',
          prayerCoupleName: 'Benjie❤️Chita Datoc',
          canAttendSalubong: true,
          matchedCandidateId: 'cand-1',
          matchedCandidateFirstNames: 'Dell ❤️ Joan',
          loveLetterMode: 'in_app',
          loveLetterText:
            'Dearest Dell & Joan, we have been lifting your names in prayer every evening this week. May this Weekend bring fresh tenderness, joyful laughter, and deep peace to your marriage. Welcome home to the WWME Parañaque family!',
          loveLetterSubmittedAt: '2026-12-03T10:30:00.000Z',
          postWeekendCallDone: false,
          createdAt: '2026-11-28T08:00:00.000Z',
          updatedAt: '2026-12-03T10:30:00.000Z',
        },
        {
          id: 'pco-seed-2',
          weekendId: 'wknd-feb-27',
          prayerProfileId: 'cp-rolly-joyce',
          prayerCoupleName: 'Rolly❤️Joyce Delos Reyes',
          canAttendSalubong: true,
          matchedCandidateId: '',
          matchedCandidateFirstNames: '',
          loveLetterMode: 'none',
          loveLetterText: '',
          postWeekendCallDone: false,
          createdAt: '2026-12-01T09:15:00.000Z',
          updatedAt: '2026-12-01T09:15:00.000Z',
        },
      ],
      salubongRsvps: [],
      memberNotificationChannels: {
        in_app: true,
        email: true,
        sms: false,
        whatsapp: false,
      },
      setMemberNotificationChannel: (channel, enabled) =>
        set((state) => ({
          memberNotificationChannels: {
            ...(state.memberNotificationChannels ?? {
              in_app: true,
              email: true,
              sms: false,
              whatsapp: false,
            }),
            [channel]: enabled,
          },
        })),
      togglePrayerVigilHour: (payload) => {
        const slotId = `vigil-${payload.weekendId}-${payload.slotHour}`;
        const state = get();
        const existingSlot = state.prayerVigilSlots.find(
          (s) =>
            s.id === slotId ||
            (s.weekendId === payload.weekendId && s.slotHour === payload.slotHour)
        );
        const myNameLower = payload.displayName.trim().toLowerCase();

        const currentIntercessors = existingSlot
          ? existingSlot.intercessors && existingSlot.intercessors.length > 0
            ? existingSlot.intercessors
            : existingSlot.confirmed &&
                existingSlot.volunteerCouple.trim() &&
                !existingSlot.volunteerCouple.toLowerCase().includes('open slot')
              ? [
                  {
                    uid: existingSlot.userUid,
                    profileId: existingSlot.profileId,
                    displayName: existingSlot.displayName || existingSlot.volunteerCouple,
                    parishOrCircle: existingSlot.parishOrCircle,
                    slotDocId: existingSlot.id,
                  },
                ]
              : []
          : [];

        const alreadyIn = currentIntercessors.some(
          (i) =>
            (payload.profileId && i.profileId === payload.profileId) ||
            i.displayName.trim().toLowerCase() === myNameLower
        );

        const nextIntercessors = alreadyIn
          ? currentIntercessors.filter(
              (i) =>
                !(
                  (payload.profileId && i.profileId === payload.profileId) ||
                  i.displayName.trim().toLowerCase() === myNameLower
                )
            )
          : [
              ...currentIntercessors,
              {
                uid: payload.userUid,
                profileId: payload.profileId,
                displayName: payload.displayName.trim(),
                parishOrCircle: payload.parishOrCircle?.trim() || 'Diocese of Parañaque',
                slotDocId: `${slotId}-${payload.profileId || 'member'}`.slice(0, 120),
              },
            ];

        const nextSlot: PrayerVigilSlot = {
          id: existingSlot?.id ?? slotId,
          weekendId: payload.weekendId,
          slotHour: payload.slotHour,
          dayLabel: payload.dayLabel,
          timeSlot: payload.timeSlot,
          profileId: nextIntercessors[0]?.profileId,
          userUid: nextIntercessors[0]?.uid,
          displayName: nextIntercessors.map((i) => i.displayName).join(', '),
          volunteerCouple:
            nextIntercessors.length > 0
              ? nextIntercessors.map((i) => i.displayName).join(', ')
              : 'Open Slot — Needs Volunteer',
          parishOrCircle:
            nextIntercessors[0]?.parishOrCircle || 'Unassigned',
          confirmed: nextIntercessors.length > 0,
          intercessors: nextIntercessors,
        };

        set((prev) => ({
          prayerVigilSlots: existingSlot
            ? prev.prayerVigilSlots.map((s) => (s.id === existingSlot.id ? nextSlot : s))
            : [...prev.prayerVigilSlots, nextSlot],
        }));

        return {
          reserved: !alreadyIn,
          slotDocId: `${slotId}-${payload.profileId || 'member'}`.slice(0, 120),
        };
      },
      upsertPrayerCoupleOffer: (payload) => {
        const nowIso = new Date().toISOString();
        const state = get();
        const list = state.prayerCoupleOffers ?? [];
        const existing = list.find(
          (o) =>
            (payload.id && o.id === payload.id) ||
            (o.weekendId === payload.weekendId &&
              (o.prayerProfileId === payload.prayerProfileId ||
                o.prayerCoupleName.trim().toLowerCase() ===
                  payload.prayerCoupleName.trim().toLowerCase()))
        );

        const saved: PrayerCoupleOffer = existing
          ? {
              ...existing,
              prayerCoupleName: payload.prayerCoupleName.trim(),
              canAttendSalubong: payload.canAttendSalubong,
              userUid: payload.userUid ?? existing.userUid,
              updatedAt: nowIso,
            }
          : {
              id: payload.id || `pco-${payload.weekendId}-${Date.now()}`,
              weekendId: payload.weekendId,
              userUid: payload.userUid,
              prayerProfileId: payload.prayerProfileId,
              prayerCoupleName: payload.prayerCoupleName.trim(),
              canAttendSalubong: payload.canAttendSalubong,
              matchedCandidateId: '',
              matchedCandidateFirstNames: '',
              loveLetterMode: 'none',
              loveLetterText: '',
              postWeekendCallDone: false,
              createdAt: nowIso,
              updatedAt: nowIso,
            };

        set((prev) => ({
          prayerCoupleOffers: existing
            ? (prev.prayerCoupleOffers ?? []).map((o) => (o.id === existing.id ? saved : o))
            : [saved, ...(prev.prayerCoupleOffers ?? [])],
        }));

        if (payload.canAttendSalubong) {
          get().toggleSalubongRsvp({
            weekendId: payload.weekendId,
            userUid: payload.userUid,
            profileId: payload.prayerProfileId,
            displayName: payload.prayerCoupleName.trim(),
            isPrayerCouple: true,
            attending: true,
          });
        }

        return saved;
      },
      deletePrayerCoupleOffer: (offerId) =>
        set((state) => ({
          prayerCoupleOffers: (state.prayerCoupleOffers ?? []).filter((o) => o.id !== offerId),
        })),
      matchPrayerCoupleOffer: (offerId, candidateId, matchedCandidateFirstNames) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const targetOffer = (state.prayerCoupleOffers ?? []).find((o) => o.id === offerId);
          const nextOffers = (state.prayerCoupleOffers ?? []).map((o) => {
            if (o.id === offerId) {
              return {
                ...o,
                matchedCandidateId: candidateId,
                matchedCandidateFirstNames: matchedCandidateFirstNames.trim(),
                updatedAt: nowIso,
              };
            }
            // Clear any previous offer linked to the same candidate in this weekend so pairing stays 1:1
            if (
              targetOffer &&
              candidateId &&
              o.weekendId === targetOffer.weekendId &&
              o.matchedCandidateId === candidateId
            ) {
              return {
                ...o,
                matchedCandidateId: '',
                matchedCandidateFirstNames: '',
                updatedAt: nowIso,
              };
            }
            return o;
          });

          // Sync with candidatePrayerMatches for Pillar 1 staging & cross-checks
          let nextMatches = state.candidatePrayerMatches ?? [];
          if (targetOffer && candidateId) {
            const existingMatch = nextMatches.find(
              (m) => m.weekendId === targetOffer.weekendId && m.candidateId === candidateId
            );
            if (existingMatch) {
              nextMatches = nextMatches.map((m) =>
                m.id === existingMatch.id
                  ? {
                      ...m,
                      prayerProfileId: targetOffer.prayerProfileId,
                      prayerCoupleDisplayName: targetOffer.prayerCoupleName,
                      confirmedAttendingSalubong: targetOffer.canAttendSalubong,
                      palancaLetterReceived: targetOffer.loveLetterMode !== 'none',
                    }
                  : m
              );
            } else {
              nextMatches = [
                {
                  id: `cpm-${Date.now()}`,
                  weekendId: targetOffer.weekendId,
                  candidateId,
                  prayerProfileId: targetOffer.prayerProfileId,
                  prayerCoupleDisplayName: targetOffer.prayerCoupleName,
                  palancaLetterReceived: targetOffer.loveLetterMode !== 'none',
                  confirmedAttendingSalubong: targetOffer.canAttendSalubong,
                  createdAt: nowIso,
                },
                ...nextMatches,
              ];
            }
          }

          return {
            prayerCoupleOffers: nextOffers,
            candidatePrayerMatches: nextMatches,
          };
        }),
      clearCandidatePrayerMatch: (weekendId, candidateId) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          return {
            prayerCoupleOffers: (state.prayerCoupleOffers ?? []).map((o) =>
              o.weekendId === weekendId && o.matchedCandidateId === candidateId
                ? {
                    ...o,
                    matchedCandidateId: '',
                    matchedCandidateFirstNames: '',
                    updatedAt: nowIso,
                  }
                : o
            ),
            candidatePrayerMatches: (state.candidatePrayerMatches ?? []).filter(
              (m) => !(m.weekendId === weekendId && m.candidateId === candidateId)
            ),
          };
        }),
      submitPrayerCoupleLoveLetter: (offerId, mode, loveLetterText) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const targetOffer = (state.prayerCoupleOffers ?? []).find((o) => o.id === offerId);
          const nextOffers = (state.prayerCoupleOffers ?? []).map((o) =>
            o.id === offerId
              ? {
                  ...o,
                  loveLetterMode: mode,
                  loveLetterText: mode === 'in_app' ? (loveLetterText ?? '').trim() : '',
                  loveLetterSubmittedAt: mode === 'none' ? undefined : nowIso,
                  updatedAt: nowIso,
                }
              : o
          );

          const nextMatches =
            targetOffer?.matchedCandidateId
              ? (state.candidatePrayerMatches ?? []).map((m) =>
                  m.weekendId === targetOffer.weekendId &&
                  m.candidateId === targetOffer.matchedCandidateId
                    ? { ...m, palancaLetterReceived: mode !== 'none' }
                    : m
                )
              : state.candidatePrayerMatches;

          return {
            prayerCoupleOffers: nextOffers,
            candidatePrayerMatches: nextMatches,
          };
        }),
      togglePrayerCoupleWelcomeCall: (offerId, done) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const targetOffer = (state.prayerCoupleOffers ?? []).find((o) => o.id === offerId);
          const nextOffers = (state.prayerCoupleOffers ?? []).map((o) =>
            o.id === offerId
              ? { ...o, postWeekendCallDone: done, updatedAt: nowIso }
              : o
          );

          // Automatically notify Pillar 3 (Community) Graduate table when Prayer Couple calls to welcome
          const nextGraduates = targetOffer
            ? (state.weekendGraduates ?? []).map((g) => {
                const matchesOffer =
                  (targetOffer.prayerProfileId &&
                    g.prayerCoupleProfileId === targetOffer.prayerProfileId) ||
                  (g.prayerCoupleName &&
                    g.prayerCoupleName.trim().toLowerCase() ===
                      targetOffer.prayerCoupleName.trim().toLowerCase());
                return matchesOffer
                  ? { ...g, prayerCoupleFollowedUp: done, updatedAt: nowIso }
                  : g;
              })
            : state.weekendGraduates;

          return {
            prayerCoupleOffers: nextOffers,
            weekendGraduates: nextGraduates,
          };
        }),
      toggleSalubongRsvp: (payload) => {
        const nowIso = new Date().toISOString();
        const state = get();
        const existingList = state.salubongRsvps ?? [];
        const nameLower = payload.displayName.trim().toLowerCase();
        const existing = existingList.find(
          (r) =>
            r.weekendId === payload.weekendId &&
            (r.profileId === payload.profileId ||
              r.displayName.trim().toLowerCase() === nameLower)
        );
        const nextAttending =
          payload.attending !== undefined ? payload.attending : !(existing?.attending ?? false);

        const hasOffer = (state.prayerCoupleOffers ?? []).some(
          (o) =>
            o.weekendId === payload.weekendId &&
            (o.prayerProfileId === payload.profileId ||
              o.prayerCoupleName.trim().toLowerCase() === nameLower)
        );

        const saved: SalubongRsvpRecord = {
          id: existing?.id ?? `srsvp-${payload.weekendId}-${payload.profileId || 'member'}`,
          weekendId: payload.weekendId,
          userUid: payload.userUid ?? existing?.userUid,
          profileId: payload.profileId,
          displayName: payload.displayName.trim(),
          isPrayerCouple: Boolean(payload.isPrayerCouple || hasOffer || existing?.isPrayerCouple),
          attending: nextAttending,
          headcount: Math.max(1, Math.min(20, payload.headcount ?? existing?.headcount ?? 2)),
          updatedAt: nowIso,
        };

        // Keep Pillar 1 & Pillar 3 sundayCommunityRsvps synchronized in real time
        const existingSundayRsvp = state.sundayCommunityRsvps.find(
          (r) =>
            r.weekendId === payload.weekendId &&
            r.coupleOrMemberName.trim().toLowerCase() === nameLower
        );

        let nextSundayRsvps = state.sundayCommunityRsvps;
        if (nextAttending) {
          if (existingSundayRsvp) {
            nextSundayRsvps = state.sundayCommunityRsvps.map((r) =>
              r.id === existingSundayRsvp.id
                ? {
                    ...r,
                    attendingSalubong: true,
                    isPrayerCouple: saved.isPrayerCouple,
                    headcount: saved.headcount,
                  }
                : r
            );
          } else {
            nextSundayRsvps = [
              {
                id: `sr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                weekendId: payload.weekendId,
                coupleOrMemberName: saved.displayName,
                loveCircleName: payload.loveCircleName,
                isPrayerCouple: saved.isPrayerCouple,
                isSponsorCouple: false,
                attendingEnrichment: true,
                attendingSalubong: true,
                headcount: saved.headcount,
                createdAt: nowIso,
              },
              ...state.sundayCommunityRsvps,
            ];
          }
        } else if (existingSundayRsvp) {
          nextSundayRsvps = state.sundayCommunityRsvps.filter(
            (r) => r.id !== existingSundayRsvp.id
          );
        }

        set((prev) => ({
          salubongRsvps: existing
            ? (prev.salubongRsvps ?? []).map((r) => (r.id === existing.id ? saved : r))
            : [saved, ...(prev.salubongRsvps ?? [])],
          sundayCommunityRsvps: nextSundayRsvps,
        }));

        return saved;
      },
      weekendLogisticsOffers: [
        {
          id: 'wlo-seed-1',
          weekendId: 'wknd-feb-27',
          profileId: 'cp-benjie-chita',
          displayName: 'Benjie❤️Chita Datoc',
          generalArea: 'BF Homes / Sucat, Parañaque',
          offerType: 'ride_both',
          seats: 3,
          notes: 'Leaving BF Homes Friday at 5:30 PM; happy to bring a couple up and back Sunday after Salubong.',
          flaggedPillars: ['pillar_weekend', 'pillar_community'],
          createdAt: '2026-12-01T08:00:00.000Z',
          updatedAt: '2026-12-01T08:00:00.000Z',
        },
        {
          id: 'wlo-seed-2',
          weekendId: 'wknd-feb-27',
          profileId: 'cp-rolly-joyce',
          displayName: 'Rolly❤️Joyce Delos Reyes',
          generalArea: 'San Antonio Valley / Parañaque',
          offerType: 'childcare_homecare',
          seats: 0,
          notes: 'Happy to help watch school-age children or drop off Sunday lunch for grandparents watching the kids.',
          flaggedPillars: ['pillar_weekend', 'pillar_community'],
          createdAt: '2026-12-02T10:15:00.000Z',
          updatedAt: '2026-12-02T10:15:00.000Z',
        },
      ],
      weekendRideNeeds: [
        {
          id: 'wrn-seed-1',
          weekendId: 'wknd-feb-27',
          generalArea: 'BF Homes / Sucat',
          direction: 'ride_both',
          seatsNeeded: 2,
          note: 'Couple attending their Original Weekend — needs ride Friday evening & Sunday return.',
        },
        {
          id: 'wrn-seed-2',
          weekendId: 'wknd-feb-27',
          generalArea: 'Better Living / Bicutan',
          direction: 'ride_to_venue',
          seatsNeeded: 2,
          note: 'Needs Friday evening lift to retreat house (family will pick up Sunday after Salubong).',
        },
      ],
      weekendGifts: [
        {
          id: 'wgift-seed-named',
          weekendId: 'wknd-feb-27',
          giftType: 'support_weekend',
          amountOrScope: 'Weekend Meals & Supplies Support (₱3,500)',
          estimatedAmountPhp: 3500,
          isAnonymous: false,
          donorProfileId: 'cp-benjie-chita',
          donorDisplayName: 'Benjie❤️Chita Datoc',
          notes: 'With joy and gratitude for our own Original Weekend!',
          status: 'pledged',
          flaggedPillars: ['pillar_structure_finance', 'pillar_weekend'],
          createdAt: '2026-12-02T09:00:00.000Z',
          updatedAt: '2026-12-02T09:00:00.000Z',
        },
        {
          id: 'wgift-seed-anon',
          weekendId: 'wknd-feb-27',
          giftType: 'sponsor_couple',
          amountOrScope: '1 Couple Slot Sponsored (₱8,500)',
          estimatedAmountPhp: 8500,
          isAnonymous: true,
          donorProfileId: 'cp-rolly-joyce',
          donorDisplayName: 'Rolly❤️Joyce Delos Reyes',
          notes: 'Please keep completely confidential — for a couple who would love to attend.',
          status: 'pledged',
          flaggedPillars: ['zet'],
          createdAt: '2026-12-03T11:20:00.000Z',
          updatedAt: '2026-12-03T11:20:00.000Z',
        },
      ],
      weekendAnonymousGiftSummaries: [],
      upsertLogisticsOffer: (payload) => {
        const nowIso = new Date().toISOString();
        const state = get();
        const list = state.weekendLogisticsOffers ?? [];
        const existing = payload.id ? list.find((o) => o.id === payload.id) : undefined;
        const saved: WeekendLogisticsOffer = existing
          ? {
              ...existing,
              displayName: payload.displayName,
              generalArea: payload.generalArea,
              offerType: payload.offerType,
              seats: payload.seats,
              notes: payload.notes,
              updatedAt: nowIso,
            }
          : {
              id: `wlo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              weekendId: payload.weekendId,
              userUid: payload.userUid,
              profileId: payload.profileId,
              displayName: payload.displayName,
              generalArea: payload.generalArea,
              offerType: payload.offerType,
              seats: payload.seats,
              notes: payload.notes,
              matchedCandidateId: '',
              flaggedPillars: ['pillar_weekend', 'pillar_community'],
              createdAt: nowIso,
              updatedAt: nowIso,
            };

        const actionLabel =
          saved.offerType === 'childcare_homecare'
            ? 'Home / Childcare Support'
            : `Ride Offer (${saved.generalArea})`;

        set((prev) => ({
          weekendLogisticsOffers: existing
            ? (prev.weekendLogisticsOffers ?? []).map((o) => (o.id === existing.id ? saved : o))
            : [saved, ...(prev.weekendLogisticsOffers ?? [])],
          portalNotifications: existing
            ? prev.portalNotifications
            : [
                {
                  id: `notif-wlo-${Date.now()}`,
                  recipientRoles: ['pillar_weekend', 'pillar_community', 'zet_couple', 'zet_priest'] as BoardNotificationRoleKey[],
                  eventType: 'sustain_reminder' as const,
                  title: `Clear the Way: ${actionLabel}`,
                  message: `${saved.displayName} offered ${actionLabel} (${saved.generalArea}). Flagged for Pillar 1 & Pillar 3 coordination.`,
                  href: '/weekend',
                  channelsDispatched: ['in_app'] as BoardNotificationChannel[],
                  readByRoles: [],
                  createdAt: nowIso,
                },
                ...prev.portalNotifications,
              ].slice(0, 100),
        }));
        return saved;
      },
      deleteLogisticsOffer: (offerId) =>
        set((state) => ({
          weekendLogisticsOffers: (state.weekendLogisticsOffers ?? []).filter((o) => o.id !== offerId),
          weekendRideNeeds: (state.weekendRideNeeds ?? []).map((n) =>
            n.fulfilledByOfferId === offerId ? { ...n, fulfilledByOfferId: undefined } : n
          ),
        })),
      matchLogisticsOffer: (offerId, candidateId, rideNeedId) =>
        set((state) => ({
          weekendLogisticsOffers: (state.weekendLogisticsOffers ?? []).map((o) =>
            o.id === offerId
              ? { ...o, matchedCandidateId: candidateId, updatedAt: new Date().toISOString() }
              : o
          ),
          weekendRideNeeds: rideNeedId
            ? (state.weekendRideNeeds ?? []).map((n) =>
                n.id === rideNeedId ? { ...n, fulfilledByOfferId: offerId } : n
              )
            : state.weekendRideNeeds ?? [],
        })),
      createWeekendGift: (payload) => {
        const nowIso = new Date().toISOString();
        const isAnonymous = Boolean(payload.isAnonymous);
        // STRICT ZET-ONLY RULE: Anonymous gifts flag ONLY ['zet'] and NEVER notify Pillar 1, 3, or 4.
        const flaggedPillars: WeekendGift['flaggedPillars'] = isAnonymous
          ? ['zet']
          : ['pillar_structure_finance', 'pillar_weekend'];

        const saved: WeekendGift = {
          id: `wgift-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          weekendId: payload.weekendId,
          userUid: payload.userUid,
          giftType: payload.giftType,
          amountOrScope: payload.amountOrScope,
          estimatedAmountPhp: payload.estimatedAmountPhp,
          isAnonymous,
          donorProfileId: payload.donorProfileId,
          donorDisplayName: payload.donorDisplayName,
          notes: payload.notes,
          proofAttachment: payload.proofAttachment,
          status: 'pledged',
          flaggedPillars,
          createdAt: nowIso,
          updatedAt: nowIso,
        };

        const notifRecipients: BoardNotificationRoleKey[] = isAnonymous
          ? ['zet_couple', 'zet_priest']
          : ['pillar_structure', 'pillar_weekend', 'zet_couple', 'zet_priest'];

        set((prev) => ({
          weekendGifts: [saved, ...(prev.weekendGifts ?? [])],
          portalNotifications: [
            {
              id: `notif-gift-${Date.now()}`,
              recipientRoles: notifRecipients,
              eventType: 'sustain_reminder' as const,
              title: isAnonymous
                ? 'ZET-Only: New Anonymous Weekend Gift Awaiting Confirmation'
                : `Keep the Dream Alive: ${saved.amountOrScope}`,
              message: isAnonymous
                ? `An anonymous gift (${saved.amountOrScope}) was pledged for the upcoming Weekend. Visible exclusively to ZET for private confirmation.`
                : `${saved.donorDisplayName} pledged ${saved.amountOrScope}. Flagged for Pillar 4 Finance and Pillar 1.`,
              href: isAnonymous ? '/zet' : '/structure',
              channelsDispatched: ['in_app'] as BoardNotificationChannel[],
              readByRoles: [],
              createdAt: nowIso,
            },
            ...prev.portalNotifications,
          ].slice(0, 100),
        }));

        return saved;
      },
      confirmWeekendGift: (giftId) => {
        const state = get();
        const target = (state.weekendGifts ?? []).find((g) => g.id === giftId);
        if (!target) return null;
        const nowIso = new Date().toISOString();

        let publishedSummary: WeekendAnonymousGiftSummary | null = null;
        if (target.isAnonymous) {
          const summaryLabel =
            target.giftType === 'sponsor_couple'
              ? `Anonymous Gift: ${target.amountOrScope} (Couple / Priest Slot Sponsored)`
              : `Anonymous Weekend Support: ${target.amountOrScope}`;
          publishedSummary = {
            id: `agiftsum-${target.id}`,
            weekendId: target.weekendId,
            giftType: target.giftType,
            summaryLabel,
            amountOrScope: target.amountOrScope,
            estimatedAmountPhp: target.estimatedAmountPhp,
            confirmedAt: nowIso,
          };
        }

        set((prev) => {
          const nextSummaries = publishedSummary
            ? [
                publishedSummary,
                ...(prev.weekendAnonymousGiftSummaries ?? []).filter(
                  (s) => s.id !== publishedSummary!.id
                ),
              ]
            : prev.weekendAnonymousGiftSummaries ?? [];

          return {
            weekendGifts: (prev.weekendGifts ?? []).map((g) =>
              g.id === giftId
                ? { ...g, status: 'confirmed', confirmedAt: nowIso, updatedAt: nowIso }
                : g
            ),
            weekendAnonymousGiftSummaries: nextSummaries,
            portalNotifications: publishedSummary
              ? [
                  {
                    id: `notif-ags-${Date.now()}`,
                    recipientRoles: ['pillar_structure_finance', 'pillar_structure', 'pillar_weekend'] as BoardNotificationRoleKey[],
                    eventType: 'sustain_reminder' as const,
                    title: 'ZET Confirmed an Anonymous Weekend Gift',
                    message: `${publishedSummary.summaryLabel} — confirmed by ZET and ready for Weekend & Finance accounting (donor identity remains strictly confidential).`,
                    href: '/structure',
                    channelsDispatched: ['in_app'] as BoardNotificationChannel[],
                    readByRoles: [],
                    createdAt: nowIso,
                  },
                  ...prev.portalNotifications,
                ].slice(0, 100)
              : prev.portalNotifications,
          };
        });

        return publishedSummary;
      },
      deleteWeekendGift: (giftId) =>
        set((state) => ({
          weekendGifts: (state.weekendGifts ?? []).filter((g) => g.id !== giftId),
          weekendAnonymousGiftSummaries: (state.weekendAnonymousGiftSummaries ?? []).filter(
            (s) => s.id !== `agiftsum-${giftId}`
          ),
        })),
      deleteWeekendVolunteerSignup: (id) =>
        set((state) => ({
          weekendVolunteerSignups: (state.weekendVolunteerSignups ?? []).filter((v) => v.id !== id),
        })),
      pastoralCareNotes: [],
      upsertPastoralCareNote: (note) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const list = state.pastoralCareNotes ?? [];
          const existing = note.id ? list.find((n) => n.id === note.id) : undefined;
          if (existing) {
            return {
              pastoralCareNotes: list.map((n) =>
                n.id === existing.id
                  ? { ...n, ...note, id: existing.id, createdAt: existing.createdAt, updatedAt: nowIso }
                  : n
              ),
            };
          }
          return {
            pastoralCareNotes: [
              {
                ...note,
                id: note.id || `pcn-${Date.now()}`,
                createdAt: note.createdAt || nowIso,
                updatedAt: nowIso,
              },
              ...list,
            ],
          };
        }),
      deletePastoralCareNote: (id) =>
        set((state) => ({
          pastoralCareNotes: (state.pastoralCareNotes ?? []).filter((n) => n.id !== id),
        })),
      milestonePalancaNotes: [],
      addMilestonePalancaNote: ({ profileId, authorName, message }) =>
        set((state) => ({
          milestonePalancaNotes: [
            {
              id: `mpn-${Date.now()}`,
              profileId,
              authorName: authorName.trim() || 'WWME DOP Community',
              message: message.trim(),
              createdAt: new Date().toISOString(),
            },
            ...(state.milestonePalancaNotes ?? []),
          ],
        })),

      satelliteUnits: SEED_SATELLITE_UNITS,
      addSatelliteUnit: (payload) =>
        set((state) => ({
          satelliteUnits: [
            {
              ...payload,
              id: `sat-${Date.now()}`,
              createdAt: new Date().toISOString(),
            },
            ...state.satelliteUnits,
          ],
        })),
      updateSatelliteUnitStatus: (id, status) =>
        set((state) => ({
          satelliteUnits: state.satelliteUnits.map((s) =>
            s.id === id ? { ...s, status } : s
          ),
        })),

      // Widow & Widower Life Cycle & Memorial Continuity (Migration 017)
      pastoralCareAlerts: [],
      reportSpousalPassing: (profileId, payload) => {
        let formattedName: string | undefined;
        set((state) => {
          const existing = state.communityProfiles.find((p) => p.id === profileId);
          if (!existing || existing.entityType !== 'couple') return state;

          const nowIso = new Date().toISOString();
          const newDisplayName = formatWidowedDisplayName({
            deceasedPartner: payload.deceasedPartner,
            husbandNickname: existing.husbandNickname,
            husbandFirstName: existing.husbandFirstName,
            husbandLastName: existing.husbandLastName,
            wifeNickname: existing.wifeNickname,
            wifeFirstName: existing.wifeFirstName,
            wifeLastName: existing.wifeLastName,
          });
          formattedName = newDisplayName;

          const deceasedName =
            payload.deceasedPartner === 'husband'
              ? existing.husbandNickname || existing.husbandFirstName || 'Husband'
              : existing.wifeNickname || existing.wifeFirstName || 'Wife';
          const oldNameLower = existing.displayName.trim().toLowerCase();

          const updatedProfile: CommunityProfile = {
            ...existing,
            displayName: newDisplayName,
            maritalStatus: 'widowed',
            deceasedPartner: payload.deceasedPartner,
            dateOfPassing: payload.dateOfPassing || existing.dateOfPassing,
            memorialNotes: payload.memorialNotes || existing.memorialNotes,
            survivingSpousePhone: payload.survivingSpousePhone || existing.survivingSpousePhone,
            survivingSpouseEmail: payload.survivingSpouseEmail || existing.survivingSpouseEmail,
            husbandEmail:
              payload.deceasedPartner === 'wife' && payload.survivingSpouseEmail
                ? payload.survivingSpouseEmail
                : existing.husbandEmail,
            wifeEmail:
              payload.deceasedPartner === 'husband' && payload.survivingSpouseEmail
                ? payload.survivingSpouseEmail
                : existing.wifeEmail,
            husbandPhone:
              payload.deceasedPartner === 'wife' && payload.survivingSpousePhone
                ? payload.survivingSpousePhone
                : existing.husbandPhone,
            wifePhone:
              payload.deceasedPartner === 'husband' && payload.survivingSpousePhone
                ? payload.survivingSpousePhone
                : existing.wifePhone,
            updatedAt: nowIso,
          };

          // 1. Automated Bereavement Alert for ZET Priest & Love Circle Coordinator
          const bereavementAlert: PastoralCareAlert = {
            id: `pcalert-${Date.now()}`,
            profileId: existing.id,
            coupleDisplayName: newDisplayName,
            homeParish: existing.homeParish,
            alertType: 'bereavement',
            message: `Spousal passing reported for ${newDisplayName}${payload.dateOfPassing ? ` (Date of Passing: ${payload.dateOfPassing})` : ''}. Please arrange Mass intentions and Love Circle pastoral care.`,
            isResolved: false,
            createdAt: nowIso,
          };

          // 2. Auto-transition active Presenting Team status -> Presenter Emeritus / In Memoriam
          const nextPresentingManifest = state.presentingTeamsManifest.map((m) =>
            m.profileId === existing.id || m.displayName.trim().toLowerCase() === oldNameLower
              ? {
                  ...m,
                  displayName: newDisplayName,
                  status: 'on_leave' as const,
                  notes: `${m.notes ? `${m.notes} ` : ''}[Transferred to Presenter Emeritus / In Memoriam following the passing of †${deceasedName}. Qualified to serve as Workshopper, Formation Mentor, or Prayer Partner.]`,
                  updatedAt: nowIso,
                }
              : m
          );

          // 3. Cascade memorial displayName across rosters, teams, and mandates
          const nextRosters = state.weekendRosters.map((r) =>
            r.participantId === existing.id || r.participantName.trim().toLowerCase() === oldNameLower
              ? { ...r, participantName: newDisplayName, updatedAt: nowIso }
              : r
          );
          const nextTeams = state.weekendTeams.map((t) =>
            t.coupleOrPriestName.trim().toLowerCase() === oldNameLower
              ? { ...t, coupleOrPriestName: newDisplayName }
              : t
          );
          const nextMandates = state.ecclesialMandates.map((m) =>
            m.profileId === existing.id || m.leaderDisplayName.trim().toLowerCase() === oldNameLower
              ? { ...m, leaderDisplayName: newDisplayName, updatedAt: nowIso }
              : m
          );

          // 4. Credential Continuity: re-bind registered account email to surviving spouse if provided
          const nextRegisteredAccounts = payload.survivingSpouseEmail
            ? state.registeredAccounts.map((a) =>
                a.profileId === existing.id
                  ? { ...a, email: payload.survivingSpouseEmail!.trim().toLowerCase() }
                  : a
              )
            : state.registeredAccounts;

          const auditEntry = createNextAuditEntry(
            state.auditLogs,
            state.authEmail || state.activeRole,
            {
              entity_type: 'community_profile',
              tab_name: 'Community_Profiles',
              entry_id: existing.id,
              action: 'UPDATE',
              old_data: { displayName: existing.displayName, maritalStatus: existing.maritalStatus ?? 'active_married' },
              new_data: {
                displayName: newDisplayName,
                maritalStatus: 'widowed',
                deceasedPartner: payload.deceasedPartner,
                dateOfPassing: payload.dateOfPassing,
              },
            }
          );

          return {
            communityProfiles: state.communityProfiles.map((p) =>
              p.id === existing.id ? updatedProfile : p
            ),
            pastoralCareAlerts: [bereavementAlert, ...state.pastoralCareAlerts],
            presentingTeamsManifest: nextPresentingManifest,
            weekendRosters: nextRosters,
            weekendTeams: nextTeams,
            ecclesialMandates: nextMandates,
            registeredAccounts: nextRegisteredAccounts,
            auditLogs: [...state.auditLogs, auditEntry],
          };
        });
        return { ok: Boolean(formattedName), formattedName };
      },
      addPastoralCareAlert: (alert) =>
        set((state) => ({
          pastoralCareAlerts: [
            {
              ...alert,
              id: `pca-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              isResolved: false,
              createdAt: new Date().toISOString(),
            },
            ...state.pastoralCareAlerts,
          ],
        })),
      updatePastoralCareAlert: (alertId, patch) =>
        set((state) => ({
          pastoralCareAlerts: state.pastoralCareAlerts.map((a) =>
            a.id === alertId ? { ...a, ...patch } : a
          ),
        })),
      resolvePastoralCareAlert: (alertId) =>
        set((state) => ({
          pastoralCareAlerts: state.pastoralCareAlerts.map((a) =>
            a.id === alertId ? { ...a, isResolved: true } : a
          ),
        })),

      // National Deeper Weekend Registry & Pre-Team Formation Gateway (Migration 018)
      deeperWeekends: [],
      deeperWeekendParticipants: [],
      createDeeperWeekend: (payload) => {
        const id = `deeper-${Date.now()}`;
        const nowIso = new Date().toISOString();
        set((state) => ({
          deeperWeekends: [
            {
              ...payload,
              id,
              tier: 'national_net',
              totalCandidateCouples: 0,
              totalCandidatePriests: 0,
              createdAt: nowIso,
              updatedAt: nowIso,
            },
            ...state.deeperWeekends,
          ],
        }));
        return id;
      },
      addDeeperWeekendParticipant: (payload) =>
        set((state) => {
          const nowIso = new Date().toISOString();
          const alreadyExists = state.deeperWeekendParticipants.some(
            (p) =>
              p.deeperWeekendId === payload.deeperWeekendId &&
              p.participantName.trim().toLowerCase() === payload.participantName.trim().toLowerCase()
          );
          if (alreadyExists) return state;

          const created: DeeperWeekendParticipant = {
            ...payload,
            id: `dp-${Date.now()}`,
            attendanceStatus: 'registered',
            createdAt: nowIso,
          };
          const nextParticipants = [created, ...state.deeperWeekendParticipants];
          const nextDeeperWeekends = state.deeperWeekends.map((dw) => {
            if (dw.id !== payload.deeperWeekendId) return dw;
            const list = nextParticipants.filter((p) => p.deeperWeekendId === dw.id);
            return {
              ...dw,
              totalCandidateCouples: list.filter((p) => p.participantType === 'couple').length,
              totalCandidatePriests: list.filter((p) => p.participantType === 'priest_religious').length,
              updatedAt: nowIso,
            };
          });
          return {
            deeperWeekendParticipants: nextParticipants,
            deeperWeekends: nextDeeperWeekends,
          };
        }),
      updateDeeperParticipantChecklist: (participantId, patch) =>
        set((state) => ({
          deeperWeekendParticipants: state.deeperWeekendParticipants.map((p) =>
            p.id === participantId ? { ...p, ...patch } : p
          ),
        })),
      commissionDeeperParticipant: (participantId, assignedWorkshopperCouple) =>
        set((state) => {
          const participant = state.deeperWeekendParticipants.find((p) => p.id === participantId);
          if (!participant) return state;
          const dw = state.deeperWeekends.find((w) => w.id === participant.deeperWeekendId);
          const nowIso = new Date().toISOString();

          const nextParticipants = state.deeperWeekendParticipants.map((p) =>
            p.id === participantId
              ? {
                  ...p,
                  attendanceStatus: 'attended_commissioned' as const,
                  assignedWorkshopperCouple:
                    assignedWorkshopperCouple?.trim() || p.assignedWorkshopperCouple,
                }
              : p
          );

          // 1. Automatically update CommunityProfile Deeper milestone attributes
          const normName = participant.participantName.trim().toLowerCase();
          const nextProfiles = state.communityProfiles.map((prof) => {
            const matched =
              (participant.profileId && prof.id === participant.profileId) ||
              prof.displayName.trim().toLowerCase() === normName;
            if (!matched || !dw) return prof;
            return {
              ...prof,
              deeperWeekendDate: dw.endDate,
              deeperWeekendBatchLabel: dw.batchLabel,
              deeperVenue: dw.venueName,
              deeperPresentingCouple: dw.presentingCoupleName,
              deeperPresentingPriest: dw.presentingPriestName,
              preTeamStatus: 'deeper_completed' as const,
              updatedAt: nowIso,
            };
          });

          // 2. Automated Post-Deeper Workshopping Handshake: unlock Set 1 Workshopping in Pillar 2
          const existingManifest = state.presentingTeamsManifest.find(
            (m) =>
              (participant.profileId && m.profileId === participant.profileId) ||
              m.displayName.trim().toLowerCase() === normName
          );
          const nextManifest = existingManifest
            ? state.presentingTeamsManifest.map((m) =>
                m.id === existingManifest.id
                  ? {
                      ...m,
                      status: 'writing_set_1' as const,
                      currentSetWriting: 'set_1' as const,
                      deeperWeekendDate: dw?.endDate ?? m.deeperWeekendDate,
                      deeperWeekendVenue: dw?.venueName ?? m.deeperWeekendVenue,
                      assignedWorkshopperCouple:
                        assignedWorkshopperCouple?.trim() || m.assignedWorkshopperCouple,
                      updatedAt: nowIso,
                    }
                  : m
              )
            : [
                {
                  id: `pt-deeper-${Date.now()}`,
                  profileId: participant.profileId,
                  displayName: participant.participantName,
                  entityType:
                    participant.participantType === 'priest_religious'
                      ? ('priest' as const)
                      : ('couple' as const),
                  homeParish: participant.sponsoringZone || 'Diocese of Parañaque',
                  status: 'writing_set_1' as const,
                  deeperWeekendDate: dw?.endDate,
                  deeperWeekendVenue: dw?.venueName,
                  assignedWorkshopperCouple: assignedWorkshopperCouple?.trim() || undefined,
                  currentSetWriting: 'set_1' as const,
                  talksCompletedCount: 0,
                  notes: dw
                    ? `Commissioned at ${dw.batchLabel} (${dw.venueName}) under ${dw.presentingCoupleName} & ${dw.presentingPriestName}. Ready for Set 1 Workshopping.`
                    : 'Commissioned at National Deeper Weekend. Ready for Set 1 Workshopping.',
                  updatedAt: nowIso,
                },
                ...state.presentingTeamsManifest,
              ];

          return {
            deeperWeekendParticipants: nextParticipants,
            communityProfiles: nextProfiles,
            presentingTeamsManifest: nextManifest,
          };
        }),

      resetDemoData: () =>
        set({
          isAuthenticated: false,
          authEmail: '',
          isProfileCompleted: true,
          weekends: SEED_WEEKENDS,
          deletedWeekendIds: [],
          deletedProfileIds: [],
          activeWeekendId: 'wknd-feb-27',
          assignedWeekendIdForTeam: 'wknd-feb-27',
          weekendTeams: SEED_WEEKEND_TEAMS,
          candidates: SEED_CANDIDATES,
          deletedRegistrationTombstones: [],
          scheduleItems: SEED_SCHEDULE,
          prayerVigilSlots: SEED_PRAYER_VIGIL,
          liturgyChecklist: SEED_LITURGY_CHECKLIST,
          salubongTasks: SEED_SALUBONG_TASKS,
          loveCircles: SEED_LOVE_CIRCLES,
          encounteredCouples: [],
          formationPipeline: SEED_FORMATION_PIPELINE,
          ledgerEntries: SEED_LEDGER_ENTRIES,
          boardMeetings: SEED_BOARD_MEETINGS,
          actionItems: SEED_ACTION_ITEMS,
          safeguardingAudits: SEED_SAFEGUARDING_AUDITS,
          safeguardingIncidents: SEED_SAFEGUARDING_INCIDENTS,
          communityEvents: SEED_COMMUNITY_EVENTS,
          eventRsvps: [],
          eventRoleAssignments: SEED_EVENT_ROLES,
          sundayPrograms: SEED_SUNDAY_PROGRAMS,
          sundayCommunityRsvps: SEED_SUNDAY_RSVPS,
          ecclesialMandates: SEED_ECCLESIAL_MANDATES,
          weekendRosters: SEED_WEEKEND_ROSTERS,
          weekendAdminReports: SEED_WEEKEND_ADMIN_REPORTS,
          weekendFinancialReports: SEED_WEEKEND_FINANCIAL_REPORTS,
          weekendStagingCockpits: SEED_WEEKEND_STAGING_COCKPITS,
          weekendPreTeamDiscernments: [],
          preWeekendTasks: SEED_PRE_WEEKEND_TASKS,
          palancaManifests: [],
          prayerCouplePairings: [],
          libraryDocuments: SEED_LIBRARY_DOCUMENTS,
          communityProfiles: CLEAN_SLATE_COMMUNITY_PROFILES,
          claimedProfileId: 'cp-master-zet',
          boardAccountClaims: [],
          pillarSubmissions: [],
          presentingTeamsManifest: [],
          teamWorkshoppingLogs: [],
          rookieWeekendRecords: SEED_ROOKIE_WEEKEND_RECORDS,
          candidatePrayerMatches: SEED_CANDIDATE_PRAYER_MATCHES,
          postWeekendBridging: SEED_POST_WEEKEND_BRIDGING,
          satelliteUnits: SEED_SATELLITE_UNITS,
          pastoralCareAlerts: [],
          deeperWeekends: [],
          deeperWeekendParticipants: [],
        }),
    }),
    {
      name: 'wwme-ph-portal-live-v1',
      version: 2,
      storage: createJSONStorage(() => safePortalStorage),
      partialize: (state) => {
        if (!isCloudSyncActive()) return state;
        // When cloud sync is active, avoid storing sensitive community records in browser localStorage
        const safeState: Record<string, unknown> = {};
        const excludedInCloud = new Set([
          'registeredAccounts',
          'ledgerEntries',
          'monthlyReconciliations',
          'financeTalk12Offerings',
          'financeCheckbook',
          'ticketCampaigns',
          'ticketAssignments',
          'weekendFinancialReports',
          'weekendAdminReports',
          'safeguardingIncidents',
          'safeguardingAudits',
          'pastoralCareAlerts',
          'pastoralCareNotes',
          'weekendPreTeamDiscernments',
          'auditLogs',
          'boardInvitations',
          'pillarInvitations',
          'boardAccountClaims',
          'pillarSubmissions',
          'candidateReferrals',
          'candidates',
          'portalNotifications',
          'prayerCoupleOffers',
          'weekendGifts',
        ]);
        for (const [k, v] of Object.entries(state)) {
          if (typeof v === 'function') continue;
          if (excludedInCloud.has(k)) continue;
          if (k === 'communityProfiles' && Array.isArray(v)) {
            safeState[k] = (v as CommunityProfile[]).map(sanitizeProfileForPublic);
            continue;
          }
          safeState[k] = v;
        }
        return safeState as unknown as CommunioState;
      },
      merge: (persistedState, currentState) => {
        const persisted = (persistedState as Partial<CommunioState> | undefined) ?? {};
        const deletedW = new Set(persisted.deletedWeekendIds ?? []);
        const deletedP = new Set(persisted.deletedProfileIds ?? []);

        const savedWeekends = (persisted.weekends ?? []).map((w) => {
          // Upgrade legacy hardcoded Villa Silvina default on active Feb '27 Weekend to St. Joseph Friary
          // while keeping historical Mar 2019 (wknd-mar-19) and any other Weekend venues untouched.
          if (
            w.id === 'wknd-feb-27' &&
            /^villa silvina retreat house(?:,\s*tagaytay)?$/i.test((w.venueName || '').trim())
          ) {
            return {
              ...w,
              venueName: DEFAULT_WEEKEND_VENUE_NAME,
              venueAddress: DEFAULT_WEEKEND_VENUE_ADDRESS,
            };
          }
          return w;
        });
        const savedWeekendIds = new Set(savedWeekends.map((w) => w.id));
        const mergedWeekends = [
          ...savedWeekends,
          ...currentState.weekends.filter(
            (w) => !savedWeekendIds.has(w.id) && !deletedW.has(w.id)
          ),
        ];

        const seedProfileById = new Map(
          currentState.communityProfiles.map((p) => [p.id, p])
        );
        const savedProfiles = (persisted.communityProfiles ?? []).map((p) => {
          const seed = seedProfileById.get(p.id);
          if (!seed || !seed.presentingTeamStatus) return p;
          return {
            ...p,
            memberStatus:
              seed.memberStatus === 'presenter' && p.memberStatus === 'encountered'
                ? 'presenter'
                : p.memberStatus,
            presentingTeamStatus: p.presentingTeamStatus ?? seed.presentingTeamStatus,
            qualifiedTalkSets: p.qualifiedTalkSets ?? seed.qualifiedTalkSets,
            writingTalkSet: p.writingTalkSet ?? seed.writingTalkSet,
            ao2019UpdatedSets: p.ao2019UpdatedSets ?? seed.ao2019UpdatedSets,
            ao2019TeamMeetingUpdated:
              p.ao2019TeamMeetingUpdated ?? seed.ao2019TeamMeetingUpdated,
            workshopperStatus: p.workshopperStatus ?? seed.workshopperStatus,
            presentingSetCounts: p.presentingSetCounts ?? seed.presentingSetCounts,
            presentingRemarks: p.presentingRemarks ?? seed.presentingRemarks,
            preTeamStatus: p.preTeamStatus ?? seed.preTeamStatus,
          };
        });
        const savedProfileIds = new Set(savedProfiles.map((p) => p.id));
        const mergedProfiles = [
          ...savedProfiles,
          ...currentState.communityProfiles.filter(
            (p) => !savedProfileIds.has(p.id) && !deletedP.has(p.id)
          ),
        ];

        const savedRosters = persisted.weekendRosters ?? [];
        const savedRosterIds = new Set(savedRosters.map((r) => r.rosterId));
        const mergedRosters = [
          ...savedRosters,
          ...currentState.weekendRosters.filter(
            (r) =>
              !savedRosterIds.has(r.rosterId) &&
              !deletedW.has(r.weekendId) &&
              !deletedP.has(r.participantId)
          ),
        ];

        const canonicalMandateIds = new Set(currentState.ecclesialMandates.map((m) => m.id));
        const retiredFictionalMandateIds = new Set([
          'mand-hist-zet-1995',
          'mand-hist-net-2004',
          'mand-pioneer-net-1979-couple',
          'mand-pioneer-zet-1984-couple',
          'mand-zet-current-priest',
        ]);
        const customMandates = (persisted.ecclesialMandates ?? []).filter(
          (m) => !canonicalMandateIds.has(m.id) && !retiredFictionalMandateIds.has(m.id)
        );
        const mergedMandates = [...currentState.ecclesialMandates, ...customMandates];

        // Purge retired fictional placeholder Rookie & Bridging IDs while preserving all real user entries
        const retiredPlaceholderRookieIds = new Set(['rookie-1', 'rookie-2', 'rookie-3', 'rookie-4']);
        const retiredPlaceholderBridgeIds = new Set(['bridge-1', 'bridge-2']);
        const retiredLegacyFebCandidateIds = new Set([
          'cand-1',
          'cand-2',
          'cand-3',
          'cand-4',
          'cand-5',
          'cand-6',
        ]);

        const savedCandidates = (persisted.candidates ?? []).filter(
          (c) => !retiredLegacyFebCandidateIds.has(c.id)
        );
        const savedCandidateIds = new Set(savedCandidates.map((c) => c.id));
        const mergedCandidates = [
          ...savedCandidates,
          ...currentState.candidates.filter(
            (c) => !savedCandidateIds.has(c.id) && !deletedW.has(c.weekendId)
          ),
        ];

        const savedPrayerMatches = persisted.candidatePrayerMatches ?? [];
        const savedPrayerMatchCandidateIds = new Set(savedPrayerMatches.map((m) => m.candidateId));
        const mergedPrayerMatches = [
          ...savedPrayerMatches,
          ...currentState.candidatePrayerMatches.filter(
            (m) => !savedPrayerMatchCandidateIds.has(m.candidateId) && !deletedW.has(m.weekendId)
          ),
        ];

        const savedFinancialReports = persisted.weekendFinancialReports ?? [];
        const savedFinancialIds = new Set(savedFinancialReports.map((r) => r.id));
        const mergedFinancialReports = [
          ...savedFinancialReports,
          ...currentState.weekendFinancialReports.filter(
            (r) => !savedFinancialIds.has(r.id) && !deletedW.has(r.weekendId)
          ),
        ];

        const savedStagingCockpits = persisted.weekendStagingCockpits ?? [];
        const savedStagingIds = new Set(savedStagingCockpits.map((c) => c.weekendId));
        const mergedStagingCockpits = [
          ...savedStagingCockpits,
          ...currentState.weekendStagingCockpits.filter(
            (c) => !savedStagingIds.has(c.weekendId) && !deletedW.has(c.weekendId)
          ),
        ];

        return {
          ...currentState,
          ...persisted,
          deletedWeekendIds: Array.from(deletedW),
          deletedProfileIds: Array.from(deletedP),
          weekends: mergedWeekends,
          candidates: mergedCandidates,
          communityProfiles: mergedProfiles,
          weekendRosters: mergedRosters,
          weekendFinancialReports: mergedFinancialReports,
          weekendStagingCockpits: mergedStagingCockpits,
          weekendPreTeamDiscernments:
            persisted.weekendPreTeamDiscernments ?? currentState.weekendPreTeamDiscernments,
          ecclesialMandates: mergedMandates,
          rookieWeekendRecords: (persisted.rookieWeekendRecords ?? []).filter(
            (r) => !retiredPlaceholderRookieIds.has(r.id)
          ),
          candidatePrayerMatches: mergedPrayerMatches,
          postWeekendBridging: (persisted.postWeekendBridging ?? []).filter(
            (b) => !retiredPlaceholderBridgeIds.has(b.id)
          ),
          satelliteUnits:
            persisted.satelliteUnits && persisted.satelliteUnits.length > 0
              ? persisted.satelliteUnits
              : currentState.satelliteUnits,
          pastoralCareAlerts:
            persisted.pastoralCareAlerts ?? currentState.pastoralCareAlerts,
          deeperWeekends: persisted.deeperWeekends ?? currentState.deeperWeekends,
          deeperWeekendParticipants:
            persisted.deeperWeekendParticipants ?? currentState.deeperWeekendParticipants,
          financeAnnualBudget:
            persisted.financeAnnualBudget && persisted.financeAnnualBudget.length > 0
              ? persisted.financeAnnualBudget
              : currentState.financeAnnualBudget,
          financeSpecialFunding:
            persisted.financeSpecialFunding && persisted.financeSpecialFunding.length > 0
              ? persisted.financeSpecialFunding
              : currentState.financeSpecialFunding,
          financeCheckbook: persisted.financeCheckbook ?? currentState.financeCheckbook,
          monthlyReconciliations:
            persisted.monthlyReconciliations && persisted.monthlyReconciliations.length > 0
              ? persisted.monthlyReconciliations
              : currentState.monthlyReconciliations,
          weekendFeeHandoffSummaries:
            persisted.weekendFeeHandoffSummaries ?? currentState.weekendFeeHandoffSummaries,
          financeTalk12Offerings:
            persisted.financeTalk12Offerings && persisted.financeTalk12Offerings.length > 0
              ? persisted.financeTalk12Offerings
              : currentState.financeTalk12Offerings,
          financeComplianceFilings:
            persisted.financeComplianceFilings && persisted.financeComplianceFilings.length > 0
              ? persisted.financeComplianceFilings
              : currentState.financeComplianceFilings,
          financeTransmissionBundle:
            persisted.financeTransmissionBundle && persisted.financeTransmissionBundle.length > 0
              ? persisted.financeTransmissionBundle
              : currentState.financeTransmissionBundle,
        };
      },
    }
  )
);
