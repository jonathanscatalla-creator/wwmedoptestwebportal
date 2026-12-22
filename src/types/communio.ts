export type CanonicalPillar =
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure';

export type StructurePortfolio = 'secretariat' | 'finance' | 'governance';

export type StructurePortfolioRole =
  | 'pillar_structure_secretariat'
  | 'pillar_structure_finance'
  | 'pillar_structure_governance';

export type UserRole =
  | 'zet_couple'
  | 'zet_priest'
  | CanonicalPillar
  | StructurePortfolioRole
  | 'presenting_team'
  | 'encountered_member';

export type ModuleKey =
  | 'overview'
  | 'zet_approvals'
  | 'pillar_workspace'
  | 'team_portal'
  | 'member_portal'
  | 'weekend'
  | 'teams'
  | 'community'
  | 'structure'
  | 'scheduler'
  | 'continuity'
  | 'profiles'
  | 'library'
  | 'finance'
  | 'secretariat'
  | 'weekend_scheduler'
  | 'admin_report'
  | 'messenger'
  | 'safeguarding'
  | 'audit_log'
  | 'my_profile';

export interface BoardProfile {
  id: string;
  husbandName?: string;
  wifeName?: string;
  coupleNickname: string;
  priestTitle?: string;
  role: UserRole;
  phone: string;
  email: string;
  homeParish: string;
}

export type WeekendStatus = 'planning' | 'active' | 'completed';

export type WeekendMode =
  | 'live_in_3day'
  | 'live_in_2day'
  | 'live_in_weekday'
  | 'live_out'
  | 'format_3re'
  | 'virtual_online';

export interface ThreeReSession {
  sessionNumber: number; // 1..6
  label: string;         // e.g., 'Week 1 — Session 1 (Friday PM)'
  date: string;          // YYYY-MM-DD
  startTime: string;     // HH:MM
  endTime: string;       // HH:MM
}

export type WeekendFormat = 'Live-in 3-Day' | 'Compressed 2-Day' | 'Non-Live-in';
export type WeekendSheetStatus = 'Planned' | 'Open' | 'Completed' | 'Cancelled';
export type WeekendRosterRole =
  | 'Team Couple'
  | 'Team Priest'
  | 'Head Couple'
  | 'Presenting Couple'
  | 'Weekender';
export type WeekendRosterAttendance = 'Confirmed' | 'Pending' | 'Attended' | 'Cancelled';

export type WeekendFormatMode =
  | 'Live-In (2-Day)'
  | 'Live-In (3-Day)'
  | 'Live-In (Weekday)'
  | 'Live-Out'
  | '3RE'
  | 'Virtual';

export interface WeekendOperationalFinance {
  perCoupleRate: number;
  venueDepositPaid: number;
  venueBalanceDue: number;
  suppliesBudget: number;
  paraphernaliaBudget?: number;
  marketingBudget?: number;
  notes?: string;
}

export interface WeekendBatch {
  id: string;
  batchNumber: number;
  title?: string;
  mode?: WeekendMode;
  formatMode?: WeekendFormatMode;
  extendedDialogueMinutes?: 75 | 90;
  virtualMeetingUrl?: string;
  virtualMeetingId?: string;
  virtualPasscode?: string;
  techHostCouple?: string;
  sessionDates?: ThreeReSession[];
  curfewTime?: string;
  parkingCapacity?: string;
  roomCount?: number;
  format?: WeekendFormat;
  sheetStatus?: WeekendSheetStatus;
  theme?: string;
  venueName: string;
  venueAddress: string;
  venueMapsUrl?: string;
  startDate: string;
  endDate: string;
  status: WeekendStatus;
  presentingCouple1?: string;
  presentingCouple2?: string;
  presentingCouple3?: string;
  presentingPriest?: string;
  adminCouple?: string;
  pillar2Synced?: boolean;
  salubongEnrichmentBy?: string;
  sundayTakeReportStatus?: 'pending' | 'submitted_to_finance';
  operationalFinance?: WeekendOperationalFinance;
  anonymousOfferingCollected?: number;
  notes?: string;
  createdAt?: string;
  classPhotoUrl?: string;
  driveFolderId?: string;
  driveFolderPath?: string;
}

export interface WeekendRosterEntry {
  rosterId: string;
  weekendId: string;
  participantType: 'Couple' | 'Priest';
  participantId: string;
  participantName: string;
  role: WeekendRosterRole;
  attendanceStatus: WeekendRosterAttendance;
  updatedAt: string;
}

export type TeamRoleType =
  | 'set_1'
  | 'set_2'
  | 'set_3_mentor'
  | 'presenting_priest'
  | 'coordinators'
  | 'bell_ringer'
  | 'sacristan'
  | 'registration_team';

export interface WeekendTeamAssignment {
  id: string;
  weekendId: string;
  roleType: TeamRoleType;
  coupleOrPriestName: string;
  contactPhone: string;
}

export type RegFeeStatus = 'pending' | 'partial' | 'paid';

export type CandidatePipelineStage =
  | 'inquired'
  | 'invited_sponsor'
  | 'confirmed'
  | 'waitlisted'
  | 'cancelled'
  | 'deposit_paid'
  | 'room_assigned'
  | 'ready';

export interface CandidateCouple {
  id: string;
  weekendId: string;
  applicantType?: 'couple' | 'priest' | 'religious';
  husbandName: string;
  husbandNickname: string;
  wifeName: string;
  wifeNickname: string;
  contactNumber: string;
  homeParish: string;
  weddingAnniversary: string;
  dietaryRestrictions: string;
  medicalMobilityNotes: string;
  roomNumber: string;
  regFeeStatus: RegFeeStatus;
  amountPaid: number;
  /** Quietly flags Pillar 4 Finance Upcoming Weekend Needs sponsorship counter (one-way handoff) */
  needsFinancialAssistance?: boolean;
  palancaReceived: boolean;
  pipelineStage: CandidatePipelineStage;
  sponsorCouple: string;
  loveLetterCount: number;
  checkedIn: boolean;
  nametagIssued: boolean;
  roomKeyIssued: boolean;
  graduatedToDirectory?: boolean;
  /** RA 10173 Data Minimization: opt-in contact provenance & post-Weekend auto-purge flag */
  userProvidedPhone?: boolean;
  userProvidedAddress?: boolean;
  carpoolPickupAddress?: string;
  retainPhonePostWeekend?: boolean;
  email?: string;
  /** Tracks live Firestore/Sheets provenance so SEED_CANDIDATES are never mixed with live sign-ups */
  source?: 'seed' | 'firestore_public_apply' | 'firestore_weekend_reg' | 'google_sheets' | 'portal_manual';
  submittedAt?: string;
}

export type ScheduleStatus = 'upcoming' | 'in_progress' | 'dialogue_active' | 'done';

export interface ScheduleItem {
  id: string;
  weekendId: string;
  sortOrder: number;
  dayNumber: 1 | 2 | 3;
  scheduledTime: string;
  activityTitle: string;
  talkCode?: string;
  presenterRole: 'set_1' | 'set_2' | 'set_3' | 'priest' | 'all' | 'coordinators';
  status: ScheduleStatus;
  dialogueMinutes: number;
}

export interface PrayerVigilIntercessor {
  uid?: string;
  profileId?: string;
  displayName: string;
  parishOrCircle?: string;
  slotDocId?: string;
}

export interface PrayerVigilSlot {
  id: string;
  weekendId: string;
  slotHour?: string;
  dayLabel: 'Friday Night' | 'Saturday' | 'Sunday';
  timeSlot: string;
  profileId?: string;
  userUid?: string;
  displayName?: string;
  volunteerCouple: string;
  parishOrCircle: string;
  confirmed: boolean;
  reminderDispatched?: boolean;
  intercessors?: PrayerVigilIntercessor[];
}

export interface LiturgyChecklistItem {
  id: string;
  weekendId: string;
  category: 'Sacristy' | 'Eucharist' | 'Reconciliation';
  item: string;
  ready: boolean;
}

export interface SalubongTask {
  id: string;
  weekendId: string;
  area: 'Holding Room' | 'Family Flowers' | 'Banners & Choir' | '4th-Night Reunion';
  task: string;
  assignedTo: string;
  completed: boolean;
}

