import type {
  CandidateCouple,
  CandidatePrayerMatch,
  PresentingTeamVoterSlot,
  RookieWeekendRecord,
  StagingKitItem,
  StagingPhase,
  TalkReadinessState,
  UserRole,
  WeekendBatch,
  WeekendStagingCockpit,
  WeekendTalkReadinessItem,
  WeekendTeamAssignment,
} from '@/types/communio';

export const STAGING_TARGET_COUPLES = 15;
export const STAGING_MIN_VIABILITY_COUPLES = 5;

export const STAGING_PHASE_META: Record<
  StagingPhase,
  {
    stepNumber: number;
    shortLabel: string;
    windowLabel: string;
    title: string;
    subtitle: string;
  }
> = {
  phase_1_mobilization: {
    stepNumber: 1,
    shortLabel: 'Welcoming',
    windowLabel: '60 to 30 Days Out',
    title: 'Stage 1: Inviting & Welcoming Couples',
    subtitle:
      'Inviting couples to the Weekend, caring for their hospitality & health needs, and gathering for our Team Alignment Mass.',
  },
  phase_2_script_readiness: {
    stepNumber: 2,
    shortLabel: 'Talk Prep',
    windowLabel: '30 to 21 Days Out',
    title: 'Stage 2: Talk Workshopping & Heart Preparation',
    subtitle:
      'Finalizing all 13 Weekend talks three weeks ahead and walking alongside our Rookie presenting couples.',
  },
  phase_3_flight_check: {
    stepNumber: 3,
    shortLabel: 'Final Readiness',
    windowLabel: '3 Weeks to Weekend',
    title: 'Stage 3: Prayer, Sacristy & Final Readiness',
    subtitle:
      'Team Building Potluck & Mass, pairing every couple with a Prayer Couple, preparing retreat & liturgy items, and receiving ZET’s blessing.',
  },
  phase_4_live_weekend: {
    stepNumber: 4,
    shortLabel: 'The Weekend',
    windowLabel: 'Fri – Sun',
    title: 'Stage 4: Living the Weekend & Sunday Thanksgiving',
    subtitle:
      'Live Weekend schedule & dialogue bell, prayerful Sunday Pre-Team discernment, and our Sunday Love Offering stewardship report.',
  },
  completed_archived: {
    stepNumber: 4,
    shortLabel: 'Completed',
    windowLabel: 'Post-Weekend',
    title: 'Completed Weekend Memory & Thanksgiving',
    subtitle:
      'All four preparation stages completed with gratitude. Review Weekend records, discernment notes, and stewardship summary.',
  },
};

