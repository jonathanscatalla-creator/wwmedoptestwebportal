import type {
  CandidateCouple,
  FinanceAnnualBudgetLine,
  FinanceCheckbookSummary,
  FinanceComplianceFilingRecord,
  FinanceSpecialFundingRecord,
  FinanceTalk12Offering,
  FinanceTransmissionBundleItem,
  MonthlyAccountReconciliation,
  MonthlyReconciliationBucket,
  TreasuryLedgerCategory,
  TreasuryTransactionPaymentMethod,
  WeekendAnonymousGiftSummary,
  WeekendBatch,
  WeekendExpenseReceiptKey,
  WeekendFeeHandoffSummary,
  WeekendFinancialReport,
  WeekendGift,
  WeekendLedgerEntry,
  WeekendRegistration,
} from '@/types/communio';
import { computeWeekendFinancialTotals } from '@/lib/weekend-financial-report';

/** Seeded baseline ledger IDs (excluded from delta-additions onto seeded budget baselines) */
export const SEED_BASELINE_LEDGER_IDS = new Set(['led-1', 'led-2', 'led-3', 'led-4', 'led-5']);

export const PRIEST_RELIGIOUS_RESERVATION_FEE_PHP = 1000;

export const RECONCILIATION_BUCKETS: Array<{
  key: MonthlyReconciliationBucket;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    key: 'bank_checkbook',
    label: 'Bank / Checkbook',
    shortLabel: 'Bank / Checkbook',
    description: 'Bank transfers & chapter checks (BPI Stewardship Account)',
  },
  {
    key: 'gcash',
    label: 'GCash',
    shortLabel: 'GCash',
    description: 'GCash wallet receipts & transfers',
  },
  {
    key: 'cash_on_hand',
    label: 'Cash-on-Hand',
    shortLabel: 'Cash-on-Hand',
    description: 'Physical cash envelope & Weekend cash collections',
  },
];

export const RECONCILIATION_BUCKET_LABELS: Record<MonthlyReconciliationBucket, string> = {
  bank_checkbook: 'Bank / Checkbook',
  gcash: 'GCash',
  cash_on_hand: 'Cash-on-Hand',
};

export function mapPaymentMethodToReconciliationBucket(
  paymentMethod?: TreasuryTransactionPaymentMethod
): MonthlyReconciliationBucket {
  if (paymentMethod === 'gcash') return 'gcash';
  if (paymentMethod === 'cash') return 'cash_on_hand';
  return 'bank_checkbook';
}

export function getPreviousMonthKey(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return '';
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month <= 1) {
    return `${year - 1}-12`;
  }
  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

export function formatMonthKeyLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey.trim());
  if (!match) return monthKey;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  if (Number.isNaN(d.getTime())) return monthKey;
  return d.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
}

export function computeMonthlyBucketLedgerTotals(
  ledgerEntries: WeekendLedgerEntry[],
  monthKey: string,
  bucket: MonthlyReconciliationBucket
): {
  loggedInflowsPhp: number;
  loggedOutflowsPhp: number;
  matchingEntries: WeekendLedgerEntry[];
} {
  const matchingEntries = ledgerEntries.filter((entry) => {
    if (entry.status === 'voided') return false;
    const entryMonth = (entry.recordedAt || '').slice(0, 7);
    if (entryMonth !== monthKey) return false;
    return mapPaymentMethodToReconciliationBucket(entry.paymentMethod) === bucket;
  });

  const loggedInflowsPhp = matchingEntries
    .filter((e) => e.entryType === 'income')
    .reduce((sum, e) => sum + Math.max(0, Number(e.amount || 0)), 0);

  const loggedOutflowsPhp = matchingEntries
    .filter((e) => e.entryType === 'expense')
    .reduce((sum, e) => sum + Math.max(0, Number(e.amount || 0)), 0);

  return { loggedInflowsPhp, loggedOutflowsPhp, matchingEntries };
}

/**
 * Computes sanitized, zero-PII reservation fee & financial assistance counters
 * from Pillar 1 Weekend registrations to feed Finance's 1/4 Weekend Financial Pulse.
 */
