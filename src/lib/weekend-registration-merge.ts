import { sha256Hex } from '@/lib/audit-chain';
import { formatCoupleName } from '@/lib/formatters';
import { SEED_CANDIDATES } from '@/lib/seed-data';
import { getNextUpcomingWeekend } from '@/lib/utils';
import type { CandidateCouple, WeekendBatch, WeekendRegistration } from '@/types/communio';

const TOMBSTONE_HASH_PREFIX = 'tombkey:';
const TOMBSTONE_HASH_RE = /^tombkey:[a-f0-9]{64}$/;

export function hashTombstoneKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (!trimmed) return '';
  if (TOMBSTONE_HASH_RE.test(trimmed)) return trimmed;
  return `${TOMBSTONE_HASH_PREFIX}${sha256Hex(`wwme-dop-tombstone-v1|${trimmed}`)}`;
}

/**
 * Harvest cutoff: strictly after November 30, 2026 in Asia/Manila (UTC+8)
 * => >= 2026-12-01T00:00:00+08:00
 */
export const POST_NOV_30_2026_CUTOFF_ISO = '2026-12-01T00:00:00+08:00';
export const POST_NOV_30_2026_CUTOFF_MS = Date.parse(POST_NOV_30_2026_CUTOFF_ISO);

const LEGACY_UPCOMING_SEED_IDS = [
  'cand-feb27-1',
  'cand-feb27-2',
  'cand-feb27-3',
  'cand-feb27-4',
  'cand-feb27-5',
];

const SEED_CANDIDATE_ID_SET = new Set<string>([
  ...SEED_CANDIDATES.map((c) => c.id),
  ...LEGACY_UPCOMING_SEED_IDS,
]);

const CLERGY_PLACEHOLDER_WIFE_RE =
  /^(diocesan priest|religious priest|deacon|religious brother|religious sister|priest\s*\/\s*religious|priest|religious|clergy)$/i;

const CLERGY_HONORIFIC_RE =
  /\b(rev\.?\s*fr\.?|rev\.?\s*msgr\.?|rev\.?|fr\.?|father|msgr\.?|monsignor|dcn\.?|deacon|bro\.?|brother|sr\.?|sister)\b/gi;

const EMAIL_EXTRACT_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;

export interface HarvestedSheetRegistrationRow {
  id: string;
  submittedAt: string;
  consentGiven?: boolean;
  registeredBy: string;
  inviterOrSource?: string;
  preferredSchedule: string;
  scheduleYearMonth: string | null;
  applicantType: 'couple' | 'priest' | 'religious';
  anniversaryYear?: string;
  husbandName: string;
  husbandNickname?: string;
  wifeName?: string;
  wifeNickname?: string;
  cellphoneNumber?: string;
  messengerName?: string;
  city?: string;
  affiliation?: string;
  email?: string;
}

export function isSeedCandidate(cand: Pick<CandidateCouple, 'id' | 'source'>): boolean {
  return cand.source === 'seed' || SEED_CANDIDATE_ID_SET.has(cand.id);
}

function normalizeToken(value?: string | null): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[❤️♥❤&+]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function stripClergyHonorifics(name?: string | null): string {
  return normalizeToken((name ?? '').replace(CLERGY_HONORIFIC_RE, ' '));
}

export function extractEmailFromStrings(...values: Array<string | null | undefined>): string {
  for (const val of values) {
    if (!val) continue;
    const match = val.match(EMAIL_EXTRACT_RE);
    if (match?.[0]) return match[0].trim().toLowerCase();
  }
  return '';
}

export function isClergyCandidateLike(input: {
  applicantType?: string | null;
  wifeName?: string | null;
  husbandName?: string | null;
}): boolean {
  if (input.applicantType === 'priest' || input.applicantType === 'religious') {
    return true;
  }
  const cleanWife = (input.wifeName ?? '').trim();
  if (!cleanWife || CLERGY_PLACEHOLDER_WIFE_RE.test(cleanWife)) {
    return true;
  }
  return false;
}

/**
 * Generates normalized deduplication keys for both couples (formatted via `formatCoupleName`)
 * and single priests/religious (including honorific-insensitive clergy keys), scoped by `weekendId`.
 */
