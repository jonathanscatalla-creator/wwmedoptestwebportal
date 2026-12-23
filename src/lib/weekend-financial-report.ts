import type {
  FinancialReportStatus,
  UserRole,
  WeekendBatch,
  WeekendFinancialReport,
  WeekendRosterEntry,
  WeekendTeamAssignment,
} from '@/types/communio';

export interface WeekendFinancialComputedTotals {
  // Part I — Cash Denominations
  cash1000Subtotal: number;
  cash500Subtotal: number;
  cash200Subtotal: number;
  cash100Subtotal: number;
  cash50Subtotal: number;
  cash20Subtotal: number;
  totalCashCollections: number;

  // Part I — Checks & Pledges
  totalCurrentChecks: number;
  totalPostDatedChecks: number;
  unclearedPostDatedChecks: number;
  totalChecks: number;
  totalPledges: number;
  unfulfilledPledges: number;
  totalWeekendTake: number;

  // Part II — Summary Report
  fundsAvailable: number; // (a) = Total Cash + Current Checks
  totalBoardAndLodging: number;
  totalExpenses: number; // (b) = Sum of A–G
  cashPosition: number; // (a - b)
  receivables: number; // (c) = Post-Dated Checks + Committed Pledges
  outstandingReceivables: number; // Uncleared PDCs + Unfulfilled Pledges
  netFinancialPosition: number; // (a - b + c)

  // Certification
  teamSignedCount: number; // Priest + 3 Setters (0..4)
  allTeamCertified: boolean; // Admin + Priest + 3 Setters
}

export const FINANCIAL_REPORT_STATUS_META: Record<
  FinancialReportStatus,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  draft: {
    label: 'Draft (Admin Couple)',
    shortLabel: 'Draft',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  certified_by_team: {
    label: 'Certified by Presenting Team',
    shortLabel: 'Team Certified',
    badgeClass: 'bg-[#00A3AD]/15 text-[#007a82] border-[#00A3AD]/35',
  },
  submitted: {
    label: 'Shared with Finance Couple',
    shortLabel: 'Pending Review',
    badgeClass: 'bg-[#F0B323]/25 text-[#7A5800] border-[#F0B323]/60',
  },
  audited_approved: {
    label: 'Reviewed & Confirmed (Finance)',
    shortLabel: 'Confirmed',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  returned_for_revision: {
    label: 'Returned to Admin with Notes',
    shortLabel: 'Returned',
    badgeClass: 'bg-red-100 text-[#CB333B] border-red-200',
  },
};

export function formatPeso(amount: number, showSign = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (safe < 0) return `-₱${abs}`;
  if (showSign && safe > 0) return `+₱${abs}`;
  return `₱${abs}`;
}

export function formatPesoWhole(amount: number, showSign = false): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const abs = Math.abs(safe).toLocaleString('en-PH');
  if (safe < 0) return `-₱${abs}`;
  if (showSign && safe > 0) return `+₱${abs}`;
  return `₱${abs}`;
}