export function computeWeekendFeeHandoffSummary(
  weekendId: string,
  registrations: WeekendRegistration[]
): WeekendFeeHandoffSummary {
  const active = registrations.filter((r) => r.status !== 'cancelled');
  let reservationPaidCount = 0;
  let reservationFeesCollectedPhp = 0;
  let assistanceFlaggedCount = 0;
  let unpaidCount = 0;

  for (const reg of active) {
    const isPriestOrReligious =
      reg.applicantType === 'priest' || reg.applicantType === 'religious';
    const standardFee = isPriestOrReligious
      ? PRIEST_RELIGIOUS_RESERVATION_FEE_PHP
      : DEFAULT_RESERVATION_FEE_PHP;

    if (reg.needsFinancialAssistance || reg.registrationFeeStatus === 'waived_sponsored') {
      assistanceFlaggedCount += 1;
    }

    if (reg.registrationFeeStatus === 'paid') {
      reservationPaidCount += 1;
      const recordedAmount = Math.max(0, Number(reg.amountPaid || 0));
      reservationFeesCollectedPhp += recordedAmount > 0 ? recordedAmount : standardFee;
    } else if (reg.registrationFeeStatus === 'partial') {
      const recordedAmount = Math.max(0, Number(reg.amountPaid || 0));
      reservationFeesCollectedPhp += recordedAmount;
      if (recordedAmount === 0) unpaidCount += 1;
    } else if (reg.registrationFeeStatus === 'unpaid') {
      unpaidCount += 1;
    }
  }

  return {
    weekendId,
    activeRegistrationsCount: active.length,
    reservationPaidCount,
    reservationFeesCollectedPhp,
    assistanceFlaggedCount,
    unpaidCount,
    updatedAt: new Date().toISOString(),
  };
}

export const PAYMENT_METHOD_OPTIONS: Array<{
  value: TreasuryTransactionPaymentMethod;
  label: string;
}> = [
  { value: 'cash', label: 'Cash' },
  { value: 'gcash', label: 'GCash' },
  { value: 'bank_transfer', label: 'Bank Transfer' },
  { value: 'check', label: 'Check' },
  { value: 'other', label: 'Other' },
];

export const PAYMENT_METHOD_LABELS: Record<TreasuryTransactionPaymentMethod, string> = {
  cash: 'Cash',
  gcash: 'GCash',
  bank_transfer: 'Bank Transfer',
  check: 'Check',
  other: 'Other',
};

export const TREASURY_CATEGORY_OPTIONS: Array<{
  value: TreasuryLedgerCategory;
  label: string;
  pillarKey: FinanceAnnualBudgetLine['pillarKey'];
}> = [
  { value: 'pillar_1_weekend', label: 'Pillar 1: Weekend', pillarKey: 'pillar_weekend' },
  {
    value: 'pillar_2_formation',
    label: 'Pillar 2: Formation / Deeper Weekend',
    pillarKey: 'pillar_teams',
  },
  { value: 'pillar_3_community', label: 'Pillar 3: Community', pillarKey: 'pillar_community' },
  {
    value: 'pillar_4_admin',
    label: 'Pillar 4: Admin / Transmission',
    pillarKey: 'pillar_structure',
  },
  { value: 'interdependence', label: 'Interdependence', pillarKey: 'pillar_structure' },
  { value: 'talk_12_sponsorship', label: 'Talk 12 / Sponsorship', pillarKey: 'pillar_weekend' },
  { value: 'approved_fundraising', label: 'Approved Fundraising', pillarKey: 'pillar_weekend' },
];

export const TREASURY_CATEGORY_LABELS: Record<TreasuryLedgerCategory, string> = {
  pillar_1_weekend: 'Pillar 1: Weekend',
  pillar_2_formation: 'Pillar 2: Formation / Deeper Weekend',
  pillar_3_community: 'Pillar 3: Community',
  pillar_4_admin: 'Pillar 4: Admin / Transmission',
  interdependence: 'Interdependence',
  talk_12_sponsorship: 'Talk 12 / Sponsorship',
  approved_fundraising: 'Approved Fundraising',
  candidate_fees: 'Candidate Fees (Pillar 1)',
  love_offering: 'Love Offering (Talk 12)',
  hotel_venue: 'Venue & Lodging (Pillar 1)',
  supplies: 'Weekend Supplies (Pillar 1)',
  liturgy: 'Liturgy & Mass (Pillar 1)',
  misc: 'General Stewardship',
};

export const WEEKEND_EXPENSE_RECEIPT_META: Array<{
  key: WeekendExpenseReceiptKey;
  code: string;
  label: string;
}> = [
  { key: 'A_lodging', code: 'A', label: 'Lodging & Board' },
  { key: 'B_supplies', code: 'B', label: 'Supplies & Paraphernalia' },
  { key: 'C_food', code: 'C', label: 'Food & Toiletries' },
  { key: 'D_stipend', code: 'D', label: 'Priest Stipend & Honoraria' },
  { key: 'E_conference', code: 'E', label: 'Conference Hall' },
  { key: 'F_aircon', code: 'F', label: 'Aircon Fees' },
  { key: 'G_other', code: 'G', label: 'Other Expenses' },
];