export interface LoveCircle {
  id: string;
  name: string;
  leaderCouple: string;
  parishCluster: string;
  vicariate?: string;
  hostCoupleProfileId?: string;
  hostCoupleUid?: string;
  meetingCadence: string;
  nextGatheringDate?: string; // YYYY-MM-DD
  currentLcdjTopic: string;
  memberCount: number;
  memberProfileIds?: string[];
  lastAttendanceMap?: Record<string, string>; // profileId -> YYYY-MM-DD
  isBabyDialogueJourney?: boolean;
  companionCouple?: string;
}

export interface EncounteredCouple {
  id: string;
  husbandName: string;
  wifeName: string;
  coupleNickname: string;
  weekendBatch: number;
  weekendYear: number;
  homeParish: string;
  loveCircleId: string;
  weddingDate: string; // YYYY-MM-DD
  contactPhone: string;
  email: string;
  isActive: boolean;
}

export type FormationStage =
  | 'deeper_weekend_attended'
  | 'talk_writing_workshopping'
  | 'rookie_1st_setting'
  | 'experienced_presenter';

export interface FormationCandidate {
  id: string;
  coupleName: string;
  stage: FormationStage;
  mentorCouple: string;
  ao2019ManuscriptApproved: boolean;
  talkOutlineVerified: boolean;
  priestTheologyReview: boolean;
  targetBatch: number;
  notes: string;
}

export type TreasuryTransactionPaymentMethod =
  | 'cash'
  | 'gcash'
  | 'bank_transfer'
  | 'check'
  | 'other';

export type TreasuryLedgerCategory =
  | 'pillar_1_weekend'
  | 'pillar_2_formation'
  | 'pillar_3_community'
  | 'pillar_4_admin'
  | 'interdependence'
  | 'talk_12_sponsorship'
  | 'approved_fundraising'
  // Legacy seeded categories preserved for full backwards compatibility
  | 'candidate_fees'
  | 'love_offering'
  | 'hotel_venue'
  | 'supplies'
  | 'liturgy'
  | 'misc';

export interface FinanceReceiptAttachment {
  id: string;
  /** Private server path under finance_receipts/*, zet_anon_gifts/*, or named_gifts/* (served via /api/photos/view) */
  path: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' | 'application/pdf';
  sizeBytes?: number;
  uploadedAt: string;
  uploadedByName: string;
  caption?: string;
}

export type WeekendExpenseReceiptKey =
  | 'A_lodging'
  | 'B_supplies'
  | 'C_food'
  | 'D_stipend'
  | 'E_conference'
  | 'F_aircon'
  | 'G_other';

export interface FinanceProofPurgeStamp {
  purgedAt: string;
  purgedByName: string;
  purgedByRole: string;
  purgedCount: number;
  reason?: string;
}

export interface WeekendLedgerEntry {
  id: string;
  weekendId: string;
  entryType: 'income' | 'expense';
  category: TreasuryLedgerCategory;
  description: string;
  amount: number;
  recordedAt: string;
  paymentMethod?: TreasuryTransactionPaymentMethod;
  referenceNumber?: string;
  /** Required when category === 'approved_fundraising' per WWME Statutes Article 9.3 */
  fundraisingApprovalRef?: string;
  notes?: string;
  attachments?: FinanceReceiptAttachment[];
  /** Set when raw receipt/GCash images are purged per RA 10173 retention while preserving ledger integrity */
  proofPurged?: FinanceProofPurgeStamp;
  status?: 'active' | 'voided';
  voidedAt?: string;
  voidedByName?: string;
  voidReason?: string;
}

export type PaymentMethod = 'gcash' | 'bank_transfer' | 'cash' | 'direct_hotel';

export interface TicketCampaign {
  id: string;
  title: string;
  pricePerTicket: number;
  rebatePercentage: number;
  isActive: boolean;
}

export interface TicketAssignment {
  id: string;
  campaignId: string;
  assignedToName: string;
  assignedGroup: 'Board Member' | 'Love Circle' | 'Individual Couple';
  bookletNumber: string;
  startTicketNo: string;
  endTicketNo: string;
  ticketsCount: number;
  amountPaid: number;
  paymentMethod?: PaymentMethod;
  paymentReference?: string;
  proofFileName?: string;
  settled: boolean;
  updatedAt: string;
}

export interface BoardActionItem {
  id: string;
  meetingId: string;
  description: string;
  ownerPillar: string;
  dueDate: string;
  completed: boolean;
}

export type PotluckType = 'main' | 'vegetable' | 'dessert' | 'drinks' | 'cutlery';

export interface PotluckItem {
  id: string;
  meetingId: string;
  coupleName: string;
  itemDescription: string;
  itemType: PotluckType;
}

export interface BoardMeeting {
  id: string;
  title: string;
  meetingDate: string;
  venue: string;
  agenda: string;
  minutesUrl?: string;
  driveSyncStatus: 'synced' | 'pending' | 'syncing';
  attendees: string[];
}

export interface MessengerTemplate {
  id: string;
  name: string;
  category: 'Weekend Welcome' | 'Board Meetings' | 'Prayer Vigil' | 'Stewardship & Love Offering';
  body: string;
}