export function buildCandidateDedupeKeys(input: {
  id?: string;
  weekendId: string;
  applicantType?: 'couple' | 'priest' | 'religious';
  husbandName?: string;
  wifeName?: string;
  email?: string;
  contactNumber?: string;
  medicalMobilityNotes?: string;
}): string[] {
  const keys: string[] = [];
  const wkId = (input.weekendId ?? '').trim().toLowerCase();

  if (input.id?.trim()) {
    const rawId = input.id.trim();
    keys.push(`id:${rawId}`);
    const stripped = rawId.replace(/^reg-/, '');
    if (stripped !== rawId) keys.push(`id:${stripped}`);
  }

  const hName = (input.husbandName ?? '').trim();
  const wName = (input.wifeName ?? '').trim();
  const clergy = isClergyCandidateLike({
    applicantType: input.applicantType,
    husbandName: hName,
    wifeName: wName,
  });

  if (clergy) {
    const fullClergy = normalizeToken(hName);
    if (fullClergy) {
      keys.push(`clergy:${wkId}:${fullClergy}`);
    }
    const coreClergy = stripClergyHonorifics(hName);
    const hadHonorific = coreClergy !== fullClergy;
    if (coreClergy && (hadHonorific ? coreClergy.length >= 2 : coreClergy.length >= 5)) {
      keys.push(`clergy_core:${wkId}:${coreClergy}`);
    }
  } else {
    const formatted = formatCoupleName(hName, wName);
    const normFormatted = normalizeToken(formatted);
    if (normFormatted) {
      keys.push(`couple:${wkId}:${normFormatted}`);
    }
    const normH = normalizeToken(hName);
    const normW = normalizeToken(wName);
    if (normH && normW) {
      keys.push(`couple_pair:${wkId}:${normH}|${normW}`);
    }
  }

  const email = extractEmailFromStrings(
    input.email,
    input.contactNumber,
    input.medicalMobilityNotes
  );
  if (email) {
    keys.push(`email:${wkId}:${email}`);
  }

  return keys;
}

const WEEKEND_ID_MONTH_MAP: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function deriveScheduleYearMonth(
  weekendId?: string | null,
  explicitYearMonth?: string | null
): string {
  const explicit = (explicitYearMonth ?? '').trim();
  if (/^\d{4}-\d{2}$/.test(explicit)) return explicit;
  const wk = (weekendId ?? '').trim().toLowerCase();
  const wkMatch = wk.match(/wknd-([a-z]{3})-(\d{2})/);
  if (wkMatch) {
    const mm = WEEKEND_ID_MONTH_MAP[wkMatch[1]];
    if (mm) return `20${wkMatch[2]}-${mm}`;
  }
  return '';
}

function buildRawTombstoneKeys(input: {
  id?: string;
  weekendId: string;
  scheduleYearMonth?: string | null;
  applicantType?: 'couple' | 'priest' | 'religious';
  husbandName?: string;
  wifeName?: string;
}): string[] {
  const raw = buildCandidateDedupeKeys({
    id: input.id,
    weekendId: input.weekendId,
    applicantType: input.applicantType,
    husbandName: input.husbandName,
    wifeName: input.wifeName,
  }).filter((k) => !k.startsWith('email:'));

  const hName = (input.husbandName ?? '').trim();
  const wName = (input.wifeName ?? '').trim();
  const ym = deriveScheduleYearMonth(input.weekendId, input.scheduleYearMonth);
  const clergy = isClergyCandidateLike({
    applicantType: input.applicantType,
    husbandName: hName,
    wifeName: wName,
  });

  // Fallback keys for missing/drifted weekendId (e.g. Form responses 1 row with unparseable
  // preferredSchedule or after the upcoming Weekend advances). All keys are SHA-256 hashed below.
  if (clergy) {
    const fullClergy = normalizeToken(hName);
    const coreClergy = stripClergyHonorifics(hName);
    const hadHonorific = coreClergy !== fullClergy;
    if (fullClergy) {
      if (ym) raw.push(`clergy_ym:${ym}:${fullClergy}`);
      raw.push(`clergy_any:${fullClergy}`);
    }
    if (coreClergy && (hadHonorific ? coreClergy.length >= 2 : coreClergy.length >= 5)) {
      raw.push(`clergy_core_any:${coreClergy}`);
    }
  } else {
    const formatted = formatCoupleName(hName, wName);
    const normFormatted = normalizeToken(formatted);
    if (normFormatted) {
      if (ym) raw.push(`couple_ym:${ym}:${normFormatted}`);
      raw.push(`couple_any:${normFormatted}`);
    }
  }

  return raw;
}