export function mapLedgerCategoryToBudgetPillar(
  category: TreasuryLedgerCategory
): FinanceAnnualBudgetLine['pillarKey'] {
  switch (category) {
    case 'pillar_2_formation':
      return 'pillar_teams';
    case 'pillar_3_community':
      return 'pillar_community';
    case 'pillar_4_admin':
    case 'interdependence':
      return 'pillar_structure';
    case 'pillar_1_weekend':
    case 'talk_12_sponsorship':
    case 'approved_fundraising':
    case 'candidate_fees':
    case 'love_offering':
    case 'hotel_venue':
    case 'supplies':
    case 'liturgy':
    case 'misc':
    default:
      return 'pillar_weekend';
  }
}

/**
 * Dynamically adds active manual outflow entries from the Diocesan Treasury Ledger
 * onto each Pillar's Annual Budget actuals (voided entries are excluded).
 */
export function computeDynamicBudgetLines(
  budgetLines: FinanceAnnualBudgetLine[],
  ledgerEntries: WeekendLedgerEntry[]
): Array<FinanceAnnualBudgetLine & { ledgerOutflowsDeltaPhp: number; effectiveSpentPhp: number }> {
  const deltaByPillar = new Map<FinanceAnnualBudgetLine['pillarKey'], number>();
  for (const entry of ledgerEntries) {
    if (entry.status === 'voided') continue;
    if (entry.entryType !== 'expense') continue;
    if (SEED_BASELINE_LEDGER_IDS.has(entry.id)) continue;
    const pillarKey = mapLedgerCategoryToBudgetPillar(entry.category);
    deltaByPillar.set(pillarKey, (deltaByPillar.get(pillarKey) ?? 0) + Math.max(0, entry.amount));
  }

  return budgetLines.map((line) => {
    const delta = deltaByPillar.get(line.pillarKey) ?? 0;
    return {
      ...line,
      ledgerOutflowsDeltaPhp: delta,
      effectiveSpentPhp: line.actualSpentPhp + delta,
    };
  });
}

/** Default per-couple / venue estimated cost basis when estimating upcoming Weekend needs (PHP). */
export const DEFAULT_WEEKEND_ESTIMATED_COST_PER_COUPLE_PHP = 8500;
export const DEFAULT_WEEKEND_FIXED_VENUE_OVERHEAD_PHP = 34000;
export const DEFAULT_RESERVATION_FEE_PHP = 2000;

export const SEED_FINANCE_ANNUAL_BUDGET: FinanceAnnualBudgetLine[] = [
  {
    id: 'fbg-p1-weekends',
    fiscalYear: 2026,
    pillarKey: 'pillar_weekend',
    pillarLabel: 'Pillar 1 · The Weekend',
    categoryLabel: 'Original Weekend Venues, Supplies & Subsidies',
    allocatedPhp: 280000,
    actualSpentPhp: 192400,
    notes: 'Covers 4 scheduled 2026 Original Weekends plus sponsorship reserve so no couple or priest is turned away.',
    updatedAt: '2026-08-20T09:00:00.000Z',
  },
  {
    id: 'fbg-p2-teams',
    fiscalYear: 2026,
    pillarKey: 'pillar_teams',
    pillarLabel: 'Pillar 2 · Teams & Formation',
    categoryLabel: 'Team Meetings, Workshopping & Deeper Weekend Share',
    allocatedPhp: 95000,
    actualSpentPhp: 54200,
    notes: 'Includes AO2019 talk materials, Team Enrichment hospitality, and DOP pro-rata Deeper Weekend share.',
    updatedAt: '2026-08-20T09:00:00.000Z',
  },
  {
    id: 'fbg-p3-community',
    fiscalYear: 2026,
    pillarKey: 'pillar_community',
    pillarLabel: 'Pillar 3 · Community Home',
    categoryLabel: 'Love Circle Materials, Reunions & Big Gatherings',
    allocatedPhp: 85000,
    actualSpentPhp: 48600,
    notes: 'World Marriage Day, World Priest Day, Pre-Salubong Enrichment, and 4th-Night Reunion fellowship.',
    updatedAt: '2026-08-20T09:00:00.000Z',
  },
  {
    id: 'fbg-p4-structure',
    fiscalYear: 2026,
    pillarKey: 'pillar_structure',
    pillarLabel: 'Pillar 4 · Structure & Governance',
    categoryLabel: 'Civil/Canonical Filings, NET Remittances & Archives',
    allocatedPhp: 60000,
    actualSpentPhp: 31500,
    notes: 'SEC non-stock filing, Chancery reporting, NET interdependence remittance, and safeguarding materials.',
    updatedAt: '2026-08-20T09:00:00.000Z',
  },
];