export interface SafeguardingAuditItem {
  id: string;
  weekendId: string;
  venueName: string;
  checklistItem: string;
  standardRef: 'Vatican Dicastery' | 'Asian Secretariat';
  isCompliant: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface SafeguardingIncident {
  id: string;
  caseReference: string;
  reportedDate: string;
  severity: 'advisory' | 'moderate' | 'urgent';
  encryptedPayload: string;
  encryptionIv: string;
  decryptedPreview?: string; // Only held in memory for authorized roles
  status: 'open_triage' | 'under_review' | 'resolved_archived';
  reportedBy: string;
}

export type EventType =
  | 'original_weekend'
  | 'deeper_weekend'
  | 'board_meeting'
  | 'team_meeting'
  | 'enrichment_session'
  | 'team_convention'
  | 'priest_convention'
  | 'world_marriage_day'
  | 'world_priest_day'
  | 'anniversary'
  | 'family_day'
  | 'other';

export type RecurrenceOption = 'none' | 'monthly' | 'quarterly';

export type TargetAudience = 'board_only' | 'teams_only' | 'community_wide' | 'open_to_all';

export interface CommunityEvent {
  id: string;
  title: string;
  eventType: EventType;
  startDatetime: string; // ISO string
  endDatetime: string;
  isAllDay: boolean;
  recurrence: RecurrenceOption;
  venueName: string;
  venueAddress?: string;
  mapsUrl?: string;
  virtualMeetingUrl?: string;
  targetAudience: TargetAudience;
  topicOrModuleTitle?: string;
  speakerOrFacilitator?: string;
  description?: string;
  driveFolderUrl?: string;
  linkedWeekendId?: string;
  isSundaySalubong?: boolean;
  isPreSalubongEnrichment?: boolean;
  rsvpProfileIds?: string[];
  libraryResourceId?: string;
}

export interface WeekendSundayProgram {
  id: string;
  weekendId: string;
  sundayDate: string; // YYYY-MM-DD
  // 1:30 PM Enrichment Details (Pillar 3: Community)
  enrichmentStartTime: string; // '13:30'
  enrichmentEndTime: string;   // '15:15'
  enrichmentTopic: string;
  enrichmentSpeakerCouple?: string;
  enrichmentSpeakerPriest?: string;
  enrichmentVenueHall: string;
  enrichmentHandoutUrl?: string;
  // 3:30 PM Grand Salubong Details (Pillar 1: The Weekend)
  salubongStartTime: string;   // '15:30'
  salubongEndTime: string;     // '17:30'
  salubongVenueHall: string;
  salubongLeadCouple?: string;
  meriendaPlan?: string;
  massCelebrant?: string;
  updatedAt: string;
}

export interface SundayCommunityRsvp {
  id: string;
  weekendId: string;
  coupleOrMemberName: string;
  contactPhone?: string;
  loveCircleName?: string;
  isPrayerCouple: boolean;
  isSponsorCouple: boolean;
  assignedCandidateId?: string;
  assignedCandidateLabel?: string;
  attendingEnrichment: boolean;
  attendingSalubong: boolean;
  headcount: number;
  carPlateNumber?: string;
  createdAt: string;
}

export interface EventRsvp {
  id: string;
  eventId: string;
  profileId: string;
  coupleOrPriestName: string;
  status: 'attending' | 'tentative' | 'declined';
  headcount: number;
  notes?: string;
}

export interface EventRoleAssignment {
  id: string;
  eventId: string;
  roleName: string;
  assignedName: string;
  contactNumber?: string;
  status: 'invited' | 'confirmed' | 'declined';
}

export type PreWeekendTrack =
  | 'candidate_intake'
  | 'financial_management'
  | 'team_formation'
  | 'prayer_vigil_palanca'
  | 'venue_safeguarding'
  | 'collateral_supplies'
  | 'countdown_dispatch';

export type TaskUrgency = 'normal' | 'warning' | 'critical' | 'overdue';
export type PreWeekendTaskStatus = 'pending' | 'in_progress' | 'completed' | 'blocked';

export interface PreWeekendTask {
  id: string;
  weekendId: string;
  track: PreWeekendTrack;
  title: string;
  description: string;
  targetTMinusDays: number; // 30, 21, 14, 10, 7, 5, 3, 2, 1, 0
  assignedPillar?: UserRole; // set if Board Pillar
  nonPillarRole?: string;    // set if Non-Pillar Service Role
  assignedCoupleName: string;
  assignedCouplePhone?: string;
  status: PreWeekendTaskStatus;
  urgency: TaskUrgency;
  completedAt?: string;
  notes?: string;
}

export interface CandidatePalancaManifest {
  candidateId: string;
  weekendId: string;
  sponsorLetterReceived: boolean;
  familyLettersCount: number;
  prayerCoupleLetterReceived: boolean;
  lettersBundledAndVerified: boolean;
  verifiedBy?: string;
}

export interface CandidatePrayerCouple {
  candidateId: string;
  weekendId: string;
  prayerCoupleName: string;
  prayerCoupleContact: string;
  guidelinesSent: boolean;
  letterSubmitted: boolean;
}

export type LibraryDocCategory = 'enrichment_module' | 'weekend_talk_mentality';

export type WeekendTalkSet =
  | 'all'
  | 'set_1'
  | 'set_2'
  | 'set_3'
  | 'presenting_priest'
  | 'coordinating_couple';

export type EnrichmentSubCategory =
  | 'LCDJ Modules'
  | 'Anniversary Talks'
  | 'Dialogue Refreshers'
  | 'Liturgical Guides';

export interface LibraryDocument {
  id: string;
  category: LibraryDocCategory;
  subCategory?: EnrichmentSubCategory;
  title: string;
  talkNumber?: number | null;
  targetSet: WeekendTalkSet;
  versionLabel: string;
  description: string;
  googleDocUrl: string;
  googleDocId?: string;
  driveFolderId?: string;
  downloadBackupUrl?: string;
  createdBy?: string;
  updatedAt: string;
}

export type ProfileEntityType = 'couple' | 'clergy_religious';

export type ReligiousVocation =
  | 'diocesan_priest'
  | 'religious_priest'
  | 'deacon'
  | 'religious_brother'
  | 'religious_sister';

export type MemberStatus =
  | 'candidate'
  | 'encountered'
  | 'active'
  | 'presenter'
  | 'inactive';

export interface CommunityProfile {
  id: string;
  entityType: ProfileEntityType;
  displayName: string; // e.g. "Jonathan❤️Eden Catalla" or "Fr. Lorenz Talangan, CM"

  // Conjugal Entity Fields (Couple = 1 Unified Entry)
  husbandFirstName?: string;
  husbandMiddleName?: string;
  husbandLastName?: string;
  husbandNickname?: string;
  husbandBirthDate?: string; // Optional; supports fuzzy dates (e.g., "June 14", "Jun 1980", "1980-06-14")
  husbandPhone?: string;
  husbandMessengerName?: string; // Optional Facebook Messenger name
  husbandEmail?: string;

  wifeFirstName?: string;
  wifeMiddleName?: string;
  wifeLastName?: string;
  wifeNickname?: string;
  wifeBirthDate?: string; // Optional; supports fuzzy dates
  wifePhone?: string;
  wifeMessengerName?: string; // Optional Facebook Messenger name
  wifeEmail?: string;

  civilWeddingDate?: string;
  churchWeddingDate?: string;

  // Clergy & Religious Fields (1 Individual Entry)
  religiousTitle?: string;
  religiousVocation?: ReligiousVocation;
  religiousOrder?: string;
  clergyNickname?: string; // Preferred name / nickname
  clergyFirstName?: string;
  clergyLastName?: string; // Optional surname
  clergyFullName?: string;
  clergyBirthDate?: string; // Optional; supports fuzzy dates
  clergyPhone?: string;
  clergyMessengerName?: string; // Optional Facebook Messenger name
  clergyEmail?: string;
  ordinationOrProfessionDate?: string;
  currentAssignment?: string;

  // Shared Community & Logistics Fields
  homeAddress?: string;
  homeParish: string;
  vicariate?: string;
  dietaryRestrictions?: string;
  medicalMobilityNotes?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;

  // WWME Journey Milestones (Immutable to self-service users)
  batchNumber?: number;
  weekendDate?: string;
  originalWeekendVenue?: string;
  loveCircleId?: string;
  sponsoringCouple?: string;
  memberStatus: MemberStatus;
  approvalStatus?: 'pending_review' | 'approved' | 'rejected';

  // "Claim Your Entry" & Auth Linkage
  isClaimed: boolean;
  claimedByUid?: string | null;
  claimedByUserId?: string;
  claimedAt?: string | null;
  redeemedInviteId?: string;
  claimToken?: string;
  claimTokenExpiresAt?: string;

  // Privacy & Consent (RA 10173 — Aggressive Data Minimization & Opt-In Provenance)
  consentGiven: boolean;
  consentTimestamp?: string;
  directoryOptIn: boolean;
  mediaOptIn: boolean;
  userProvidedPhone?: boolean;
  userProvidedAddress?: boolean;
  phoneConsentTimestamp?: string;
  addressConsentTimestamp?: string;
  retainPhonePostWeekend?: boolean;

  // Widow & Widower Memorial Continuity (Migration 017 — Single Conjugal Record)
  maritalStatus?: ConjugalMaritalStatus;
  deceasedPartner?: DeceasedSpouseType;
  dateOfPassing?: string;
  memorialNotes?: string;
  survivingSpousePhone?: string;
  survivingSpouseEmail?: string;

  // National Deeper Weekend Formation Attributes (Migration 018 — NET Authority)
  deeperWeekendDate?: string;
  deeperWeekendBatchLabel?: string;
  deeperVenue?: string;
  deeperPresentingCouple?: string;
  deeperPresentingPriest?: string;
  preTeamStatus?: PreTeamStage;

  // AO 2019 Presenting Team Status & Talk Set Readiness (WWME DOP Teams Roster)
  presentingTeamStatus?: 'active_dop' | 'active_bicol' | 'pre_team' | 'non_active';
  qualifiedTalkSets?: ('set_1' | 'set_2' | 'set_3')[];
  writingTalkSet?: 'set_1' | 'set_2' | 'set_3';
  ao2019UpdatedSets?: ('set_1' | 'set_2' | 'set_3')[];
  ao2019TeamMeetingUpdated?: boolean;
  workshopperStatus?: 'facilitator' | 'attended' | 'invited' | 'none';
  presentingSetCounts?: string;
  presentingRemarks?: string;

  // Zone Board Composition (Migration 019)
  activeBoardRole?: ZoneBoardRole;
  boardAssignedAt?: string;

  // Personal Calendar Sync Preferences
  preferredCalendarProvider?: PersonalCalendarProvider;
  personalCalendarEmail?: string;

  // Members-only private profile photo (Supabase Storage object path)
  photoPath?: string;

  // Multi-Dialect Localization Preference
  spokenDialect?: SupportedDialect;