/**
 * Generates strictly zero-PII hashed tombstone keys (`tombkey:<sha256>`) safe to store
 * in Cloud Firestore `/deletedRegistrationTombstones` (no plaintext names, emails, phones, or addresses).
 */
export function buildNonPiiTombstoneKeys(input: {
  id?: string;
  weekendId: string;
  scheduleYearMonth?: string | null;
  applicantType?: 'couple' | 'priest' | 'religious';
  husbandName?: string;
  wifeName?: string;
}): string[] {
  const raw = buildRawTombstoneKeys(input);
  return Array.from(
    new Set(raw.map((k) => hashTombstoneKey(k.slice(0, 200))).filter(Boolean))
  ).slice(0, 10);
}

/**
 * Returns true if any hashed tombstone key (or legacy unhashed key from pre-migration tombstones)
 * for a candidate/row matches the persisted tombstone set.
 */
export function matchesTombstone(
  input: {
    id?: string;
    weekendId: string;
    scheduleYearMonth?: string | null;
    applicantType?: 'couple' | 'priest' | 'religious';
    husbandName?: string;
    wifeName?: string;
  },
  tombstoneKeySet: ReadonlySet<string>
): boolean {
  if (tombstoneKeySet.size === 0) return false;
  const raw = buildRawTombstoneKeys(input);
  return raw.some((k) => {
    const trimmed = k.slice(0, 200);
    return tombstoneKeySet.has(hashTombstoneKey(trimmed)) || tombstoneKeySet.has(trimmed);
  });
}

/**
 * Parses Google Forms / Sheets Timestamp values into epoch milliseconds.
 * Handles US/Google Forms `M/D/YYYY H:mm:ss` (with optional AM/PM), ISO timestamps,
 * and `YYYY-MM-DD HH:mm:ss`, interpreting timezone-less values in Asia/Manila (+08:00).
 */
export function parseSheetTimestampMs(raw?: string | null): number | null {
  const value = (raw ?? '').trim();
  if (!value) return null;

  // 1. M/D/YYYY [H:mm[:ss] [AM|PM]] (Google Forms / portal format)
  const usMatch = value.match(
    /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?)?$/i
  );
  if (usMatch) {
    const month = Number(usMatch[1]);
    const day = Number(usMatch[2]);
    const year = Number(usMatch[3]);
    let hour = usMatch[4] ? Number(usMatch[4]) : 0;
    const minute = usMatch[5] ? Number(usMatch[5]) : 0;
    const second = usMatch[6] ? Number(usMatch[6]) : 0;
    const meridiem = usMatch[7]?.toUpperCase();
    if (meridiem === 'PM' && hour < 12) hour += 12;
    if (meridiem === 'AM' && hour === 12) hour = 0;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}+08:00`;
      const ms = Date.parse(iso);
      return Number.isNaN(ms) ? null : ms;
    }
  }

  // 2. YYYY-MM-DD or YYYY/MM/DD [HH:mm[:ss]] without explicit timezone -> Manila (+08:00)
  const ymdNoTzMatch = value.match(
    /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (ymdNoTzMatch) {
    const year = Number(ymdNoTzMatch[1]);
    const month = Number(ymdNoTzMatch[2]);
    const day = Number(ymdNoTzMatch[3]);
    const hour = ymdNoTzMatch[4] ? Number(ymdNoTzMatch[4]) : 0;
    const minute = ymdNoTzMatch[5] ? Number(ymdNoTzMatch[5]) : 0;
    const second = ymdNoTzMatch[6] ? Number(ymdNoTzMatch[6]) : 0;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}+08:00`;
      const ms = Date.parse(iso);
      return Number.isNaN(ms) ? null : ms;
    }
  }

  // 3. Explicit ISO string with timezone or named month date
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : parsed;
}