export const TALK_READINESS_META: Record<
  TalkReadinessState,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  drafting: {
    label: 'Writing in Progress',
    shortLabel: 'Writing',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  in_workshopping: {
    label: 'In Workshopping',
    shortLabel: 'Workshopping',
    badgeClass: 'bg-[#F0B323]/25 text-[#7A5800] border-[#F0B323]/60',
  },
  certified_locked: {
    label: 'Workshopped & Ready',
    shortLabel: 'Ready',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export const CANONICAL_13_WEEKEND_TALKS: Array<{
  talkNumber: number;
  talkTitle: string;
  dayLabel: 'Friday' | 'Saturday' | 'Sunday';
  assignedPresenterType: 'set_1' | 'set_2' | 'set_3' | 'priest';
}> = [
  {
    talkNumber: 1,
    talkTitle: 'Encounter with Self',
    dayLabel: 'Friday',
    assignedPresenterType: 'set_1',
  },
  {
    talkNumber: 2,
    talkTitle: 'Marriage in Today’s World',
    dayLabel: 'Friday',
    assignedPresenterType: 'set_2',
  },
  {
    talkNumber: 3,
    talkTitle: 'God’s Desire for Us',
    dayLabel: 'Saturday',
    assignedPresenterType: 'priest',
  },
  {
    talkNumber: 4,
    talkTitle: 'Exploration of Our Relationship',
    dayLabel: 'Saturday',
    assignedPresenterType: 'set_3',
  },
  {
    talkNumber: 5,
    talkTitle: 'The Joy of Feelings',
    dayLabel: 'Saturday',
    assignedPresenterType: 'set_1',
  },
  {
    talkNumber: 6,
    talkTitle: 'Dialogue — The Language of Love',
    dayLabel: 'Saturday',
    assignedPresenterType: 'set_2',
  },
  {
    talkNumber: 7,
    talkTitle: 'God Loves Us As We Are',
    dayLabel: 'Saturday',
    assignedPresenterType: 'priest',
  },
  {
    talkNumber: 8,
    talkTitle: 'Living in Love & Forgiveness',
    dayLabel: 'Saturday',
    assignedPresenterType: 'set_3',
  },
  {
    talkNumber: 9,
    talkTitle: 'Sacrament of Matrimony & Holy Orders',
    dayLabel: 'Saturday',
    assignedPresenterType: 'priest',
  },
  {
    talkNumber: 10,
    talkTitle: 'Our Loving Decision',
    dayLabel: 'Saturday',
    assignedPresenterType: 'set_1',
  },
  {
    talkNumber: 11,
    talkTitle: 'God’s Plan for Our Marriage & Priesthood',
    dayLabel: 'Sunday',
    assignedPresenterType: 'set_2',
  },
  {
    talkNumber: 12,
    talkTitle: 'Continuing the Journey & Love Offering',
    dayLabel: 'Sunday',
    assignedPresenterType: 'set_3',
  },
  {
    talkNumber: 13,
    talkTitle: 'Belonging to the WWME Community',
    dayLabel: 'Sunday',
    assignedPresenterType: 'priest',
  },
];

export const DEFAULT_STAGING_KIT_ITEMS: Array<
  Pick<StagingKitItem, 'id' | 'group' | 'label' | 'detail'>
> = [
  // Physical Paraphernalia
  {
    id: 'kit-nametags',
    group: 'paraphernalia',
    label: 'Couple & Clergy Name Tags',
    detail: 'Printed nicknames with magnetic clips or lanyards for all candidates and team',
  },
  {
    id: 'kit-mealcards',
    group: 'paraphernalia',
    label: 'Meal & Room Assignment Cards',
    detail: 'Color-coded table seating cards with dietary flags for retreat house kitchen',
  },
  {
    id: 'kit-notebooks',
    group: 'paraphernalia',
    label: 'Dialogue Notebooks & Pens',
    detail: '2 fresh notebooks + 2 smooth pens per couple and clergy participant',
  },
  {
    id: 'kit-bells',
    group: 'paraphernalia',
    label: '10/10 Dialogue Recall Bells',
    detail: 'Primary brass bell + backup bell for 10/10 writing and sharing recall',
  },
  {
    id: 'kit-banners',
    group: 'paraphernalia',
    label: '“Love One Another” & Talk Banners',
    detail: 'Main WWME banner, daily theme strips, and non-damaging mounting tape',
  },
  {
    id: 'kit-vigil-scroll',
    group: 'paraphernalia',
    label: '48-Hour Prayer Vigil Scroll',
    detail: 'Printed diocesan prayer chain scroll for Saturday night presentation',
  },
  // Liturgy Kit
  {
    id: 'lit-hosts-wine',
    group: 'liturgy',
    label: 'Fresh Hosts & Altar Wine',
    detail: 'Sufficient communion hosts (including low-gluten if requested) and approved Mass wine',
  },
  {
    id: 'lit-linens',
    group: 'liturgy',
    label: 'Clean Corporals & Purificators',
    detail: 'Freshly ironed altar linens, finger towels, cruets, and chalice/paten set',
  },
  {
    id: 'lit-vestments',
    group: 'liturgy',
    label: 'Chasuble, Alb & Stoles',
    detail: 'Liturgical season chasuble + purple/white stoles for Reconciliation and Mass',
  },
  {
    id: 'lit-readings',
    group: 'liturgy',
    label: 'Lectionary & Mass Readings',
    detail: 'Marked weekend liturgical readings, Roman Missal, and Prayers of the Faithful',
  },
  {
    id: 'lit-vow-sheets',
    group: 'liturgy',
    label: 'Printed Marriage & Priesthood Vow Renewal Sheets',
    detail: 'Individual keepsake renewal sheets + altar candles for Saturday evening Mass',
  },
];

export const SEVEN_TEAM_VOTER_SLOTS: Array<{
  slot: PresentingTeamVoterSlot;
  label: string;
  roleGroup: '1st Setter' | '2nd Setter' | '3rd Setter' | 'Team Priest';
}> = [
  { slot: 'setter_1_h', label: '1st Setter — Husband', roleGroup: '1st Setter' },
  { slot: 'setter_1_w', label: '1st Setter — Wife', roleGroup: '1st Setter' },
  { slot: 'setter_2_h', label: '2nd Setter — Husband', roleGroup: '2nd Setter' },
  { slot: 'setter_2_w', label: '2nd Setter — Wife', roleGroup: '2nd Setter' },
  { slot: 'setter_3_h', label: '3rd Setter — Husband', roleGroup: '3rd Setter' },
  { slot: 'setter_3_w', label: '3rd Setter — Wife', roleGroup: '3rd Setter' },
  { slot: 'priest', label: 'Presenting Team Priest', roleGroup: 'Team Priest' },
];

export function shiftIsoDate(isoDate: string, offsetDays: number): string {
  const base = new Date(`${isoDate}T00:00:00+08:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + offsetDays);
  return base.toISOString().slice(0, 10);
}

export function getDaysUntilDate(isoDate: string): number {
  const target = new Date(`${isoDate}T00:00:00+08:00`).getTime();
  if (Number.isNaN(target)) return 0;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - todayStart) / 86400000);
}

export function derivePhaseFromDays(
  daysUntilStart: number,
  weekendStatus: WeekendBatch['status']
): StagingPhase {
  if (weekendStatus === 'completed') return 'completed_archived';
  if (daysUntilStart <= 0) return 'phase_4_live_weekend';
  if (daysUntilStart <= 21) return 'phase_3_flight_check';
  if (daysUntilStart <= 30) return 'phase_2_script_readiness';
  return 'phase_1_mobilization';
}

export interface WeekendStagingPermissions {
  canAccessCockpit: boolean;
  canEditOperational: boolean;
  canSignOffZet: boolean;
  canCastDiscernmentVote: boolean;
  canOpenFinancialReport: boolean;
  canAuditFinance: boolean;
  roleBadge: string;
}

export function getWeekendStagingPermissions(role: UserRole): WeekendStagingPermissions {
  const isZet = role === 'zet_couple' || role === 'zet_priest';
  const isPillar1 = role === 'pillar_weekend';
  const isPresenting = role === 'presenting_team';
  const isFinance = role === 'pillar_structure';

  if (isZet) {
    return {
      canAccessCockpit: true,
      canEditOperational: true,
      canSignOffZet: true,
      canCastDiscernmentVote: true,
      canOpenFinancialReport: true,
      canAuditFinance: true,
      roleBadge: 'Zone Ecclesial Team (Pastoral Accompaniment)',
    };
  }
  if (isPillar1) {
    return {
      canAccessCockpit: true,
      canEditOperational: true,
      canSignOffZet: false,
      canCastDiscernmentVote: true,
      canOpenFinancialReport: true,
      canAuditFinance: false,
      roleBadge: 'Pillar 1: The Weekend Coordinator',
    };
  }
  if (isPresenting) {
    return {
      canAccessCockpit: true,
      canEditOperational: true,
      canSignOffZet: false,
      canCastDiscernmentVote: true,
      canOpenFinancialReport: true,
      canAuditFinance: false,
      roleBadge: 'Weekend Presenting Team & Admin Couple',
    };
  }
  if (isFinance) {
    return {
      canAccessCockpit: true,
      canEditOperational: false,
      canSignOffZet: false,
      canCastDiscernmentVote: false,
      canOpenFinancialReport: true,
      canAuditFinance: true,
      roleBadge: 'Pillar 4: Finance Couple (Stewardship Review)',
    };
  }
  return {
    canAccessCockpit: false,
    canEditOperational: false,
    canSignOffZet: false,
    canCastDiscernmentVote: false,
    canOpenFinancialReport: false,
    canAuditFinance: false,
    roleBadge: 'Reserved for the Assigned Weekend Team, Pillar 1 & ZET',
  };
}

export function createDefaultStagingCockpit(
  weekend: WeekendBatch,
  weekendTeams: WeekendTeamAssignment[]
): WeekendStagingCockpit {
  const wTeams = weekendTeams.filter((t) => t.weekendId === weekend.id);
  const set1Name =
    wTeams.find((t) => t.roleType === 'set_1')?.coupleOrPriestName || '1st Setter Couple';
  const set2Name =
    wTeams.find((t) => t.roleType === 'set_2')?.coupleOrPriestName || '2nd Setter Couple';
  const set3Name =
    wTeams.find((t) => t.roleType === 'set_3_mentor')?.coupleOrPriestName ||
    '3rd Setter Couple (Mentor)';
  const priestName =
    wTeams.find((t) => t.roleType === 'presenting_priest')?.coupleOrPriestName ||
    'Weekend Team Priest';

  const daysUntil = getDaysUntilDate(weekend.startDate);
  const isCompleted = weekend.status === 'completed';
  const nowIso = new Date().toISOString();

  const talks: WeekendTalkReadinessItem[] = CANONICAL_13_WEEKEND_TALKS.map((t) => {
    const presenterName =
      t.assignedPresenterType === 'set_1'
        ? set1Name
        : t.assignedPresenterType === 'set_2'
        ? set2Name
        : t.assignedPresenterType === 'set_3'
        ? set3Name
        : priestName;

    return {
      talkNumber: t.talkNumber,
      talkTitle: t.talkTitle,
      dayLabel: t.dayLabel,
      assignedPresenterType: t.assignedPresenterType,
      presenterName,
      workshopperCoupleName: '',
      status: isCompleted ? 'certified_locked' : 'drafting',
      certifiedByWorkshopper: isCompleted,
      certifiedAt: isCompleted ? weekend.startDate : undefined,
      notes: '',
    };
  });

  const kitItems: StagingKitItem[] = DEFAULT_STAGING_KIT_ITEMS.map((item) => ({
    ...item,
    verified: isCompleted,
  }));

  return {
    id: `cockpit-${weekend.id}`,
    weekendId: weekend.id,
    currentPhase: derivePhaseFromDays(daysUntil, weekend.status),
    t60ActivationDate: shiftIsoDate(weekend.startDate, -60),
    t21ScriptLockDeadline: shiftIsoDate(weekend.startDate, -21),
    teamOrientationDate: shiftIsoDate(weekend.startDate, -45),
    teamOrientationVenue: 'Presentation of the Child Jesus Parish, BF Homes',
    teamOrientationCompleted: isCompleted,
    teamBuildingDate: shiftIsoDate(weekend.startDate, -10),
    teamBuildingHost: `${set3Name} Residence`,
    teamBuildingCompleted: isCompleted,
    kitItems,
    paraphernaliaKitVerified: isCompleted,
    liturgyKitVerified: isCompleted,
    scriptsLockedByZet: isCompleted,
    scriptsLockedAt: isCompleted ? shiftIsoDate(weekend.startDate, -21) : undefined,
    scriptsLockedByName: isCompleted ? 'Jonathan❤️Eden Catalla (ZET)' : undefined,
    zetFinalFlightApproved: isCompleted,
    zetFinalFlightApprovedAt: isCompleted ? shiftIsoDate(weekend.startDate, -5) : undefined,
    zetFinalFlightApprovedBy: isCompleted ? 'Jonathan❤️Eden Catalla (ZET)' : undefined,
    talks,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export interface RookieGovernanceCheckResult {
  coupleName: string;
  talkSet: string;
  observingAdminCouple: string;
  workshopperCouple: string;
  hasConflict: boolean;
  missingObserver: boolean;
  message: string;
}

export interface StagingCockpitMetrics {
  daysUntilStart: number;
  isT60Active: boolean;
  isPastT30: boolean;
  isPastT21: boolean;
  confirmedCouplesCount: number;
  totalCandidatesCount: number;
  barometerPercent: number;
  isBelowMinimumViability: boolean;
  dietaryFlagCount: number;
  mobilityFlagCount: number;
  lockedTalksCount: number;
  workshoppingTalksCount: number;
  draftingTalksCount: number;
  hasScriptLockAlert: boolean;
  paraphernaliaVerifiedCount: number;
  paraphernaliaTotalCount: number;
  liturgyVerifiedCount: number;
  liturgyTotalCount: number;
  prayerMatchedCount: number;
  palancaReceivedCount: number;
  salubongConfirmedCount: number;
  rookieChecks: RookieGovernanceCheckResult[];
}

function normalizeCoupleKey(name: string): string {
  return name
    .replace(/[❤️♥❤&+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function computeStagingCockpitMetrics(
  cockpit: WeekendStagingCockpit,
  weekend: WeekendBatch,
  candidates: CandidateCouple[],
  prayerMatches: CandidatePrayerMatch[],
  rookieRecords: RookieWeekendRecord[]
): StagingCockpitMetrics {
  const daysUntilStart = getDaysUntilDate(weekend.startDate);
  const isT60Active = daysUntilStart <= 60;
  const isPastT30 = daysUntilStart <= 30 && weekend.status !== 'completed';
  const isPastT21 = daysUntilStart <= 21 && weekend.status !== 'completed';

  const wCandidates = candidates.filter((c) => c.weekendId === weekend.id);
  const confirmedStages = new Set(['confirmed', 'deposit_paid', 'room_assigned', 'ready']);
  const confirmedCouplesCount = wCandidates.filter((c) =>
    confirmedStages.has(c.pipelineStage)
  ).length;
  const totalCandidatesCount = wCandidates.length;
  const barometerPercent = Math.min(
    100,
    Math.round((confirmedCouplesCount / STAGING_TARGET_COUPLES) * 100)
  );
  const isBelowMinimumViability =
    confirmedCouplesCount < STAGING_MIN_VIABILITY_COUPLES && weekend.status !== 'completed';

  const dietaryFlagCount = wCandidates.filter(
    (c) =>
      c.dietaryRestrictions &&
      c.dietaryRestrictions.trim() !== '' &&
      !/^none$/i.test(c.dietaryRestrictions.trim())
  ).length;
  const mobilityFlagCount = wCandidates.filter(
    (c) =>
      c.medicalMobilityNotes &&
      c.medicalMobilityNotes.trim() !== '' &&
      !/^none$/i.test(c.medicalMobilityNotes.trim())
  ).length;

  const lockedTalksCount = cockpit.talks.filter((t) => t.status === 'certified_locked').length;
  const workshoppingTalksCount = cockpit.talks.filter(
    (t) => t.status === 'in_workshopping'
  ).length;
  const draftingTalksCount = cockpit.talks.filter((t) => t.status === 'drafting').length;
  const hasScriptLockAlert =
    isPastT21 && (lockedTalksCount < cockpit.talks.length || !cockpit.scriptsLockedByZet);

  const paraphernaliaItems = cockpit.kitItems.filter((i) => i.group === 'paraphernalia');
  const liturgyItems = cockpit.kitItems.filter((i) => i.group === 'liturgy');
  const paraphernaliaVerifiedCount = paraphernaliaItems.filter((i) => i.verified).length;
  const liturgyVerifiedCount = liturgyItems.filter((i) => i.verified).length;

  const wMatches = prayerMatches.filter((m) => m.weekendId === weekend.id);
  const prayerMatchedCount = wMatches.filter((m) => m.prayerCoupleDisplayName.trim() !== '').length;
  const palancaReceivedCount = wMatches.filter((m) => m.palancaLetterReceived).length;
  const salubongConfirmedCount = wMatches.filter((m) => m.confirmedAttendingSalubong).length;

  const wRookies = rookieRecords.filter((r) => r.weekendId === weekend.id);
  const rookieChecks: RookieGovernanceCheckResult[] = wRookies.map((r) => {
    const obsKey = normalizeCoupleKey(r.observingAdminCouple || '');
    const wsKey = normalizeCoupleKey(r.workshopperCouple || '');
    const missingObserver = !obsKey;
    const hasConflict = Boolean(obsKey && wsKey && obsKey === wsKey);
    const setLabel =
      r.talkSet === 'set_1' ? 'Set 1' : r.talkSet === 'set_2' ? 'Set 2' : 'Set 3';
    return {
      coupleName: r.presentingCoupleName,
      talkSet: `${setLabel} (Rookie #${r.presentationOrder})`,
      observingAdminCouple: r.observingAdminCouple || 'Not Assigned',
      workshopperCouple: r.workshopperCouple || 'Not Assigned',
      hasConflict,
      missingObserver,
      message: missingObserver
        ? 'Please assign an Observing Admin Couple to accompany this Rookie presenting couple.'
        : hasConflict
        ? 'Mentoring Note: The Observing Admin Couple should be a different couple from the Workshopping Couple so the Rookies receive fresh encouragement.'
        : 'Ready: Accompanied by an independent Observing Admin Couple.',
    };
  });

  return {
    daysUntilStart,
    isT60Active,
    isPastT30,
    isPastT21,
    confirmedCouplesCount,
    totalCandidatesCount,
    barometerPercent,
    isBelowMinimumViability,
    dietaryFlagCount,
    mobilityFlagCount,
    lockedTalksCount,
    workshoppingTalksCount,
    draftingTalksCount,
    hasScriptLockAlert,
    paraphernaliaVerifiedCount,
    paraphernaliaTotalCount: paraphernaliaItems.length,
    liturgyVerifiedCount,
    liturgyTotalCount: liturgyItems.length,
    prayerMatchedCount,
    palancaReceivedCount,
    salubongConfirmedCount,
    rookieChecks,
  };
}

/**
 * Seeded Weekend Staging Cockpits for immediate demonstration on upcoming Batch 149 (Feb 2027)
 * and active/recent Batch 148 (Aug 2026). Any other Weekend auto-provisions seamlessly.
 */
export const SEED_WEEKEND_STAGING_COCKPITS: WeekendStagingCockpit[] = [
  {
    id: 'cockpit-wknd-feb-27',
    weekendId: 'wknd-feb-27',
    currentPhase: 'phase_2_script_readiness',
    t60ActivationDate: '2026-12-29',
    t21ScriptLockDeadline: '2027-02-06',
    teamOrientationDate: '2027-01-10',
    teamOrientationVenue: 'Presentation of the Child Jesus Parish, BF Homes',
    teamOrientationCompleted: true,
    teamBuildingDate: '2027-02-14',
    teamBuildingHost: 'Dado❤️Cory Hipolito Residence, BF Homes',
    teamBuildingCompleted: false,
    kitItems: DEFAULT_STAGING_KIT_ITEMS.map((item, idx) => ({
      ...item,
      verified: idx < 4 || item.id === 'lit-vestments' || item.id === 'lit-readings',
      verifiedBy:
        idx < 4 || item.id === 'lit-vestments' || item.id === 'lit-readings'
          ? 'Dado❤️Cory Hipolito (Admin Couple)'
          : undefined,
      verifiedAt:
        idx < 4 || item.id === 'lit-vestments' || item.id === 'lit-readings'
          ? '2027-01-24T10:15:00+08:00'
          : undefined,
    })),
    paraphernaliaKitVerified: false,
    liturgyKitVerified: false,
    scriptsLockedByZet: false,
    zetFinalFlightApproved: false,
    talks: CANONICAL_13_WEEKEND_TALKS.map((t) => {
      const presenterName =
        t.assignedPresenterType === 'set_1'
          ? 'Jay❤️Ana Mangussad'
          : t.assignedPresenterType === 'set_2'
          ? 'Jonathan❤️Eden Catalla'
          : t.assignedPresenterType === 'set_3'
          ? 'Dado❤️Cory Hipolito'
          : 'Fr. Willie Ramos';
      const workshopperCoupleName =
        t.assignedPresenterType === 'set_1'
          ? 'Enjie❤️Edna Vargas'
          : t.assignedPresenterType === 'set_2'
          ? 'Eric❤️Judy Saclamitao'
          : t.assignedPresenterType === 'set_3'
          ? 'Enjie❤️Edna Vargas'
          : 'Fr. Noel P. Banzuela (Peer Priest)';
      const status: TalkReadinessState =
        t.talkNumber <= 6
          ? 'certified_locked'
          : t.talkNumber <= 10
          ? 'in_workshopping'
          : 'drafting';
      return {
        talkNumber: t.talkNumber,
        talkTitle: t.talkTitle,
        dayLabel: t.dayLabel,
        assignedPresenterType: t.assignedPresenterType,
        presenterName,
        workshopperCoupleName,
        status,
        certifiedByWorkshopper: status === 'certified_locked',
        certifiedAt: status === 'certified_locked' ? '2027-01-28T19:30:00+08:00' : undefined,
        notes:
          status === 'certified_locked'
            ? 'Outline faithful to WWME PH National Secretariat script; timing verified.'
            : status === 'in_workshopping'
            ? '2nd workshopping session scheduled this Thursday evening.'
            : 'Personal sharing examples currently being refined.',
      };
    }),
    createdAt: '2026-12-29T08:00:00+08:00',
    updatedAt: '2027-01-28T19:30:00+08:00',
  },
];