  createdByRole?: UserRole;
  updatedAt: string;
}

export type SupportedDialect = 'english' | 'taglish' | 'cebuano' | 'hiligaynon' | 'bikol';

export type EventPhotoCategory = 'weekend' | 'deeper_weekend' | 'enrichment' | 'community' | 'other';

export interface EventPhoto {
  id: string;
  /** Private Supabase Storage object path (served only via /api/photos/view to signed-in members) */
  path: string;
  category: EventPhotoCategory;
  /** Optional linked Weekend batch id */
  weekendId?: string;
  eventLabel: string;
  eventDate?: string;
  caption?: string;
  uploadedByEmail: string;
  uploadedByName: string;
  uploadedByRole: UserRole;
  uploadedAt: string;
}

export type PreTeamStage =
  | 'discerned'
  | 'kickoff_1_completed'
  | 'kickoff_2_completed'
  | 'endorsed_to_net'
  | 'deeper_completed'
  | 're_deeper_required';

export interface DeeperWeekendRecord {
  id: string;
  tier: 'national_net';
  batchLabel: string;
  startDate: string;
  endDate: string;
  venueName: string;
  venueAddress?: string;
  presentingCoupleName: string;
  presentingPriestName: string;
  endorsingNetLabel: string;
  hostZone: string;
  totalCandidateCouples: number;
  totalCandidatePriests: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeeperWeekendParticipant {
  id: string;
  deeperWeekendId: string;
  profileId?: string;
  participantName: string;
  participantType: 'couple' | 'priest_religious';
  sponsoringZone: string;
  discernmentVerified: boolean;
  kickoff1Attended: boolean;
  kickoff2Attended: boolean;
  endorsedByZet: boolean;
  attendanceStatus: 'registered' | 'attended_commissioned' | 'did_not_finish';
  assignedWorkshopperCouple?: string;
  createdAt: string;
}

export type ConjugalMaritalStatus = 'active_married' | 'widowed' | 'separated';
export type DeceasedSpouseType = 'none' | 'husband' | 'wife';

export interface PastoralCareAlert {
  id: string;
  profileId: string;
  coupleDisplayName: string;
  homeParish?: string;
  alertType: 'bereavement' | 'anniversary_remembrance' | 'pastoral_followup';
  message: string;
  visitNotes?: string;
  consentConfirmed?: boolean;
  isResolved: boolean;
  createdAt: string;
}

export type PersonalCalendarProvider = 'google' | 'outlook' | 'apple_ics';

export type ApprovalState = 'pending' | 'approved' | 'rejected';

export type ClaimableBoardRole =
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure'
  | 'zet_priest';

export interface BoardAccountClaim {
  id: string;
  applicantName: string;
  email: string;
  homeParish: string;
  claimedRole: ClaimableBoardRole;
  justification: string;
  submittedAt: string;
  status: ApprovalState;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

export type PillarAssignedModule =
  | 'weekend'
  | 'teams'
  | 'community'
  | 'structure';

export type PillarSubmissionKind = 'new_entry' | 'task' | 'revision';

export interface PillarApprovalSubmission {
  id: string;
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
  submittedAt: string;
  status: ApprovalState;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNotes?: string;
}

// ==============================================================================
// Pillar 2: Weekend Presenting Teams (Discernment, Deeper, Workshopping, Rookie)
// ==============================================================================
export type PreTeamStatus =
  | 'discerned'
  | 'deeper_scheduled'
  | 'deeper_completed'
  | 'writing_set_1'
  | 'writing_set_2'
  | 'writing_set_3'
  | 'active_presenter'
  | 'on_leave'
  | 'de_teamed';

export type TalkSetWriting = 'none' | 'set_1' | 'set_2' | 'set_3';

export interface PresentingTeamManifest {
  id: string;
  profileId?: string;
  displayName: string;
  entityType: 'couple' | 'priest';
  homeParish: string;
  status: PreTeamStatus;
  deeperWeekendDate?: string;
  deeperWeekendVenue?: string;
  assignedWorkshopperCouple?: string;
  currentSetWriting: TalkSetWriting;
  talksCompletedCount: number;
  rookieWeekendDate?: string;
  evaluatingAdminCouple?: string;
  notes?: string;
  updatedAt: string;
}

export interface TeamWorkshoppingLog {
  id: string;
  teamManifestId: string;
  sessionDate: string;
  talkNumber: number;
  talkSet: 'set_1' | 'set_2' | 'set_3';
  workshopperName: string;
  feedbackNotes: string;
  isApproved: boolean;
  createdAt: string;
}

// ==============================================================================
// ZET Pillar Email Invitations & Account Onboarding
// ==============================================================================
export type PillarInvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired';
export type PillarInviteDeliveryMode = 'resend' | 'supabase' | 'manual_link';

export interface PillarInvitation {
  id: string;
  token: string;
  inviteUrl: string;
  entityType: ProfileEntityType;
  inviteeName: string;
  email: string;
  secondaryEmail?: string;
  homeParish: string;
  assignedRole: CanonicalPillar;
  personalNote?: string;
  invitedBy: string;
  status: PillarInvitationStatus;
  deliveryMode: PillarInviteDeliveryMode;
  createdAt: string;
  expiresAt: string;
  acceptedAt?: string;
}

// ==============================================================================
// NET, ZET & Pillar Leadership Mandates & Historical/Pioneer Tenure Registry
// ==============================================================================
export type EcclesialLevel = 'NET' | 'ZET' | 'PILLAR';

export type EcclesialPositionType =
  | 'net_couple'
  | 'net_priest'
  | 'zet_couple'
  | 'zet_priest'
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure';

export interface EcclesialMandate {
  id: string;
  profileId: string;
  leaderDisplayName: string; // Denormalized fallback for historical/pioneer entries
  entityType: ProfileEntityType;
  level: EcclesialLevel;
  position: EcclesialPositionType;
  zoneName: string; // e.g., 'Diocese of Parañaque' or 'National Secretariat (Philippines)'
  termLabel: string; // e.g., '2024–2027 Current Mandate' or '1983–1986 Pioneer Mandate'
  startDate: string; // YYYY-MM-DD
  endDate?: string; // Undefined or future date => active
  isPioneer: boolean;
  isInMemoriam: boolean;
  historicalNotes?: string;
  recordedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// Weekend Admin Report Maker, Presenting Team Concurrence & ZET / Pillar 1 Approval
// ==============================================================================
export type WeekendAdminReportStatus =
  | 'draft'
  | 'pending_concurrence'
  | 'revisions_requested'
  | 'pending_approval'
  | 'approved';

export type ComplianceChoice = 'YES' | 'Somewhat' | 'NO';
export type YesNoChoice = 'YES' | 'NO';
export type SetFrequencyChoice = 'Once' | 'Twice' | '3 or More';
export type ConcurrenceDecision = 'pending' | 'concurred' | 'revision_requested';

export interface PreTeamCandidateRow {
  id: string;
  coupleNames: string;
  residenceArea: string;
  contactNo: string;
  emailAddress: string;
}

export interface WeekendDayDuration {
  day: number;
  timeStarted: string;
  timeEnded: string;
}

export interface PresentingCoupleConcurrence {
  slot: 'set_1' | 'set_2' | 'set_3';
  roleLabel: string; // e.g., '2nd Setter' or '1st Setter'
  coupleName: string;
  status: ConcurrenceDecision;
  decidedAt?: string;
  note?: string;
}

export interface ReportRevisionSuggestion {
  id: string;
  authorSlot: 'set_1' | 'set_2' | 'set_3' | 'team_priest';
  authorName: string;
  section: string;
  suggestion: string;
  createdAt: string;
  resolved: boolean;
  adminResponse?: string;
  resolvedAt?: string;
}

export interface LegacyReportAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  category: 'scanned_image' | 'pdf' | 'spreadsheet' | 'word_document' | 'other';
  sizeBytes: number;
  uploadedAt: string;
  uploadedBy: string;
  previewDataUrl?: string; // Stored for image scans / preview
  extractedNote?: string;
}

export interface WeekendAdminReport {
  id: string;
  weekendId: string;
  weekendScheduleLabel: string; // e.g. "WWME DOP AUG '26 (2026-08-21 to 2026-08-23)"
  hostingUnit: string;
  status: WeekendAdminReportStatus;