/**
 * Returns true strictly for registrations submitted after November 30, 2026
 * (>= 2026-12-01T00:00:00+08:00 Manila time).
 */
export function isAfterNov30_2026(rawTimestamp?: string | null): boolean {
  const ms = parseSheetTimestampMs(rawTimestamp);
  return ms !== null && ms >= POST_NOV_30_2026_CUTOFF_MS;
}

export function resolveWeekendIdForSheetRow(
  row: Pick<HarvestedSheetRegistrationRow, 'scheduleYearMonth' | 'preferredSchedule'>,
  weekends: WeekendBatch[],
  fallbackWeekend?: WeekendBatch | null
): string {
  const ym = row.scheduleYearMonth?.trim();
  if (ym) {
    const upcomingMatch = weekends.find(
      (w) => w.status !== 'completed' && w.startDate.startsWith(ym)
    );
    if (upcomingMatch) return upcomingMatch.id;

    const anyMatch = weekends.find((w) => w.startDate.startsWith(ym));
    if (anyMatch) return anyMatch.id;
  }

  const nextUpcoming = getNextUpcomingWeekend(weekends);
  return nextUpcoming?.id ?? fallbackWeekend?.id ?? weekends[0]?.id ?? 'wknd-feb-27';
}

export function mapPublicApplicationToCandidate(
  reg: WeekendRegistration
): CandidateCouple {
  const isClergy = reg.applicantType === 'priest' || reg.applicantType === 'religious';
  const email = extractEmailFromStrings(reg.email, reg.remarks);
  const contactParts = [
    reg.cellphoneNumber?.trim(),
    reg.messengerName?.trim() ? `Messenger: ${reg.messengerName.trim()}` : '',
    email,
  ].filter(Boolean);

  return {
    id: reg.id,
    weekendId: reg.weekendId,
    applicantType: reg.applicantType,
    husbandName: reg.husbandName.trim() || reg.registeredBy.trim() || 'Prospective Attendee',
    husbandNickname:
      reg.husbandNickname?.trim() ||
      reg.husbandName.trim().split(/\s+/)[0] ||
      'Participant',
    wifeName: isClergy ? '' : reg.wifeName.trim(),
    wifeNickname: isClergy
      ? ''
      : reg.wifeNickname?.trim() || reg.wifeName.trim().split(/\s+/)[0] || '',
    contactNumber: contactParts.join(' · '),
    homeParish: reg.homeParish?.trim() || '',
    weddingAnniversary: reg.anniversaryDate?.trim() || '',
    dietaryRestrictions: reg.dietaryRestrictions?.trim() || 'None',
    medicalMobilityNotes: reg.medicalMobilityNotes?.trim() || reg.remarks?.trim() || '',
    roomNumber: reg.roomAssignment?.trim() || 'TBD',
    regFeeStatus:
      reg.registrationFeeStatus === 'paid'
        ? 'paid'
        : reg.registrationFeeStatus === 'partial'
          ? 'partial'
          : 'pending',
    amountPaid: Number.isFinite(reg.amountPaid) ? reg.amountPaid : 0,
    needsFinancialAssistance: Boolean(reg.needsFinancialAssistance),
    palancaReceived: Boolean(reg.palancaReady),
    pipelineStage:
      reg.status === 'confirmed'
        ? 'confirmed'
        : reg.status === 'cancelled'
          ? 'cancelled'
          : reg.status === 'waitlisted'
            ? 'waitlisted'
            : 'inquired',
    sponsorCouple: reg.registeredBy?.trim() || '',
    loveLetterCount: 0,
    checkedIn: false,
    nametagIssued: false,
    roomKeyIssued: false,
    userProvidedPhone: Boolean(reg.cellphoneNumber?.trim()),
    userProvidedAddress: false,
    retainPhonePostWeekend: Boolean(reg.retainPhonePostWeekend),
    email: email || undefined,
    source: 'firestore_public_apply',
    submittedAt: reg.createdAt,
  };
}