export function computeWeekendFinancialTotals(
  report: Pick<
    WeekendFinancialReport,
    | 'cash1000Pcs'
    | 'cash500Pcs'
    | 'cash200Pcs'
    | 'cash100Pcs'
    | 'cash50Pcs'
    | 'cash20Pcs'
    | 'checks'
    | 'pledges'
    | 'expenseTeamLodging'
    | 'expenseCandidateLodging'
    | 'expensePriestLodging'
    | 'expenseSupplies'
    | 'expenseFoodToiletries'
    | 'expensePriestStipend'
    | 'expenseConferenceHall'
    | 'expenseAirconFee'
    | 'expenseOtherAmount'
    | 'signedByAdminAt'
    | 'signedByPriestAt'
    | 'signedBySetter1At'
    | 'signedBySetter2At'
    | 'signedBySetter3At'
  >
): WeekendFinancialComputedTotals {
  const cash1000Subtotal = Math.max(0, report.cash1000Pcs || 0) * 1000;
  const cash500Subtotal = Math.max(0, report.cash500Pcs || 0) * 500;
  const cash200Subtotal = Math.max(0, report.cash200Pcs || 0) * 200;
  const cash100Subtotal = Math.max(0, report.cash100Pcs || 0) * 100;
  const cash50Subtotal = Math.max(0, report.cash50Pcs || 0) * 50;
  const cash20Subtotal = Math.max(0, report.cash20Pcs || 0) * 20;

  const totalCashCollections =
    cash1000Subtotal +
    cash500Subtotal +
    cash200Subtotal +
    cash100Subtotal +
    cash50Subtotal +
    cash20Subtotal;

  const checks = report.checks ?? [];
  const totalCurrentChecks = checks
    .filter((c) => !c.isPostDated)
    .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const totalPostDatedChecks = checks
    .filter((c) => c.isPostDated)
    .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const unclearedPostDatedChecks = checks
    .filter((c) => c.isPostDated && !c.cleared)
    .reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const totalChecks = totalCurrentChecks + totalPostDatedChecks;

  const pledges = report.pledges ?? [];
  const totalPledges = pledges.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const unfulfilledPledges = pledges
    .filter((p) => !p.isFulfilled)
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalWeekendTake = totalCashCollections + totalChecks + totalPledges;

  const fundsAvailable = totalCashCollections + totalCurrentChecks;
  const totalBoardAndLodging =
    (Number(report.expenseTeamLodging) || 0) +
    (Number(report.expenseCandidateLodging) || 0) +
    (Number(report.expensePriestLodging) || 0);

  const totalExpenses =
    totalBoardAndLodging +
    (Number(report.expenseSupplies) || 0) +
    (Number(report.expenseFoodToiletries) || 0) +
    (Number(report.expensePriestStipend) || 0) +
    (Number(report.expenseConferenceHall) || 0) +
    (Number(report.expenseAirconFee) || 0) +
    (Number(report.expenseOtherAmount) || 0);

  const cashPosition = fundsAvailable - totalExpenses;
  const receivables = totalPostDatedChecks + totalPledges;
  const outstandingReceivables = unclearedPostDatedChecks + unfulfilledPledges;
  const netFinancialPosition = cashPosition + receivables;

  const teamSignedCount = [
    report.signedByPriestAt,
    report.signedBySetter1At,
    report.signedBySetter2At,
    report.signedBySetter3At,
  ].filter(Boolean).length;

  const allTeamCertified = Boolean(report.signedByAdminAt) && teamSignedCount === 4;

  return {
    cash1000Subtotal,
    cash500Subtotal,
    cash200Subtotal,
    cash100Subtotal,
    cash50Subtotal,
    cash20Subtotal,
    totalCashCollections,
    totalCurrentChecks,
    totalPostDatedChecks,
    unclearedPostDatedChecks,
    totalChecks,
    totalPledges,
    unfulfilledPledges,
    totalWeekendTake,
    fundsAvailable,
    totalBoardAndLodging,
    totalExpenses,
    cashPosition,
    receivables,
    outstandingReceivables,
    netFinancialPosition,
    teamSignedCount,
    allTeamCertified,
  };
}

export interface WeekendFinancialPermissions {
  canViewReport: boolean;
  canPrepareAndEdit: boolean;
  canCertifyTeam: boolean;
  canAuditFinance: boolean;
  roleLabel: string;
}

/**
 * Enforces WWME canonical financial isolation:
 * - ZET & Pillar 4 (Structure / Finance Couple): Full diocesan collation, audit & approval access
 * - Pillar 1 (The Weekend) & Presenting Team (Weekend Admin Couple): Weekend financial entry & team certification
 * - General Encountered Community Members & non-finance pillars: Strictly restricted from individual weekend takes
 */
export function getWeekendFinancialPermissions(role: UserRole): WeekendFinancialPermissions {
  const isZet = role === 'zet_couple' || role === 'zet_priest';
  const isFinanceStructure =
    role === 'pillar_structure' || role === 'pillar_structure_finance';
  const isWeekendAdminCapable = role === 'pillar_weekend';

  if (isZet) {
    return {
      canViewReport: true,
      canPrepareAndEdit: true,
      canCertifyTeam: true,
      canAuditFinance: true,
      roleLabel: 'Zone Ecclesial Team (Full Stewardship)',
    };
  }
  if (isFinanceStructure) {
    return {
      canViewReport: true,
      canPrepareAndEdit: true,
      canCertifyTeam: false,
      canAuditFinance: true,
      roleLabel: 'Pillar 4: Finance Couple (Diocesan Audit)',
    };
  }
  if (isWeekendAdminCapable) {
    return {
      canViewReport: true,
      canPrepareAndEdit: true,
      canCertifyTeam: true,
      canAuditFinance: false,
      roleLabel: 'Pillar 1: The Weekend Steward',
    };
  }
  return {
    canViewReport: false,
    canPrepareAndEdit: false,
    canCertifyTeam: false,
    canAuditFinance: false,
    roleLabel: 'Restricted — Confidential Weekend Take',
  };
}