export const SEED_FINANCE_SPECIAL_FUNDING: FinanceSpecialFundingRecord[] = [
  {
    id: 'fsf-deeper-2026',
    kind: 'deeper_pro_rata',
    title: '2026 NCR South Joint Deeper Weekend (Pro-Rata Share)',
    partnerZonesOrSponsor: 'DOP · Las Piñas · Muntinlupa · Imus Zones (4 Zones)',
    proRataSharePercent: 35,
    targetOrSharePhp: 28000,
    receivedOrSettledPhp: 21000,
    status: 'active',
    approvedByZetOrBoard: true,
    referenceDate: '2026-09-12',
    notes: 'Cost-shared pro-rata by participating Pre-Team couples across partnering NCR South zones.',
    updatedAt: '2026-08-18T10:00:00.000Z',
  },
  {
    id: 'fsf-interdep-2026',
    kind: 'interdependence',
    title: 'WWME Philippines Interdependence Solidarity Remittance',
    partnerZonesOrSponsor: 'National Ecclesial Team (NET) · Mission Zone Support',
    targetOrSharePhp: 25000,
    receivedOrSettledPhp: 25000,
    status: 'settled',
    approvedByZetOrBoard: true,
    referenceDate: '2026-07-15',
    notes: 'Annual interdependence contribution supporting emerging mission zones and priest formation.',
    updatedAt: '2026-07-16T14:30:00.000Z',
  },
  {
    id: 'fsf-fundraise-2026',
    kind: 'zet_fundraising',
    title: '2026 Love in Action Stewardship Benefit',
    partnerZonesOrSponsor: 'ZET & Zone Board Approved · Love Circle Booklets',
    targetOrSharePhp: 75000,
    receivedOrSettledPhp: 58500,
    status: 'active',
    approvedByZetOrBoard: true,
    referenceDate: '2026-10-18',
    notes: 'Board-approved fundraising solely dedicated to Weekend sponsorships and venue deposits.',
    updatedAt: '2026-08-22T16:00:00.000Z',
  },
];

export const SEED_FINANCE_CHECKBOOK: FinanceCheckbookSummary = {
  bankAccountLabel: 'BPI Parañaque — WWME DOP Stewardship Account (Checking)',
  openingBankBalancePhp: 142500,
  lastReconciledDate: '2026-08-20',
  lastReconciledBy: 'Ramon & Cely Villanueva (Finance Couple)',
  outstandingChecksPhp: 8500,
  checkbookCustodian: 'Pillar 4 Finance Couple (Dual-Signatory with ZET Couple)',
};

export const SEED_FINANCE_TALK12_OFFERINGS: FinanceTalk12Offering[] = [
  {
    id: 't12-1',
    weekendId: 'wknd-oct-26',
    kind: 'named_sponsorship',
    donorLabel: 'St. Andrew Love Circle',
    amountPhp: 8500,
    fulfillmentDate: '2026-09-25',
    status: 'fulfilled',
    notes: 'Sponsored 1 candidate couple slot for the upcoming October Weekend.',
    recordedAt: '2026-08-19T11:20:00.000Z',
    updatedAt: '2026-08-19T11:20:00.000Z',
  },
  {
    id: 't12-2',
    weekendId: 'wknd-oct-26',
    kind: 'ongoing_pledge',
    donorLabel: 'BF Homes Renewal Circle',
    amountPhp: 12000,
    fulfillmentDate: '2026-10-05',
    status: 'pledged',
    notes: 'Talk 12 continuing love offering committed ahead of October Weekend venue balance.',
    recordedAt: '2026-08-21T09:10:00.000Z',
    updatedAt: '2026-08-21T09:10:00.000Z',
  },
  {
    id: 't12-3',
    kind: 'love_offering',
    donorLabel: 'Monthly Encountered Couples Sustaining Pool (Aug 2026)',
    amountPhp: 14500,
    fulfillmentDate: '2026-08-24',
    status: 'fulfilled',
    notes: 'Regular post-Weekend Talk 12 community love offerings collected at monthly gathering.',
    recordedAt: '2026-08-24T17:00:00.000Z',
    updatedAt: '2026-08-24T17:00:00.000Z',
  },
];