export function mapWeekendRegistrationToCandidate(
  reg: WeekendRegistration
): CandidateCouple {
  return {
    ...mapPublicApplicationToCandidate(reg),
    source: 'firestore_weekend_reg',
  };
}

export function mapGoogleFormsRowToCandidate(
  row: HarvestedSheetRegistrationRow,
  weekendId: string
): CandidateCouple {
  const isClergy = row.applicantType === 'priest' || row.applicantType === 'religious';
  const email = extractEmailFromStrings(row.email);
  const contactParts = [
    row.cellphoneNumber?.trim(),
    row.messengerName?.trim() ? `Messenger: ${row.messengerName.trim()}` : '',
    email,
  ].filter(Boolean);

  const noteParts = [
    'Synced from Master Directory (Form responses 1)',
    row.preferredSchedule ? `Preferred: ${row.preferredSchedule}` : '',
    row.inviterOrSource ? `Source: ${row.inviterOrSource}` : '',
    row.affiliation ? `Org: ${row.affiliation}` : '',
  ].filter(Boolean);

  const hName = row.husbandName.trim() || row.registeredBy.trim() || 'Prospective Attendee';
  const wName = isClergy ? '' : (row.wifeName ?? '').trim();

  return {
    id: row.id,
    weekendId,
    applicantType: row.applicantType,
    husbandName: hName,
    husbandNickname: row.husbandNickname?.trim() || hName.split(/\s+/)[0] || 'Participant',
    wifeName: wName,
    wifeNickname: isClergy ? '' : row.wifeNickname?.trim() || wName.split(/\s+/)[0] || '',
    contactNumber: contactParts.join(' · '),
    homeParish: row.city?.trim() || '',
    weddingAnniversary: row.anniversaryYear?.trim() || '',
    dietaryRestrictions: 'None',
    medicalMobilityNotes: noteParts.join(' · '),
    roomNumber: 'TBD',
    regFeeStatus: 'pending',
    amountPaid: 0,
    palancaReceived: false,
    pipelineStage: 'inquired',
    sponsorCouple: row.inviterOrSource?.trim() || row.registeredBy?.trim() || '',
    loveLetterCount: 0,
    checkedIn: false,
    nametagIssued: false,
    roomKeyIssued: false,
    userProvidedPhone: Boolean(row.cellphoneNumber?.trim()),
    userProvidedAddress: false,
    retainPhonePostWeekend: false,
    email: email || undefined,
    source: 'google_sheets',
    submittedAt: row.submittedAt,
  };
}

export interface MergeLiveCandidatesResult {
  candidates: CandidateCouple[];
  addedCount: number;
  updatedCount: number;
  skippedDuplicates: number;
  skippedTombstones: number;
}

/**
 * Merges live Firestore `/weekends/{id}/registrations`, `/publicWeekendApplications`, or harvested Google Sheets rows into
 * `useCommunioStore.candidates`:
 * 1. Deduplicates both couples (`formatCoupleName`) and single priests/religious by id, normalized name + weekendId, or email + weekendId.
 * 2. Strips fake upcoming `SEED_CANDIDATES` whenever live data is present or `stripUpcomingSeeds` is true (preserving completed historical batches).
 * 3. Gives authoritative coordinator edits (`/weekends/{id}/registrations`, `source === 'firestore_weekend_reg'`) precedence over raw `/apply` snapshots.
 * 4. Skips any candidate matching persisted Firestore/Zustand tombstone keys so deleted test/cancelled entries never reappear.
 */