  // Presenting Team & Admin Team Governance
  teamPriestName: string;
  thirdSetterName: string;
  secondSetterName: string;
  firstSetterName: string;
  adminTeamSlot: 'set_1' | 'set_2' | 'set_3';
  adminTeamName: string;
  adminTeamEmail?: string;
  adminTeamCompletedAllThreeSets: boolean; // Required: need not be Set 3 presenter, but must have written all 3 sets
  adminTeamIsZet: boolean; // If true, Weekend Pillar (Pillar 1) approves instead of ZET

  // Automated Day+1 Email Prompt Tracking
  autoRemindAfterDays?: number; // Default 1 (as early as 1 day after Weekend completion)
  lastReminderSentAt?: string;
  reminderCount?: number;

  // Uploaded Legacy Reports (Scanned handwritten images, PDFs, Spreadsheets, Word docs)
  legacyAttachments?: LegacyReportAttachment[];

  // Modality
  weekendMode?: WeekendMode;
  deliveryMode: 'In-Person' | 'Online' | 'Hybrid';
  weekendLength: '3D-Wknd' | '2D-Wknd' | '3RE Wknd';
  stayMode: 'Stay-in' | 'Live-out';
  talkOutlineVersion: 'New AO Talks' | 'Old AO Talks';

  // Participants & Duration
  couplesStart: number;
  couplesCompleted: number;
  priestsStart: number;
  priestsCompleted: number;
  religiousStart: number;
  religiousCompleted: number;
  discernedPreTeamCount: number;
  durations: WeekendDayDuration[];

  // Pre-Team Candidates & Rookie Reunion
  preTeamCandidates: PreTeamCandidateRow[];
  rookieReunionSchedule: string;
  rookieReunionVenue: string;
  rookieReunionHostCouple: string;
  rookieReunionAdminTeams: string;

  // General Observations of the Weekend
  fullyCompliant: ComplianceChoice;
  nonComplianceNotes: string;
  exceptionsAccommodated: string;
  otherDistractions: string;
  talksOnTimeAndOutline: ComplianceChoice;
  talksNotes: string;
  teamsDiligentlyTakingWeekend: ComplianceChoice;
  teamsTakingImprovement: string;
  teamBuildingMeeting1: string;
  teamBuildingMeeting2: string;
  teamsCamePrepared: ComplianceChoice;
  materialsPreparedByHosts: ComplianceChoice;
  materialsImprovement: string;
  materialsUpdatedGuidelines: ComplianceChoice;
  materialsGuidelinesNotes: string;
  powerpointEffective: YesNoChoice;
  powerpointImprovement: string;
  venueSuitable: YesNoChoice;
  venueRecommendations: string;
  mealsSatisfactory: YesNoChoice;
  extraSuppliesAdequate: YesNoChoice;
  eucharistSuggestions: string;
  hadSalubong: YesNoChoice;
  salubongRecommendations: string;

  // Group Evaluations of Teams
  priestTalksReview: string;
  priestWorkshopper: string;
  thirdSetterTalksReview: string;
  thirdSetterWorkshopper: string;
  secondSetterTalksReview: string;
  secondSetterWorkshopper: string;
  firstSetterTalksReview: string;
  firstSetterWorkshopper: string;
  thirdSetterFrequency: SetFrequencyChoice;
  secondSetterFrequency: SetFrequencyChoice;
  firstSetterFrequency: SetFrequencyChoice;
  overallCommentsPriest: string;
  overallCommentsThirdSetter: string;
  overallCommentsSecondSetter: string;
  overallCommentsFirstSetter: string;

  // Concurrence, Revisions & Final Approval
  concurrences: PresentingCoupleConcurrence[]; // Always the 2 other presenting couples
  revisions: ReportRevisionSuggestion[];
  submittedAt?: string;
  approvedBy?: string;
  approvedByRole?: 'ZET' | 'Pillar 1: The Weekend';
  approvedAt?: string;
  approvalRemarks?: string;
  updatedAt: string;
}

// ==============================================================================
// Canonical Four Pillars Lifecycle Extensions (Migration 016)
// ==============================================================================
export type RookiePresentationStatus =
  | 'assigned'
  | 'in_progress'
  | 'completed_passed'
  | 'needs_re_evaluation';

export type OnboardingStage =
  | 'sunday_night_grad'
  | 'reunion_attended'
  | 'love_circle_assigned'
  | 'active_dialoguing';

export interface RookieWeekendRecord {
  id: string;
  presentingProfileId?: string;
  presentingCoupleName: string;
  weekendId: string;
  weekendLabel: string;
  venueName: string;
  talkSet: 'set_1' | 'set_2' | 'set_3';
  presentationOrder: 1 | 2;
  observingAdminCouple: string;
  workshopperCouple: string;
  evaluationStatus: RookiePresentationStatus;
  evaluatorFeedback?: string;
  affirmationNotes?: string;
  presentingPriestNote?: string;
  zetNote?: string;
  presentedAt: string;
  updatedAt: string;
}

export interface CandidatePrayerMatch {
  id: string;
  weekendId: string;
  candidateId: string;
  prayerProfileId?: string;
  prayerCoupleDisplayName: string;
  palancaLetterReceived: boolean;
  confirmedAttendingSalubong: boolean;
  createdAt: string;
}

export interface PostWeekendBridgingRecord {
  id: string;
  profileId?: string;
  coupleDisplayName: string;
  weekendId: string;
  weekendLabel: string;
  homeParish: string;
  currentStage: OnboardingStage;
  reunionDate?: string;
  reunionAttended: boolean;
  assignedLoveCircleId?: string;
  dialogueJourneyBatch?: string;
  isBabyDj: boolean;
  notes?: string;
  updatedAt: string;
}

export type SatelliteUnitStatus = 'incubating' | 'active_satellite' | 'chartered_zone';

export interface SatelliteUnit {
  id: string;
  unitName: string;
  motherZone: string;
  coordinatingCoupleName: string;
  coordinatingPriestName?: string;
  status: SatelliteUnitStatus;
  candidateYieldCount?: number;
  activeTeamsCount?: number;
  notes?: string;
  createdAt: string;
}

// ==============================================================================
// Zone Board Composition, Advisory Qualification Engine & Invitations (Mig 019)
// ==============================================================================
export type ZoneBoardRole =
  | 'zet_priest'
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure_secretariat'
  | 'pillar_structure_finance'
  | 'safeguarding_officer'
  | 'satellite_coordinator';

export type BoardInvitationStatus = 'pending' | 'accepted' | 'declined' | 'rescinded';
export type BoardInviteDeliveryChannel = 'both' | 'in_app' | 'email';

export interface BoardQualificationCheck {
  key: 'deeper_weekend' | 'active_presenting' | 'talk_sets' | 'local_community';
  label: string;
  passed: boolean;
  detail: string;
}

export interface BoardQualificationSnapshot {
  isFullyQualified: boolean;
  checks: BoardQualificationCheck[];
  advisoryMessage: string;
  evaluatedAt: string;
}

export interface BoardInvitation {
  id: string;
  profileId: string;
  coupleDisplayName: string;
  coupleEmail?: string;
  invitedBy: string;
  role: ZoneBoardRole;
  invitationToken: string;
  customMessage: string;
  status: BoardInvitationStatus;
  responseNotes?: string;
  respondedAt?: string;
  qualificationSnapshot: BoardQualificationSnapshot;
  deliveryChannel?: BoardInviteDeliveryChannel;
  deliveryMode?: 'email' | 'in_app_and_link';
  acceptUrl?: string;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// ZET & Board Multi-Channel Notification Preferences & In-App Alerts
// ==============================================================================
export type BoardNotificationChannel =
  | 'email'
  | 'in_app'
  | 'whatsapp'
  | 'messenger'
  | 'sms';

export type BoardNotificationRoleKey =
  | 'zet_couple'
  | 'zet_priest'
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure';

export interface BoardNotificationPreference {
  roleKey: BoardNotificationRoleKey;
  roleLabel: string;
  channels: Record<BoardNotificationChannel, boolean>;
  emailAddress?: string;
  whatsappNumber?: string;
  messengerHandle?: string;
  smsNumber?: string;
  notifyOnWeekendRegistration: boolean;
  notifyOnProfileApprovals: boolean;
  notifyOnBoardEvents: boolean;
  updatedAt: string;
}

export interface PortalNotification {
  id: string;
  recipientRoles: BoardNotificationRoleKey[];
  eventType: 'weekend_registration' | 'profile_change' | 'board_invite' | 'sustain_reminder' | 'general';
  title: string;
  message: string;
  applicantName?: string;
  weekendCode?: string;
  href?: string;
  channelsDispatched: BoardNotificationChannel[];
  readByRoles: string[];
  createdAt: string;
}

export type PresenterPreferredRole =
  | 'presenting_couple'
  | 'presenting_priest'
  | 'admin_couple';

export interface PresenterWeekendAvailability {
  id: string;
  weekendId: string;
  profileId: string;
  presenterName: string;
  rolePreferred: PresenterPreferredRole;
  preferredTalkSet?: 'set_1' | 'set_2' | 'set_3' | 'any';
  notes?: string;
  status: 'submitted' | 'acknowledged';
  createdAt: string;
}

export interface CandidateReferral {
  id: string;
  referringProfileId: string;
  referringName: string;
  prospectType: 'couple' | 'clergy_religious';
  husbandName?: string;
  wifeName?: string;
  clergyName?: string;
  contactNumber?: string;
  email?: string;
  targetWeekendId?: string;
  notes?: string;
  status: 'submitted_to_pillar_1' | 'contacted' | 'registered';
  flaggedPillars?: SustainFlaggedPillar[];
  createdAt: string;
}

// ==============================================================================
// Weekend Financial Report & Diocesan Collation Engine (Migration 024)
// ==============================================================================
export type FinancialReportStatus =
  | 'draft'
  | 'certified_by_team'
  | 'submitted'
  | 'audited_approved'
  | 'returned_for_revision';

export type FinancialTeamSignOffSlot =
  | 'admin'
  | 'priest'
  | 'setter_1'
  | 'setter_2'
  | 'setter_3';

export interface WeekendCheckCollection {
  id: string;
  checkDate: string;
  bankName: string;
  checkNumber: string;
  amount: number;
  isPostDated: boolean;
  cleared: boolean;
  /** Finance & ZET-only proof images (deposit slip / check scan) */
  attachments?: FinanceReceiptAttachment[];
  proofPurged?: FinanceProofPurgeStamp;
}

export interface WeekendCommittedPledge {
  id: string;
  donorLabel: string;
  targetFulfillmentDate: string;
  amount: number;
  isFulfilled: boolean;
  /** Finance & ZET-only proof images (GCash / bank transfer receipt on fulfillment) */
  attachments?: FinanceReceiptAttachment[];
  proofPurged?: FinanceProofPurgeStamp;
}

export interface WeekendFinancialReport {
  id: string;
  weekendId: string;
  preparedByProfileId: string;
  preparedByName: string;