export const SEED_FINANCE_COMPLIANCE_FILINGS: FinanceComplianceFilingRecord[] = [
  {
    id: 'fcomp-zone-board',
    title: 'Annual Zone Financial Statement (FY 2025–2026)',
    authority: 'zone_board',
    authorityLabel: 'WWME DOP Zone Board',
    reportingChainStep: 'Zone Board',
    dueDate: '2026-09-30',
    status: 'preparing',
    notes: 'Collated from audited Weekend Financial Reports and Diocesan Treasury Ledger.',
    updatedAt: '2026-08-20T08:00:00.000Z',
  },
  {
    id: 'fcomp-net',
    title: 'WWME Philippines National Annual Financial & Interdependence Report',
    authority: 'national_net',
    authorityLabel: 'National Ecclesial Team (NET)',
    reportingChainStep: 'NET',
    dueDate: '2026-10-31',
    status: 'scheduled',
    notes: 'Submitted after Zone Board review for consolidation into Philippines national report.',
    updatedAt: '2026-08-20T08:00:00.000Z',
  },
  {
    id: 'fcomp-world',
    title: 'WWME Asian Secretariat / World Council Consolidated Roll-Up Input',
    authority: 'world_council',
    authorityLabel: 'Asian Secretariat · World Council Chain',
    reportingChainStep: 'World Council',
    dueDate: '2026-11-30',
    status: 'scheduled',
    notes: 'Flows via NET annual submission to Asian Secretariat and World Council.',
    updatedAt: '2026-08-20T08:00:00.000Z',
  },
  {
    id: 'fcomp-sec',
    title: 'Annual SEC Non-Stock General Information Sheet & Financial Filing',
    authority: 'civil_sec',
    authorityLabel: 'Securities & Exchange Commission (Civil)',
    reportingChainStep: 'Civil / Chancery',
    dueDate: '2026-05-31',
    status: 'current',
    notes: 'Filed and stamped for current fiscal cycle.',
    updatedAt: '2026-05-22T10:00:00.000Z',
  },
  {
    id: 'fcomp-chancery',
    title: 'Diocesan Commission on Family & Life Financial Stewardship Summary',
    authority: 'diocesan_chancery',
    authorityLabel: 'Diocese of Parañaque Chancery (Canonical)',
    reportingChainStep: 'Civil / Chancery',
    dueDate: '2026-09-15',
    status: 'preparing',
    notes: 'Prepared for annual Bishop liaison & canonical stewardship accountability.',
    updatedAt: '2026-08-18T11:00:00.000Z',
  },
];

export const SEED_FINANCE_TRANSMISSION_BUNDLE: FinanceTransmissionBundleItem[] = [
  {
    id: 'ftx-zone-report',
    label: 'Audited Zone Financial Report & Collated Weekend Take Archive',
    category: 'financial_report',
    completed: true,
    verifiedBy: 'Finance Couple',
    verifiedAt: '2026-08-20',
    notes: 'Includes all FY 2025–2026 Weekend Financial Summary Reports and annual budget actuals.',
  },
  {
    id: 'ftx-checkbook',
    label: 'Physical Checkbook, Unused Check Stubs & Latest Bank Reconciliation',
    category: 'checkbook',
    completed: true,
    verifiedBy: 'Finance Couple',
    verifiedAt: '2026-08-20',
    notes: 'Reconciled against BPI monthly statement with outstanding checks itemized.',
  },
  {
    id: 'ftx-signatories',
    label: 'Bank Signatory Board Resolution & Dual-Signatory Transition Letter',
    category: 'bank_signatories',
    completed: false,
    notes: 'Ready for ZET & incoming Finance Couple signing at Leadership Transmission.',
  },
  {
    id: 'ftx-audit-chain',
    label: 'Verified SHA-256 Audit Trail & PDC / Pledge Receivables Handover',
    category: 'audit_trail',
    completed: false,
    notes: 'Run final /api/audit/verify integrity check before handover to incoming Finance Couple.',
  },
];