export function mergeLiveCandidatesIntoStore(
  existingCandidates: CandidateCouple[],
  incomingLive: CandidateCouple[],
  weekends: WeekendBatch[],
  options?: {
    /** When true, remove fake upcoming SEED_CANDIDATES even if incomingLive is currently empty (e.g., live Firestore listener confirmed live mode). */
    stripUpcomingSeeds?: boolean;
    /** Persisted tombstone keys (`tombkey:...` or legacy keys) to suppress from re-import. */
    tombstoneKeys?: Iterable<string>;
    /** When true, incoming rows represent authoritative coordinator records (`/weekends/{id}/registrations`) that override raw `/apply` fields. */
    authoritative?: boolean;
  }
): MergeLiveCandidatesResult {
  const tombstoneSet = new Set<string>(options?.tombstoneKeys ?? []);
  const completedWeekendIds = new Set(
    weekends.filter((w) => w.status === 'completed').map((w) => w.id)
  );
  const shouldStripUpcomingSeeds =
    Boolean(options?.stripUpcomingSeeds) ||
    incomingLive.length > 0 ||
    existingCandidates.some(
      (c) =>
        !isSeedCandidate(c) &&
        !completedWeekendIds.has(c.weekendId) &&
        (c.source === 'firestore_public_apply' ||
          c.source === 'firestore_weekend_reg' ||
          c.source === 'google_sheets')
    );

  // Start with existing candidates, dropping fake upcoming seed rows once live data is present
  // and filtering out any candidate matching a persisted tombstone
  const baseList: CandidateCouple[] = existingCandidates.filter((c) => {
    if (matchesTombstone(c, tombstoneSet)) return false;
    if (!shouldStripUpcomingSeeds) return true;
    if (!isSeedCandidate(c)) return true;
    // Retain historical completed-batch seeds (e.g. Aug '26) so past-weekend archive views stay intact
    return completedWeekendIds.has(c.weekendId);
  });

  // Deduplicate the baseList itself first so any pre-existing duplicate disappears cleanly
  const result: CandidateCouple[] = [];
  const keyToIndex = new Map<string, number>();

  const registerKeys = (cand: CandidateCouple, idx: number) => {
    for (const k of buildCandidateDedupeKeys(cand)) {
      if (!keyToIndex.has(k)) {
        keyToIndex.set(k, idx);
      }
    }
  };

  for (const existing of baseList) {
    const keys = buildCandidateDedupeKeys(existing);
    const matchIdx = keys.map((k) => keyToIndex.get(k)).find((i) => i !== undefined);
    if (matchIdx === undefined) {
      const idx = result.length;
      result.push(existing);
      registerKeys(existing, idx);
    }
  }

  let addedCount = 0;
  let updatedCount = 0;
  let skippedDuplicates = 0;
  let skippedTombstones = 0;

  for (const incoming of incomingLive) {
    if (matchesTombstone(incoming, tombstoneSet)) {
      skippedTombstones++;
      continue;
    }

    const incomingKeys = buildCandidateDedupeKeys(incoming);
    const matchIdx = incomingKeys.map((k) => keyToIndex.get(k)).find((i) => i !== undefined);

    if (matchIdx === undefined) {
      const idx = result.length;
      result.push(incoming);
      registerKeys(incoming, idx);
      addedCount++;
      continue;
    }

    const existing = result[matchIdx];
    const isIncomingAuthoritative =
      Boolean(options?.authoritative) || incoming.source === 'firestore_weekend_reg';

    if (isIncomingAuthoritative) {
      // Authoritative coordinator edits from /weekends/{id}/registrations take precedence
      const isClergy =
        incoming.applicantType === 'priest' || incoming.applicantType === 'religious';
      const merged: CandidateCouple = {
        ...existing,
        id: incoming.id,
        weekendId: incoming.weekendId || existing.weekendId,
        applicantType: incoming.applicantType ?? existing.applicantType,
        husbandName: incoming.husbandName || existing.husbandName,
        husbandNickname: incoming.husbandNickname || existing.husbandNickname,
        wifeName: isClergy ? '' : incoming.wifeName || existing.wifeName,
        wifeNickname: isClergy ? '' : incoming.wifeNickname || existing.wifeNickname,
        contactNumber: incoming.contactNumber || existing.contactNumber,
        homeParish: incoming.homeParish || existing.homeParish,
        weddingAnniversary: incoming.weddingAnniversary || existing.weddingAnniversary,
        dietaryRestrictions: incoming.dietaryRestrictions || existing.dietaryRestrictions,
        medicalMobilityNotes: incoming.medicalMobilityNotes || existing.medicalMobilityNotes,
        roomNumber:
          incoming.roomNumber && incoming.roomNumber !== 'TBD'
            ? incoming.roomNumber
            : existing.roomNumber || 'TBD',
        regFeeStatus: incoming.regFeeStatus,
        amountPaid: incoming.amountPaid,
        needsFinancialAssistance: Boolean(incoming.needsFinancialAssistance),
        palancaReceived: Boolean(incoming.palancaReceived),
        pipelineStage: incoming.pipelineStage,
        sponsorCouple: incoming.sponsorCouple || existing.sponsorCouple,
        retainPhonePostWeekend: Boolean(incoming.retainPhonePostWeekend),
        email: incoming.email || existing.email,
        submittedAt: incoming.submittedAt || existing.submittedAt,
        source: 'firestore_weekend_reg',
      };
      result[matchIdx] = merged;
      registerKeys(merged, matchIdx);
      updatedCount++;
    } else if (
      incoming.source === 'firestore_public_apply' &&
      existing.source !== 'firestore_public_apply' &&
      existing.source !== 'firestore_weekend_reg'
    ) {
      const merged: CandidateCouple = {
        ...existing,
        id: incoming.id,
        applicantType: incoming.applicantType ?? existing.applicantType,
        husbandName: incoming.husbandName || existing.husbandName,
        husbandNickname: incoming.husbandNickname || existing.husbandNickname,
        wifeName:
          incoming.applicantType === 'priest' || incoming.applicantType === 'religious'
            ? ''
            : incoming.wifeName || existing.wifeName,
        wifeNickname:
          incoming.applicantType === 'priest' || incoming.applicantType === 'religious'
            ? ''
            : incoming.wifeNickname || existing.wifeNickname,
        contactNumber: incoming.contactNumber || existing.contactNumber,
        homeParish: existing.homeParish || incoming.homeParish,
        weddingAnniversary: existing.weddingAnniversary || incoming.weddingAnniversary,
        dietaryRestrictions:
          existing.dietaryRestrictions && existing.dietaryRestrictions !== 'None'
            ? existing.dietaryRestrictions
            : incoming.dietaryRestrictions,
        medicalMobilityNotes: existing.medicalMobilityNotes || incoming.medicalMobilityNotes,
        email: incoming.email || existing.email,
        submittedAt: incoming.submittedAt || existing.submittedAt,
        source: 'firestore_public_apply',
      };
      result[matchIdx] = merged;
      registerKeys(merged, matchIdx);
      updatedCount++;
    } else if (
      incoming.source === 'firestore_public_apply' &&
      (existing.source === 'firestore_public_apply' || existing.source === 'firestore_weekend_reg')
    ) {
      // Refresh non-coordinator intake metadata (email/contact/submittedAt) without clobbering coordinator edits
      const refreshed: CandidateCouple = {
        ...existing,
        email: existing.email || incoming.email,
        contactNumber: existing.contactNumber || incoming.contactNumber,
        submittedAt: existing.submittedAt || incoming.submittedAt,
      };
      result[matchIdx] = refreshed;
      skippedDuplicates++;
    } else {
      skippedDuplicates++;
    }
  }

  // Sort newest live registrations first within upcoming rosters while keeping stable ordering
  result.sort((a, b) => {
    const aLive =
      a.source === 'firestore_weekend_reg' ||
      a.source === 'firestore_public_apply' ||
      a.source === 'google_sheets'
        ? 1
        : 0;
    const bLive =
      b.source === 'firestore_weekend_reg' ||
      b.source === 'firestore_public_apply' ||
      b.source === 'google_sheets'
        ? 1
        : 0;
    if (aLive !== bLive) return bLive - aLive;
    const aMs = parseSheetTimestampMs(a.submittedAt) ?? 0;
    const bMs = parseSheetTimestampMs(b.submittedAt) ?? 0;
    if (aMs !== bMs) return bMs - aMs;
    return 0;
  });

  return { candidates: result, addedCount, updatedCount, skippedDuplicates, skippedTombstones };
}