export function createBlankWeekendFinancialReport(
  weekend: WeekendBatch,
  teams: WeekendTeamAssignment[],
  rosters: WeekendRosterEntry[],
  preparedByProfileId: string,
  preparedByName: string
): WeekendFinancialReport {
  const wTeams = teams.filter((t) => t.weekendId === weekend.id);
  const wRosters = rosters.filter((r) => r.weekendId === weekend.id);

  const setter1 =
    wTeams.find((t) => t.roleType === 'set_1')?.coupleOrPriestName || '';
  const setter2 =
    wTeams.find((t) => t.roleType === 'set_2')?.coupleOrPriestName || '';
  const setter3 =
    wTeams.find((t) => t.roleType === 'set_3_mentor')?.coupleOrPriestName || '';
  const priest =
    wTeams.find((t) => t.roleType === 'presenting_priest')?.coupleOrPriestName ||
    wRosters.find((r) => r.role === 'Team Priest')?.participantName ||
    '';

  const candidateCouplesCount = Math.max(
    0,
    wRosters.filter(
      (r) =>
        r.role === 'Weekender' &&
        r.participantType === 'Couple' &&
        r.attendanceStatus !== 'Cancelled'
    ).length
  );
  const candidatePriestsCount = wRosters.filter(
    (r) =>
      r.role === 'Weekender' &&
      r.participantType === 'Priest' &&
      r.attendanceStatus !== 'Cancelled'
  ).length;

  const isNonResidential =
    weekend.mode === 'virtual_online' ||
    weekend.mode === 'live_out' ||
    weekend.mode === 'format_3re';

  const defaultCoupleRate = isNonResidential ? 0 : 4200;
  const defaultPriestRate = isNonResidential ? 0 : 2100;
  const teamCouplesCount = 3;
  const priestCount = Math.max(1, 1 + candidatePriestsCount);
  const nowIso = new Date().toISOString();

  return {
    id: `wfr-${weekend.id}`,
    weekendId: weekend.id,
    preparedByProfileId,
    preparedByName,

    cash1000Pcs: 0,
    cash500Pcs: 0,
    cash200Pcs: 0,
    cash100Pcs: 0,
    cash50Pcs: 0,
    cash20Pcs: 0,

    checks: [],
    pledges: [],

    teamCouplesCount,
    teamLodgingRate: defaultCoupleRate,
    candidateCouplesCount,
    candidateLodgingRate: defaultCoupleRate,
    priestCount,
    priestLodgingRate: defaultPriestRate,

    expenseTeamLodging: teamCouplesCount * defaultCoupleRate,
    expenseCandidateLodging: candidateCouplesCount * defaultCoupleRate,
    expensePriestLodging: priestCount * defaultPriestRate,
    expenseSupplies: 0,
    expenseFoodToiletries: 0,
    expensePriestStipend: 5000,
    expenseConferenceHall: 0,
    airconRoomsCount: isNonResidential ? 0 : teamCouplesCount + candidateCouplesCount + priestCount,
    airconRoomRate: isNonResidential ? 0 : 500,
    expenseAirconFee: isNonResidential
      ? 0
      : (teamCouplesCount + candidateCouplesCount + priestCount) * 500,
    expenseOtherAmount: 0,
    expenseOtherDescription: '',

    status: 'draft',
    confidentialityAcknowledged: false,

    adminSignerName: setter3 || preparedByName,
    priestSignerName: priest || 'Weekend Team Priest',
    setter1SignerName: setter1 || '1st Setter Couple',
    setter2SignerName: setter2 || '2nd Setter Couple',
    setter3SignerName: setter3 || '3rd Setter Couple',

    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Canonical WWME DOP Seed Financial Reports across recent batches so the
 * Finance Collation Command Center immediately showcases audited, submitted,
 * and receivable-tracking workflows.
 */
export const SEED_WEEKEND_FINANCIAL_REPORTS: WeekendFinancialReport[] = [];

/**
 * Safely escapes a cell value for Excel-compatible CSV export and prevents CSV formula injection.
 */
export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}