export const SEED_MONTHLY_RECONCILIATIONS: MonthlyAccountReconciliation[] = [
  {
    id: 'mrec-2026-07-bank_checkbook',
    monthKey: '2026-07',
    bucket: 'bank_checkbook',
    openingBalancePhp: 138500,
    loggedInflowsPhp: 29000,
    loggedOutflowsPhp: 25000,
    expectedEndingBalancePhp: 142500,
    actualEndingBalancePhp: 142500,
    variancePhp: 0,
    note: 'Matched against July 2026 BPI checking statement (NET interdependence remittance cleared).',
    reconciledAt: '2026-08-03T10:15:00.000Z',
    reconciledByName: 'Ramon & Cely Villanueva',
    reconciledByRole: 'Pillar 4 Finance Couple',
  },
  {
    id: 'mrec-2026-07-gcash',
    monthKey: '2026-07',
    bucket: 'gcash',
    openingBalancePhp: 12000,
    loggedInflowsPhp: 18500,
    loggedOutflowsPhp: 14000,
    expectedEndingBalancePhp: 16500,
    actualEndingBalancePhp: 16500,
    variancePhp: 0,
    note: 'Verified against July 2026 GCash chapter wallet statement.',
    reconciledAt: '2026-08-03T10:25:00.000Z',
    reconciledByName: 'Ramon & Cely Villanueva',
    reconciledByRole: 'Pillar 4 Finance Couple',
  },
  {
    id: 'mrec-2026-07-cash_on_hand',
    monthKey: '2026-07',
    bucket: 'cash_on_hand',
    openingBalancePhp: 6500,
    loggedInflowsPhp: 8500,
    loggedOutflowsPhp: 5000,
    expectedEndingBalancePhp: 10000,
    actualEndingBalancePhp: 10000,
    variancePhp: 0,
    note: 'Physical cash envelope counted by Finance Couple.',
    reconciledAt: '2026-08-03T10:35:00.000Z',
    reconciledByName: 'Ramon & Cely Villanueva',
    reconciledByRole: 'Pillar 4 Finance Couple',
  },
];

export interface UpcomingWeekendFinancialPulse {
  weekend: WeekendBatch | null;
  candidateCount: number;
  reservationPaidCount: number;
  assistanceFlaggedCount: number;
  handoffSyncedAt: string | null;
  targetCapacity: number;
  estimatedTotalCostPhp: number;
  reservationFeesCollectedPhp: number;
  confirmedNamedGiftsPhp: number;
  confirmedAnonymousGiftsPhp: number;
  talk12FulfilledForWeekendPhp: number;
  manualLedgerInflowsPhp: number;
  manualLedgerOutflowsPhp: number;
  totalFundedPhp: number;
  shortfallOrSurplusPhp: number; // positive = funded surplus, negative = remaining need/shortfall
  remainingNeedPhp: number;
  sponsoredSlotsNeeded: number;
  sponsoredSlotsCovered: number;
  perCoupleCostPhp: number;
}

export interface ConcludedWeekendFinancialPulse {
  weekend: WeekendBatch | null;
  report: WeekendFinancialReport | null;
  totalWeekendTakePhp: number;
  totalExpensesPhp: number;
  cashPositionPhp: number;
  expectedReceivablesPhp: number; // uncleared PDCs + unfulfilled pledges
  netFinancialPositionPhp: number; // (a - b + c)
  unclearedPdcCount: number;
  unfulfilledPledgeCount: number;
  isAudited: boolean;
  auditStatusLabel: 'Audited ✓' | 'Pending Audit' | 'Revision Requested' | 'Draft';
  pendingAuditReportsCount: number;
}

/**
 * Computes Part A (Upcoming Weekend Position & Needs) and Part B (Just-Concluded Weekend Take & Audit Status)
 * for the Pillar 4 Finance "Weekend Financial Pulse" 1/4 Main Widget and /structure/finance/weekends.
 * Strictly honors ZET-only anonymous gift privacy and One-Way Pillar 1 -> Finance confidentiality.
 */