  // Part I — Cash Denominations (Pieces)
  cash1000Pcs: number;
  cash500Pcs: number;
  cash200Pcs: number;
  cash100Pcs: number;
  cash50Pcs: number;
  cash20Pcs: number;

  // Part I — Checks & Pledges
  checks: WeekendCheckCollection[];
  pledges: WeekendCommittedPledge[];

  // Part II — Board & Lodging Unit Counts / Rates
  teamCouplesCount: number;
  teamLodgingRate: number;
  candidateCouplesCount: number;
  candidateLodgingRate: number;
  priestCount: number;
  priestLodgingRate: number;

  // Part II — Itemized Weekend Expenses (b)
  expenseTeamLodging: number;
  expenseCandidateLodging: number;
  expensePriestLodging: number;
  expenseSupplies: number;
  expenseFoodToiletries: number;
  expensePriestStipend: number;
  expenseConferenceHall: number;
  airconRoomsCount: number;
  airconRoomRate: number;
  expenseAirconFee: number;
  expenseOtherAmount: number;
  expenseOtherDescription: string;

  /** Finance & ZET-only receipt photos / PDFs per Weekend Expense line item (A–G) */
  expenseReceipts?: Partial<Record<WeekendExpenseReceiptKey, FinanceReceiptAttachment[]>>;
  /** Set per expense line item when raw proofs are purged per RA 10173 retention after audit */
  expenseReceiptsPurged?: Partial<Record<WeekendExpenseReceiptKey, FinanceProofPurgeStamp>>;

  // Workflow, Confidentiality & Certification
  status: FinancialReportStatus;
  confidentialityAcknowledged: boolean;

  adminSignerName: string;
  signedByAdminAt?: string;
  priestSignerName: string;
  signedByPriestAt?: string;
  setter1SignerName: string;
  signedBySetter1At?: string;
  setter2SignerName: string;
  signedBySetter2At?: string;
  setter3SignerName: string;
  signedBySetter3At?: string;

  submittedAt?: string;
  submittedByName?: string;

  financeAuditedBy?: string;
  financeAuditedByName?: string;
  financeAuditNotes?: string;
  auditedAt?: string;
  /** Linked Diocesan Treasury Ledger entry posted automatically upon Finance Audit approval */
  postedLedgerEntryId?: string;

  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// Pillar 4 Finance Stewardship Collections (Treasury, Annual Budget, Talk 12 & Transmission)
// ==============================================================================
export type FinanceBudgetPillarKey =
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure';

export interface FinanceAnnualBudgetLine {
  id: string;
  fiscalYear: number;
  pillarKey: FinanceBudgetPillarKey;
  pillarLabel: string;
  categoryLabel: string;
  allocatedPhp: number;
  actualSpentPhp: number;
  notes?: string;
  updatedAt: string;
}

export type FinanceSpecialFundingKind =
  | 'deeper_pro_rata'
  | 'interdependence'
  | 'zet_fundraising';

export interface FinanceSpecialFundingRecord {
  id: string;
  kind: FinanceSpecialFundingKind;
  title: string;
  partnerZonesOrSponsor: string;
  proRataSharePercent?: number;
  targetOrSharePhp: number;
  receivedOrSettledPhp: number;
  status: 'planned' | 'active' | 'settled';
  approvedByZetOrBoard: boolean;
  referenceDate: string;
  notes?: string;
  updatedAt: string;
}

export interface FinanceCheckbookSummary {
  bankAccountLabel: string;
  openingBankBalancePhp: number;
  lastReconciledDate: string;
  lastReconciledBy: string;
  outstandingChecksPhp: number;
  checkbookCustodian: string;
}

export type MonthlyReconciliationBucket = 'bank_checkbook' | 'gcash' | 'cash_on_hand';

export interface MonthlyAccountReconciliation {
  id: string;
  /** YYYY-MM */
  monthKey: string;
  bucket: MonthlyReconciliationBucket;
  openingBalancePhp: number;
  loggedInflowsPhp: number;
  loggedOutflowsPhp: number;
  expectedEndingBalancePhp: number;
  actualEndingBalancePhp: number;
  variancePhp: number;
  note?: string;
  statementAttachments?: FinanceReceiptAttachment[];
  proofPurged?: FinanceProofPurgeStamp;
  reconciledAt: string;
  reconciledByName: string;
  reconciledByRole: string;
}

/**
 * Sanitized, zero-PII reservation fee & financial assistance counters published by Pillar 1 (/weekend)
 * to update Finance's 1/4 Weekend Financial Pulse automatically (one-way confidentiality wall).
 */
export interface WeekendFeeHandoffSummary {
  weekendId: string;
  activeRegistrationsCount: number;
  reservationPaidCount: number;
  reservationFeesCollectedPhp: number;
  assistanceFlaggedCount: number;
  unpaidCount: number;
  updatedAt: string;
}

export type Talk12OfferingKind = 'love_offering' | 'named_sponsorship' | 'ongoing_pledge';

export interface FinanceTalk12Offering {
  id: string;
  weekendId?: string;
  kind: Talk12OfferingKind;
  donorLabel: string;
  amountPhp: number;
  fulfillmentDate: string;
  status: 'pledged' | 'fulfilled';
  notes?: string;
  recordedAt: string;
  updatedAt: string;
}

export type FinanceComplianceAuthority =
  | 'zone_board'
  | 'national_net'
  | 'world_council'
  | 'civil_sec'
  | 'diocesan_chancery';

export interface FinanceComplianceFilingRecord {
  id: string;
  title: string;
  authority: FinanceComplianceAuthority;
  authorityLabel: string;
  reportingChainStep: 'Zone Board' | 'NET' | 'World Council' | 'Civil / Chancery';
  dueDate: string;
  status: 'current' | 'preparing' | 'scheduled';
  notes?: string;
  updatedAt: string;
}

export interface FinanceTransmissionBundleItem {
  id: string;
  label: string;
  category: 'financial_report' | 'checkbook' | 'audit_trail' | 'bank_signatories';
  completed: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  notes?: string;
}

// ==============================================================================
// Weekend Staging Sub-Portal & T-60 Collaborative Command Center (Migration 025)
// ==============================================================================
export type StagingPhase =
  | 'phase_1_mobilization'
  | 'phase_2_script_readiness'
  | 'phase_3_flight_check'
  | 'phase_4_live_weekend'
  | 'completed_archived';

export type TalkReadinessState =
  | 'drafting'
  | 'in_workshopping'
  | 'certified_locked';

export type PreTeamVoteChoice = 'discern_yes' | 'discern_not_yet' | 'abstain';

export type PresentingTeamVoterSlot =
  | 'setter_1_h'
  | 'setter_1_w'
  | 'setter_2_h'
  | 'setter_2_w'
  | 'setter_3_h'
  | 'setter_3_w'
  | 'priest';

export interface WeekendTalkReadinessItem {
  talkNumber: number;
  talkTitle: string;
  dayLabel: 'Friday' | 'Saturday' | 'Sunday';
  assignedPresenterType: 'set_1' | 'set_2' | 'set_3' | 'priest';
  presenterName: string;
  presenterProfileId?: string;
  workshopperCoupleName: string;
  status: TalkReadinessState;
  certifiedByWorkshopper: boolean;
  certifiedAt?: string;
  notes?: string;
}

export interface StagingKitItem {
  id: string;
  group: 'paraphernalia' | 'liturgy';
  label: string;
  detail: string;
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
}

export interface WeekendStagingCockpit {
  id: string;
  weekendId: string;
  currentPhase: StagingPhase;