export function computeWeekendFinancialPulse(params: {
  weekends: WeekendBatch[];
  candidates: CandidateCouple[];
  reports: WeekendFinancialReport[];
  visibleNamedGifts: WeekendGift[];
  anonymousGiftSummaries: WeekendAnonymousGiftSummary[];
  talk12Offerings: FinanceTalk12Offering[];
  ledgerEntries?: WeekendLedgerEntry[];
  weekendFeeHandoffSummaries?: Record<string, WeekendFeeHandoffSummary>;
}): {
  upcoming: UpcomingWeekendFinancialPulse;
  concluded: ConcludedWeekendFinancialPulse;
} {
  const {
    weekends,
    candidates,
    reports,
    visibleNamedGifts,
    anonymousGiftSummaries,
    talk12Offerings,
    ledgerEntries = [],
    weekendFeeHandoffSummaries = {},
  } = params;

  const sortedAsc = [...weekends].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const upcomingWeekend =
    sortedAsc.find((w) => w.status === 'active' || w.status === 'planning') ??
    sortedAsc[sortedAsc.length - 1] ??
    null;

  // --- PART A: Upcoming Weekend Position & Needs ---
  const upcomingCandidates = upcomingWeekend
    ? candidates.filter((c) => c.weekendId === upcomingWeekend.id)
    : [];
  const pillar1Handoff = upcomingWeekend
    ? weekendFeeHandoffSummaries[upcomingWeekend.id] ?? null
    : null;

  const candidateCount = pillar1Handoff
    ? Math.max(pillar1Handoff.activeRegistrationsCount, upcomingCandidates.length)
    : upcomingCandidates.length;
  const targetCapacity = upcomingWeekend?.roomCount ?? 18;
  const activeCouplesForEstimate = Math.max(candidateCount, Math.min(targetCapacity, 12));
  const opFin = upcomingWeekend?.operationalFinance;
  const perCoupleCostPhp = opFin?.perCoupleRate || DEFAULT_WEEKEND_ESTIMATED_COST_PER_COUPLE_PHP;
  const overheadPhp = opFin
    ? (opFin.suppliesBudget || 0) +
      (opFin.paraphernaliaBudget || 0) +
      (opFin.marketingBudget || 0)
    : DEFAULT_WEEKEND_FIXED_VENUE_OVERHEAD_PHP;

  const linkedActiveManualEntries = upcomingWeekend
    ? ledgerEntries.filter(
        (e) =>
          e.weekendId === upcomingWeekend.id &&
          e.status !== 'voided' &&
          !SEED_BASELINE_LEDGER_IDS.has(e.id)
      )
    : [];

  const manualLedgerInflowsPhp = linkedActiveManualEntries
    .filter((e) => e.entryType === 'income')
    .reduce((sum, e) => sum + Math.max(0, e.amount), 0);

  const manualLedgerOutflowsPhp = linkedActiveManualEntries
    .filter((e) => e.entryType === 'expense')
    .reduce((sum, e) => sum + Math.max(0, e.amount), 0);

  const estimatedTotalCostPhp =
    overheadPhp + activeCouplesForEstimate * perCoupleCostPhp + manualLedgerOutflowsPhp;

  const candidatesReservationFeesPhp = upcomingCandidates.reduce((sum, c) => {
    const standardFee =
      c.applicantType === 'priest' || c.applicantType === 'religious'
        ? PRIEST_RELIGIOUS_RESERVATION_FEE_PHP
        : DEFAULT_RESERVATION_FEE_PHP;
    if (typeof c.amountPaid === 'number' && c.amountPaid > 0) return sum + c.amountPaid;
    if (c.regFeeStatus === 'paid') return sum + standardFee;
    if (c.regFeeStatus === 'partial') return sum + Math.round(standardFee / 2);
    return sum;
  }, 0);

  const candidatesPaidCount = upcomingCandidates.filter((c) => c.regFeeStatus === 'paid').length;
  const candidatesAssistanceCount = upcomingCandidates.filter(
    (c) => c.needsFinancialAssistance === true
  ).length;

  const reservationFeesCollectedPhp = pillar1Handoff
    ? pillar1Handoff.reservationFeesCollectedPhp
    : candidatesReservationFeesPhp;
  const reservationPaidCount = pillar1Handoff
    ? pillar1Handoff.reservationPaidCount
    : candidatesPaidCount;
  const assistanceFlaggedCount = pillar1Handoff
    ? pillar1Handoff.assistanceFlaggedCount
    : candidatesAssistanceCount;

  const confirmedNamedGiftsPhp = upcomingWeekend
    ? visibleNamedGifts
        .filter((g) => g.weekendId === upcomingWeekend.id && !g.isAnonymous && g.status === 'confirmed')
        .reduce((sum, g) => sum + (g.estimatedAmountPhp ?? 0), 0)
    : 0;

  const confirmedAnonymousGiftsPhp = upcomingWeekend
    ? anonymousGiftSummaries
        .filter((s) => s.weekendId === upcomingWeekend.id)
        .reduce((sum, s) => sum + (s.estimatedAmountPhp ?? 0), 0)
    : 0;

  const talk12FulfilledForWeekendPhp = upcomingWeekend
    ? talk12Offerings
        .filter((o) => o.weekendId === upcomingWeekend.id && o.status === 'fulfilled')
        .reduce((sum, o) => sum + o.amountPhp, 0)
    : 0;

  const totalFundedPhp =
    reservationFeesCollectedPhp +
    confirmedNamedGiftsPhp +
    confirmedAnonymousGiftsPhp +
    talk12FulfilledForWeekendPhp +
    manualLedgerInflowsPhp;

  const shortfallOrSurplusPhp = totalFundedPhp - estimatedTotalCostPhp;
  const remainingNeedPhp = Math.max(0, estimatedTotalCostPhp - totalFundedPhp);

  const pendingOrPartialCount = pillar1Handoff
    ? pillar1Handoff.unpaidCount
    : upcomingCandidates.filter(
        (c) => c.regFeeStatus === 'pending' || (c.regFeeStatus === 'partial' && (c.amountPaid ?? 0) === 0)
      ).length;
  const sponsoredSlotsCovered = Math.floor(
    (confirmedNamedGiftsPhp + confirmedAnonymousGiftsPhp + talk12FulfilledForWeekendPhp) /
      perCoupleCostPhp
  );
  const costBasedSlotsNeeded = Math.max(
    0,
    Math.max(pendingOrPartialCount, Math.ceil(remainingNeedPhp / perCoupleCostPhp)) -
      sponsoredSlotsCovered
  );
  // Explicit Pillar 1 financial assistance / sponsorship flags immediately raise Sponsored Slots Needed
  const assistanceUnmetSlots = Math.max(0, assistanceFlaggedCount - sponsoredSlotsCovered);
  const sponsoredSlotsNeeded = Math.max(
    costBasedSlotsNeeded,
    assistanceUnmetSlots,
    assistanceFlaggedCount > 0 && sponsoredSlotsCovered === 0 ? assistanceFlaggedCount : 0
  );

  // --- PART B: Just-Concluded Weekend Take & Audit Status ---
  const weekendById = new Map(weekends.map((w) => [w.id, w]));
  const reportsSorted = [...reports].sort((a, b) => {
    // Prioritize submitted_for_audit first if tied on recentness, else sort by weekend startDate desc
    const dateA = weekendById.get(a.weekendId)?.startDate ?? a.updatedAt;
    const dateB = weekendById.get(b.weekendId)?.startDate ?? b.updatedAt;
    return dateB.localeCompare(dateA);
  });

  const pendingAuditReports = reportsSorted.filter(
    (r) => r.status === 'submitted' || r.status === 'returned_for_revision'
  );
  // Pick the most recent report awaiting audit if one exists, otherwise the latest concluded/audited report
  const featuredReport = pendingAuditReports[0] ?? reportsSorted[0] ?? null;
  const concludedWeekend = featuredReport
    ? weekendById.get(featuredReport.weekendId) ?? null
    : [...weekends]
        .filter((w) => w.status === 'completed')
        .sort((a, b) => b.startDate.localeCompare(a.startDate))[0] ?? null;

  const totals = featuredReport ? computeWeekendFinancialTotals(featuredReport) : null;
  const unclearedPdcCount = featuredReport
    ? featuredReport.checks.filter((c) => c.isPostDated && !c.cleared).length
    : 0;
  const unfulfilledPledgeCount = featuredReport
    ? featuredReport.pledges.filter((p) => !p.isFulfilled).length
    : 0;
  const expectedReceivablesPhp = featuredReport
    ? featuredReport.checks
        .filter((c) => c.isPostDated && !c.cleared)
        .reduce((sum, c) => sum + c.amount, 0) +
      featuredReport.pledges
        .filter((p) => !p.isFulfilled)
        .reduce((sum, p) => sum + p.amount, 0)
    : 0;

  const isAudited = featuredReport?.status === 'audited_approved';
  const auditStatusLabel: ConcludedWeekendFinancialPulse['auditStatusLabel'] = !featuredReport
    ? 'Pending Audit'
    : featuredReport.status === 'audited_approved'
      ? 'Audited ✓'
      : featuredReport.status === 'returned_for_revision'
        ? 'Revision Requested'
        : featuredReport.status === 'submitted'
          ? 'Pending Audit'
          : 'Draft';

  return {
    upcoming: {
      weekend: upcomingWeekend,
      candidateCount,
      reservationPaidCount,
      assistanceFlaggedCount,
      handoffSyncedAt: pillar1Handoff?.updatedAt ?? null,
      targetCapacity,
      estimatedTotalCostPhp,
      reservationFeesCollectedPhp,
      confirmedNamedGiftsPhp,
      confirmedAnonymousGiftsPhp,
      talk12FulfilledForWeekendPhp,
      manualLedgerInflowsPhp,
      manualLedgerOutflowsPhp,
      totalFundedPhp,
      shortfallOrSurplusPhp,
      remainingNeedPhp,
      sponsoredSlotsNeeded,
      sponsoredSlotsCovered,
      perCoupleCostPhp,
    },
    concluded: {
      weekend: concludedWeekend,
      report: featuredReport,
      totalWeekendTakePhp: totals?.totalWeekendTake ?? 0,
      totalExpensesPhp: totals?.totalExpenses ?? 0,
      cashPositionPhp: totals?.cashPosition ?? 0,
      expectedReceivablesPhp,
      netFinancialPositionPhp: totals?.netFinancialPosition ?? 0,
      unclearedPdcCount,
      unfulfilledPledgeCount,
      isAudited,
      auditStatusLabel,
      pendingAuditReportsCount: pendingAuditReports.length,
    },
  };
}