  // Milestone Target Dates
  t60ActivationDate: string;
  t21ScriptLockDeadline: string;

  // Phase 1 & 3 Milestones
  teamOrientationDate?: string;
  teamOrientationVenue?: string;
  teamOrientationCompleted: boolean;
  teamBuildingDate?: string;
  teamBuildingHost?: string;
  teamBuildingCompleted: boolean;

  // Paraphernalia & Liturgy Kit Checklist
  kitItems: StagingKitItem[];
  paraphernaliaKitVerified: boolean;
  liturgyKitVerified: boolean;

  // Governance & ZET Sign-offs
  scriptsLockedByZet: boolean;
  scriptsLockedAt?: string;
  scriptsLockedByName?: string;
  zetFinalFlightApproved: boolean;
  zetFinalFlightApprovedAt?: string;
  zetFinalFlightApprovedBy?: string;

  // 13-Talk Readiness Matrix
  talks: WeekendTalkReadinessItem[];

  createdAt: string;
  updatedAt: string;
}

export interface WeekendPreTeamDiscernmentVote {
  id: string;
  weekendId: string;
  candidateId: string;
  voterSlot: PresentingTeamVoterSlot;
  voterProfileId?: string;
  voterName: string;
  vote: PreTeamVoteChoice;
  pastoralComments?: string;
  createdAt: string;
}

// ==============================================================================
// Authenticated, Single-Use, 7-Day Expiring Placeholder Claim Invites
// ==============================================================================
export type ClaimInviteStatus = 'pending' | 'claimed' | 'revoked';

export interface ProfileClaimInvite {
  id: string;
  targetProfileId: string;
  tokenHash: string;
  status: ClaimInviteStatus;
  expiresAt: string;
  issuedByUid: string;
  issuedByName: string;
  issuedAt: string;
  claimedByUid?: string;
  claimedAt?: string;
  revokedByUid?: string;
  revokedAt?: string;
}

export interface ClaimInviteAdminMeta {
  profileId: string;
  activeInviteId: string;
  status: ClaimInviteStatus;
  expiresAt: string;
  issuedByUid: string;
  issuedByName: string;
  issuedAt: string;
  revokedByUid?: string;
  revokedAt?: string;
  updatedAt: string;
}

// ==============================================================================
// Pillar 1 (Weekend Pillar) Operational Subcollections
// ==============================================================================
export type RegistrationApplicantType = 'couple' | 'priest' | 'religious';
export type RegistrationFeeStatus = 'unpaid' | 'partial' | 'paid' | 'waived_sponsored';
export type RegistrationPipelineStatus =
  | 'confirmed'
  | 'rescheduled'
  | 'cancelled'
  | 'unresponsive'
  | 'pending_reservation'
  | 'inquiry'
  | 'waitlisted';

export interface WeekendRegistration {
  id: string;
  weekendId: string;
  registeredBy: string;
  applicantType: RegistrationApplicantType;
  husbandName: string;
  husbandNickname?: string;
  wifeName: string;
  wifeNickname?: string;
  anniversaryDate?: string;
  homeParish?: string;
  email?: string;
  cellphoneNumber: string;
  hasWhatsApp: boolean;
  hasViber: boolean;
  messengerName: string;
  retainPhonePostWeekend: boolean;
  registrationFeeStatus: RegistrationFeeStatus;
  amountPaid: number;
  /** Quietly flags Finance's Upcoming Weekend sponsorship counter (one-way handoff) */
  needsFinancialAssistance?: boolean;
  paymentReference?: string;
  prayerCoupleName: string;
  prayerCoupleProfileId?: string;
  palancaReady?: boolean;
  vigilCandleReady?: boolean;
  dietaryRestrictions?: string;
  medicalMobilityNotes?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  roomAssignment?: string;
  status: RegistrationPipelineStatus;
  remarks: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeekendTaskItem {
  id: string;
  weekendId: string;
  title: string;
  milestoneTag: string;
  tMinusDays: number;
  assignee: string;
  dueDate: string;
  completed: boolean;
  notes?: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export type SalubongRoleType = 'prayer_couple' | 'community_member' | 'guest';

export interface SalubongConfirmation {
  id: string;
  weekendId: string;
  attendeeName: string;
  role: SalubongRoleType;
  forCandidateName?: string;
  headcount: number;
  palancaReady: boolean;
  vigilCandleReady: boolean;
  confirmed: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// Pillar 2 (Teams & Formation) Workspace Collections
// ==============================================================================
export type PreTeamDiscernmentSource = 'weekend' | 'love_circle' | 'bridge';

export type PreTeamPipelineStage =
  | 'discerned'
  | 'kick_off_1'
  | 'kick_off_2'
  | 'ready_for_deeper'
  | 'attended_deeper'
  | 'writing';

export interface PreTeamCandidate {
  id: string;
  profileId?: string;
  coupleName: string;
  entityType: 'couple' | 'priest';
  homeParish: string;
  discernmentSource: PreTeamDiscernmentSource;
  discernedWeekendLabel?: string;
  catholicValidMarriage: boolean;
  dailyDialogue: boolean;
  kickOff1Done: boolean;
  kickOff1Date?: string;
  kickOff2Done: boolean;
  kickOff2Date?: string;
  zetEndorsed: boolean;
  zetEndorsedBy?: string;
  deeperBatchId?: string;
  status: PreTeamPipelineStage;
  pastoralNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DeeperAttendeeHandoff {
  profileId: string;
  coupleName: string;
  attended: boolean;
  outlineProvided: boolean;
  workshopperName: string;
  workshopperProfileId?: string;
  targetRookieWeekendId?: string;
}

export interface DeeperWeekendBatch {
  id: string;
  tier: 'national_net';
  batchLabel: string;
  startDate: string;
  endDate: string;
  venue: string;
  nationalPresentingCouple: string;
  nationalPresentingPriest: string;
  attendeeProfileIds: string[];
  attendeeHandoffs: Record<string, DeeperAttendeeHandoff>;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type WorkshopPairingStatus =
  | 'assigned'
  | 'drafting'
  | 'in_workshopping'
  | 'weekend_ready';

export interface WorkshopCheckInLog {
  sentAt: string;
  sentBy: string;
  message: string;
  ccZet: boolean;
}

export interface WorkshopPairing {
  id: string;
  menteeProfileId: string;
  menteeName: string;
  menteeEntityType?: 'couple' | 'priest';
  workshopperProfileId: string;
  workshopperName: string;
  workshopperUid?: string;
  talkSet: 'set_1' | 'set_2' | 'set_3';
  deeperCompletedDate?: string;
  startDate: string;
  targetWeekendId?: string;
  targetWeekendLabel?: string;
  targetWeekendDate?: string;
  observingAdminCouple?: string;
  status: WorkshopPairingStatus;
  talkChecklists: Record<string, boolean>;
  lastSessionAt?: string;
  weekendReadyAt?: string;
  postWeekendFeedback?: string;
  postWeekendFeedbackBy?: string;
  checkInLogs: WorkshopCheckInLog[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkshopSessionLog {
  id: string;
  pairingId: string;
  sessionDate: string;
  talksCovered: string[];
  readinessNotes: string;
  loggedByUid: string;
  loggedByName: string;
  loggedByRole: 'pillar_teams' | 'zet' | 'workshopper';
  createdAt: string;
  updatedAt: string;
}

export type TeamFormationEventType =
  | 'team_meeting'
  | 'team_enrichment'
  | 'workshoppers_workshop'
  | 'deeper_sweep';

export interface TeamFormationEvent {
  id: string;
  eventType: TeamFormationEventType;
  title: string;
  date: string;
  venue: string;
  theme: string;
  facilitator?: string;
  attendeeIds: string[];
  attendeeNames: string[];
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CertifiedWorkshopperRecord {
  profileId: string;
  coupleName: string;
  homeParish: string;
  ownerUid?: string;
  allThreeSetsWritten: boolean;
  activePresenterPast12m: boolean;
  workshoppersWorkshopDone: boolean;
  activeInSharingGroup: boolean;
  zetAndNationalConfirmed: boolean;
  activeMenteeCount: number;
}

// ==============================================================================
// Pillar 3 (Community Home) Workspace Collections
// ==============================================================================
export type GraduateBridgeStatus =
  | 'sunday_graduate'
  | 'reunion_attended'
  | 'in_love_circle';

export interface WeekendGraduateRecord {
  id: string;
  profileId?: string;
  coupleDisplayName: string;
  entityType: 'couple' | 'priest' | 'religious';
  weekendId: string;
  weekendLabel: string;
  homeParish: string;
  bridgeStatus: GraduateBridgeStatus;
  reunionAttended: boolean;
  reunionDate?: string;
  loveCircleId?: string;
  prayerCoupleName?: string;
  prayerCoupleProfileId?: string;
  prayerCoupleFollowedUp: boolean;
  welcomeNotes?: string;
  flaggedForTeamDiscernment?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type WeekendVolunteerArea =
  | 'hospitality'
  | 'transportation'
  | 'parish_sharing'
  | 'prayer_vigil'
  | 'hosting';

export interface WeekendVolunteerSignup {
  id: string;
  weekendId: string;
  profileId: string;
  coupleName: string;
  area: WeekendVolunteerArea;
  notes: string;
  confirmed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PastoralCareCategory =
  | 'illness'
  | 'bereavement'
  | 'jubilee'
  | 'check_in';

export interface PastoralCareNote {
  id: string;
  profileId: string;
  memberDisplayName: string;
  homeParish?: string;
  category: PastoralCareCategory;
  summary: string;
  caregiverAssigned: string;
  isResolved: boolean;
  createdAt: string;
  updatedAt: string;
}

// ==============================================================================
// Universal "Sustain the Next Weekend" Collections (6 Efforts, Pillar Flagging & ZET-Only Gifts)
// ==============================================================================
export type SustainFlaggedPillar =
  | 'pillar_weekend'
  | 'pillar_community'
  | 'pillar_structure_finance'
  | 'zet';

export type PrayerCoupleLoveLetterMode = 'none' | 'in_app' | 'handwritten';

export interface PrayerCoupleOffer {
  id: string;
  weekendId: string;
  userUid?: string;
  prayerProfileId: string;
  prayerCoupleName: string;
  canAttendSalubong: boolean;
  matchedCandidateId?: string;
  /** RA 10173 Privacy Guardrail: First names / nicknames only (e.g., "Dell ❤️ Joan") */
  matchedCandidateFirstNames?: string;
  loveLetterMode: PrayerCoupleLoveLetterMode;
  loveLetterText?: string;
  loveLetterSubmittedAt?: string;
  postWeekendCallDone: boolean;
  flaggedPillars?: SustainFlaggedPillar[];
  createdAt: string;
  updatedAt: string;
}

export interface SalubongRsvpRecord {
  id: string;
  weekendId: string;
  userUid?: string;
  profileId: string;
  displayName: string;
  isPrayerCouple: boolean;
  attending: boolean;
  headcount: number;
  flaggedPillars?: SustainFlaggedPillar[];
  updatedAt: string;
}

export type WeekendLogisticsOfferType =
  | 'ride_to_venue'
  | 'ride_home'
  | 'ride_both'
  | 'childcare_homecare';

export interface WeekendLogisticsOffer {
  id: string;
  weekendId: string;
  userUid?: string;
  profileId: string;
  displayName: string;
  /** RA 10173 Privacy Guardrail: General barangay/parish only (never street address) */
  generalArea: string;
  offerType: WeekendLogisticsOfferType;
  seats: number;
  notes?: string;
  matchedCandidateId?: string;
  flaggedPillars: SustainFlaggedPillar[];
  createdAt: string;
  updatedAt: string;
}

export interface WeekendRideNeed {
  id: string;
  weekendId: string;
  /** RA 10173 Privacy Guardrail: General barangay/parish only — never names, addresses, or phone numbers */
  generalArea: string;
  direction: 'ride_to_venue' | 'ride_home' | 'ride_both';
  seatsNeeded: number;
  note: string;
  fulfilledByOfferId?: string;
}

export type WeekendGiftType = 'sponsor_couple' | 'support_weekend';

export interface WeekendGift {
  id: string;
  weekendId: string;
  userUid?: string;
  giftType: WeekendGiftType;
  amountOrScope: string;
  estimatedAmountPhp?: number;
  /** Strict ZET-Only Rule: When true, flaggedPillars MUST be ['zet'] only and donor identity is hidden from all other pillars */
  isAnonymous: boolean;
  donorProfileId: string;
  donorDisplayName: string;
  notes?: string;
  /**
   * Optional proof-of-transfer screenshot uploaded by the donor.
   * STRICT ZET-ONLY RULE: When `isAnonymous === true`, stored under `zet_anon_gifts/*`
   * and NEVER viewable by Finance or copied onto `WeekendAnonymousGiftSummary`.
   */
  proofAttachment?: FinanceReceiptAttachment;
  status: 'pledged' | 'confirmed';
  flaggedPillars: SustainFlaggedPillar[];
  confirmedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Unattributed ZET-confirmed accounting line item visible to Pillar 4 Finance and Pillar 1
 * so the Weekend benefits and books balance without ever exposing anonymous donor identity.
 */
export interface WeekendAnonymousGiftSummary {
  id: string;
  weekendId: string;
  giftType: WeekendGiftType;
  summaryLabel: string;
  amountOrScope: string;
  estimatedAmountPhp?: number;
  confirmedAt: string;
}

export interface MemberNotificationChannels {
  in_app: boolean;
  email: boolean;
  sms: boolean;
  whatsapp: boolean;
}

