import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { formatCoupleName as formatCoupleNameShared } from '@/lib/formatters';

export const formatCoupleName = formatCoupleNameShared;

function normalizeFuzzy(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function isSubsequence(needle: string, haystack: string): boolean {
  let i = 0;
  for (let j = 0; j < haystack.length && i < needle.length; j++) {
    if (haystack[j] === needle[i]) i++;
  }
  return i === needle.length;
}

/**
 * Typo-tolerant fuzzy search matcher for Weekend names, couple names,
 * presenting teams, and presenting priests.
 */
export function fuzzyMatch(haystack: string, query: string): boolean {
  const normQuery = normalizeFuzzy(query);
  if (!normQuery) return true;
  const normHaystack = normalizeFuzzy(haystack);
  if (!normHaystack) return false;
  if (normHaystack.includes(normQuery)) return true;

  const haystackWords = normHaystack.split(' ');
  const queryTokens = normQuery.split(' ');

  return queryTokens.every((token) => {
    if (normHaystack.includes(token)) return true;
    const maxDist = token.length >= 6 ? 2 : token.length >= 4 ? 1 : 0;
    return haystackWords.some((word) => {
      if (word.startsWith(token) || word.includes(token)) return true;
      if (maxDist > 0 && Math.abs(word.length - token.length) <= maxDist) {
        if (levenshtein(word, token) <= maxDist) return true;
      }
      if (maxDist > 0 && word.length > token.length) {
        if (levenshtein(word.slice(0, token.length), token) <= 1) return true;
      }
      if (token.length >= 3 && word.length >= token.length && isSubsequence(token, word)) {
        return true;
      }
      return false;
    });
  });
}

export function formatPHP(amount: number): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

const MONTH_ABBR = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const MONTH_TITLE = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatWeekendName(startDateStr: string): string {
  const trimmed = (startDateStr ?? '').trim();
  if (!trimmed) return 'WWME DOP Weekend';

  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})(?:-\d{1,2})?/);
  if (isoMatch) {
    const yy = isoMatch[1].slice(-2);
    const monthIdx = Math.max(0, Math.min(11, Number(isoMatch[2]) - 1));
    return `WWME DOP ${MONTH_ABBR[monthIdx]} '${yy}`;
  }

  const monthWordMatch = trimmed.match(
    /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*[\s.-]+(\d{2,4})(.*)$/i
  );
  if (monthWordMatch) {
    const token = monthWordMatch[1].slice(0, 3).toUpperCase();
    const monthIdx = MONTH_ABBR.indexOf(token);
    if (monthIdx >= 0) {
      const yy = monthWordMatch[2].slice(-2);
      const suffix = monthWordMatch[3].trim();
      return `WWME DOP ${MONTH_ABBR[monthIdx]} '${yy}${suffix ? ` ${suffix}` : ''}`;
    }
  }

  return trimmed;
}

export function formatWeekendTitleName(startDateStr: string): string {
  const [yearStr = '2027', monthStr = '02'] = startDateStr.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  const yy = yearStr.slice(-2);
  return `WWME DOP ${MONTH_TITLE[monthIdx]} '${yy}`;
}

export function formatWeekendDateRange(startDateStr: string, endDateStr?: string): string {
  const startMatch = (startDateStr ?? '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!startMatch) {
    return endDateStr ? `${startDateStr} to ${endDateStr}` : startDateStr;
  }
  const sYear = Number(startMatch[1]);
  const sMonth = Math.max(0, Math.min(11, Number(startMatch[2]) - 1));
  const sDay = Number(startMatch[3]);

  const endMatch = (endDateStr ?? '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!endMatch) {
    return `${MONTH_TITLE[sMonth]} ${sDay}, ${sYear}`;
  }
  const eYear = Number(endMatch[1]);
  const eMonth = Math.max(0, Math.min(11, Number(endMatch[2]) - 1));
  const eDay = Number(endMatch[3]);

  if (sYear === eYear && sMonth === eMonth) {
    return `${MONTH_TITLE[sMonth]} ${sDay}–${eDay}, ${sYear}`;
  }
  if (sYear === eYear) {
    return `${MONTH_TITLE[sMonth]} ${sDay} – ${MONTH_TITLE[eMonth]} ${eDay}, ${sYear}`;
  }
  return `${MONTH_TITLE[sMonth]} ${sDay}, ${sYear} – ${MONTH_TITLE[eMonth]} ${eDay}, ${eYear}`;
}

function getManilaCalendarParts(now: Date = new Date()): { year: number; month: number; day: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const year = Number(parts.find((p) => p.type === 'year')?.value);
    const month = Number(parts.find((p) => p.type === 'month')?.value);
    const day = Number(parts.find((p) => p.type === 'day')?.value);
    if (Number.isFinite(year) && Number.isFinite(month) && Number.isFinite(day)) {
      return { year, month, day };
    }
  } catch {
    // Fallback to UTC+8 offset if Intl timezone data is unavailable
  }
  const dt = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return {
    year: dt.getUTCFullYear(),
    month: dt.getUTCMonth() + 1,
    day: dt.getUTCDate(),
  };
}

export function getDaysUntilWeekend(startDateStr: string, now: Date = new Date()): number {
  const [y, m, d] = startDateStr.split('-').map(Number);
  const targetUtc = Date.UTC(y || 2026, (m || 1) - 1, d || 1);
  const { year, month, day } = getManilaCalendarParts(now);
  const todayUtc = Date.UTC(year, month - 1, day);
  const diffMs = targetUtc - todayUtc;
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function getNextUpcomingWeekend<T extends { startDate: string; status: string }>(
  weekends: T[],
  now: Date = new Date()
): T | undefined {
  const { year, month, day } = getManilaCalendarParts(now);
  const todayUtc = Date.UTC(year, month - 1, day);
  const upcoming = weekends
    .filter((w) => {
      if (w.status === 'completed') return false;
      const [y, m, d] = w.startDate.split('-').map(Number);
      const startUtc = Date.UTC(y || 2026, (m || 1) - 1, d || 1);
      return startUtc >= todayUtc;
    })
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return upcoming[0] ?? weekends.find((w) => w.status !== 'completed');
}

export function getWeddingMilestone(
  weddingDateStr: string,
  referenceDateStr = '2026-11-26'
): {
  years: number;
  milestone: 'Silver (25th)' | 'Ruby (40th)' | 'Golden (50th)' | null;
} {
  const [wYear, wMonth, wDay] = weddingDateStr.split('-').map(Number);
  const [rYear, rMonth, rDay] = referenceDateStr.split('-').map(Number);
  let years = rYear - wYear;
  if (rMonth < wMonth || (rMonth === wMonth && rDay < wDay)) {
    years -= 1;
  }
  const upcomingYears = years + 1;
  // Flag if currently in or entering Silver 25th, Ruby 40th, or Golden 50th year
  if (years === 25 || upcomingYears === 25) return { years, milestone: 'Silver (25th)' };
  if (years === 40 || upcomingYears === 40) return { years, milestone: 'Ruby (40th)' };
  if (years === 50 || upcomingYears === 50) return { years, milestone: 'Golden (50th)' };
  return { years, milestone: null };
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | boolean)[][]) {
  const escapeCell = (val: string | number | boolean) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Client-side AES-GCM encryption helper for Safeguarding confidential intake logs.
 */
export async function encryptConfidentialPayload(plaintext: string): Promise<{
  ciphertext: string;
  iv: string;
}> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return {
      ciphertext: btoa(unescape(encodeURIComponent(plaintext))),
      iv: 'fallback-iv',
    };
  }
  const enc = new TextEncoder();
  const key = await window.crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
  const ivBytes = window.crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await window.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ivBytes },
    key,
    enc.encode(plaintext)
  );
  const toBase64 = (buf: ArrayBuffer | Uint8Array) =>
    btoa(String.fromCharCode(...new Uint8Array(buf instanceof Uint8Array ? buf : new Uint8Array(buf))));

  return {
    ciphertext: toBase64(encrypted),
    iv: toBase64(ivBytes),
  };
}

/**
 * Formats a couple's display name without assuming both spouses share the husband's surname.
 * - Same surname: "Jonathan❤️Eden Catalla"
 * - Different surnames: "Jonathan Catalla ❤️ Eden Reyes"
 * - Only one surname provided: "Jonathan Catalla ❤️ Eden" or "Jonathan ❤️ Eden Reyes"
 * - Neither surname provided: "Jonathan❤️Eden"
 */
export function formatCoupleDisplayName(input: {
  husbandNickname?: string;
  husbandFirstName?: string;
  husbandLastName?: string;
  wifeNickname?: string;
  wifeFirstName?: string;
  wifeLastName?: string;
}): string {
  const hName = (input.husbandNickname || input.husbandFirstName || 'Husband').trim();
  const wName = (input.wifeNickname || input.wifeFirstName || 'Wife').trim();
  const hLast = (input.husbandLastName || '').trim();
  const wLast = (input.wifeLastName || '').trim();

  if (hLast && wLast) {
    if (hLast.toLowerCase() === wLast.toLowerCase()) {
      return `${hName} ❤️ ${wName} ${hLast}`;
    }
    return `${hName} ${hLast} ❤️ ${wName} ${wLast}`;
  }
  if (hLast && !wLast) {
    return `${hName} ${hLast} ❤️ ${wName}`;
  }
  if (!hLast && wLast) {
    return `${hName} ❤️ ${wName} ${wLast}`;
  }
  return `${hName} ❤️ ${wName}`;
}

/**
 * Canonical WWME Widow/Widower display name standard:
 * - Surviving Wife: "Nena of †Pol Santos"
 * - Surviving Husband: "Pol of †Nena Santos"
 */
export function formatWidowedDisplayName(input: {
  deceasedPartner: 'husband' | 'wife';
  husbandNickname?: string;
  husbandFirstName?: string;
  husbandLastName?: string;
  wifeNickname?: string;
  wifeFirstName?: string;
  wifeLastName?: string;
}): string {
  const hName = (input.husbandNickname || input.husbandFirstName || 'Husband').trim();
  const wName = (input.wifeNickname || input.wifeFirstName || 'Wife').trim();
  const surname = (input.husbandLastName || input.wifeLastName || '').trim();
  const base =
    input.deceasedPartner === 'husband'
      ? `${wName} of †${hName}`
      : `${hName} of †${wName}`;
  return surname ? `${base} ${surname}` : base;
}

/**
 * Returns the canonical directory display name for any CommunityProfile,
 * automatically enforcing "[Surviving] of †[Deceased]" for widowed entries.
 */
export function formatProfileDirectoryName(profile: {
  displayName: string;
  maritalStatus?: 'active_married' | 'widowed' | 'separated';
  deceasedPartner?: 'none' | 'husband' | 'wife';
  husbandNickname?: string;
  husbandFirstName?: string;
  husbandLastName?: string;
  wifeNickname?: string;
  wifeFirstName?: string;
  wifeLastName?: string;
}): string {
  if (
    profile.maritalStatus === 'widowed' &&
    (profile.deceasedPartner === 'husband' || profile.deceasedPartner === 'wife')
  ) {
    return formatWidowedDisplayName({
      deceasedPartner: profile.deceasedPartner,
      husbandNickname: profile.husbandNickname,
      husbandFirstName: profile.husbandFirstName,
      husbandLastName: profile.husbandLastName,
      wifeNickname: profile.wifeNickname,
      wifeFirstName: profile.wifeFirstName,
      wifeLastName: profile.wifeLastName,
    });
  }
  return formatCoupleNameShared(profile.displayName);
}

/**
 * Formats large-print nametag lines for community assemblies & Salubong:
 * - Widowed: primary = "NENA", secondary = "of †Pol"
 * - Standard: primary = displayName, secondary = ""
 */
export function formatNametagLines(profile: {
  displayName: string;
  maritalStatus?: 'active_married' | 'widowed' | 'separated';
  deceasedPartner?: 'none' | 'husband' | 'wife';
  husbandNickname?: string;
  husbandFirstName?: string;
  wifeNickname?: string;
  wifeFirstName?: string;
}): { primary: string; secondary: string } {
  if (
    profile.maritalStatus === 'widowed' &&
    (profile.deceasedPartner === 'husband' || profile.deceasedPartner === 'wife')
  ) {
    const hName = (profile.husbandNickname || profile.husbandFirstName || 'Husband').trim();
    const wName = (profile.wifeNickname || profile.wifeFirstName || 'Wife').trim();
    return profile.deceasedPartner === 'husband'
      ? { primary: wName.toUpperCase(), secondary: `of †${hName}` }
      : { primary: hName.toUpperCase(), secondary: `of †${wName}` };
  }
  return { primary: profile.displayName, secondary: '' };
}

/**
 * Formats a priest or religious display name with optional surname and congregation/order.
 */
export function formatClergyDisplayName(input: {
  religiousTitle?: string;
  clergyFirstName?: string;
  clergyLastName?: string;
  religiousOrder?: string;
  fallback?: string;
}): string {
  const title = (input.religiousTitle || '').trim();
  const first = (input.clergyFirstName || '').trim();
  const last = (input.clergyLastName || '').trim();
  const order = (input.religiousOrder || '').trim();

  const nameParts = [title, first, last].filter(Boolean);
  if (nameParts.length === 0) {
    return (input.fallback || 'Clergy / Religious').trim();
  }
  const base = nameParts.join(' ');
  return order ? `${base}, ${order}` : base;
}

const FUZZY_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const FUZZY_MONTH_LOOKUP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Parses fuzzy/partial celebration dates (birthdays, wedding anniversaries, ordination/vows):
 * - Full date: "1998-06-14", "June 14, 1998", "06/14/1998"
 * - Month & Day: "June 14", "Jun 14", "14 June", "06-14", "06/14"
 * - Month & Year: "June 1998", "Jun 1998", "1998-06", "06/1998"
 * - Year only: "1998"
 * Never rejects custom human-readable text.
 */
export function describeFuzzyDate(raw?: string): {
  recognized: boolean;
  label: string;
  kind: 'empty' | 'full' | 'month_day' | 'month_year' | 'year' | 'custom';
} {
  const value = (raw || '').trim();
  if (!value) return { recognized: false, label: '', kind: 'empty' };

  // 1. ISO Full: YYYY-MM-DD
  const isoFull = value.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (isoFull) {
    const [, y, mStr, dStr] = isoFull;
    const m = Number(mStr) - 1;
    const d = Number(dStr);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d}, ${y} (Full date — Greeting ready)`,
        kind: 'full',
      };
    }
  }

  // 2. US/PH Numeric Full: MM/DD/YYYY or MM-DD-YYYY
  const numFull = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (numFull) {
    const [, mStr, dStr, y] = numFull;
    const m = Number(mStr) - 1;
    const d = Number(dStr);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d}, ${y} (Full date — Greeting ready)`,
        kind: 'full',
      };
    }
  }

  // 3. ISO Month-Year: YYYY-MM or MM/YYYY
  const isoMY = value.match(/^(\d{4})[-/](\d{1,2})$/);
  if (isoMY) {
    const [, y, mStr] = isoMY;
    const m = Number(mStr) - 1;
    if (m >= 0 && m <= 11) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${y} (Month & Year)`,
        kind: 'month_year',
      };
    }
  }
  const slashMY = value.match(/^(\d{1,2})[-/](\d{4})$/);
  if (slashMY) {
    const [, mStr, y] = slashMY;
    const m = Number(mStr) - 1;
    if (m >= 0 && m <= 11) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${y} (Month & Year)`,
        kind: 'month_year',
      };
    }
  }

  // 4. Numeric Month-Day: MM-DD or MM/DD
  const numMD = value.match(/^(\d{1,2})[-/](\d{1,2})$/);
  if (numMD) {
    const [, mStr, dStr] = numMD;
    const m = Number(mStr) - 1;
    const d = Number(dStr);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d} (Month & Day — Greeting ready)`,
        kind: 'month_day',
      };
    }
  }

  // 5. Text Month + Day + Year: "June 14, 1998" or "14 June 1998"
  const mdyText = value.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?(?:,|\s)+(\d{4})$/i);
  if (mdyText) {
    const m = FUZZY_MONTH_LOOKUP[mdyText[1].toLowerCase()];
    const d = Number(mdyText[2]);
    if (m !== undefined && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d}, ${mdyText[3]} (Full date — Greeting ready)`,
        kind: 'full',
      };
    }
  }
  const dmyText = value.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?(?:,|\s)+(\d{4})$/i);
  if (dmyText) {
    const m = FUZZY_MONTH_LOOKUP[dmyText[2].toLowerCase()];
    const d = Number(dmyText[1]);
    if (m !== undefined && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d}, ${dmyText[3]} (Full date — Greeting ready)`,
        kind: 'full',
      };
    }
  }

  // 6. Text Month + Year: "June 1998" or "Jun 1998"
  const myText = value.match(/^([A-Za-z]+)\.?(?:,|\s)+(\d{4})$/i);
  if (myText) {
    const m = FUZZY_MONTH_LOOKUP[myText[1].toLowerCase()];
    if (m !== undefined) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${myText[2]} (Month & Year)`,
        kind: 'month_year',
      };
    }
  }

  // 7. Text Month + Day: "June 14" or "14 June"
  const mdText = value.match(/^([A-Za-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?$/i);
  if (mdText) {
    const m = FUZZY_MONTH_LOOKUP[mdText[1].toLowerCase()];
    const d = Number(mdText[2]);
    if (m !== undefined && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d} (Month & Day — Greeting ready)`,
        kind: 'month_day',
      };
    }
  }
  const dmText = value.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+)\.?$/i);
  if (dmText) {
    const m = FUZZY_MONTH_LOOKUP[dmText[2].toLowerCase()];
    const d = Number(dmText[1]);
    if (m !== undefined && d >= 1 && d <= 31) {
      return {
        recognized: true,
        label: `${FUZZY_MONTH_NAMES[m]} ${d} (Month & Day — Greeting ready)`,
        kind: 'month_day',
      };
    }
  }

  // 8. Year only: "1998"
  if (/^\d{4}$/.test(value)) {
    return {
      recognized: true,
      label: `${value} (Year only)`,
      kind: 'year',
    };
  }

  // 9. Any other fuzzy/partial entry is accepted as-is
  return {
    recognized: true,
    label: `Saved as "${value}" (flexible date)`,
    kind: 'custom',
  };
}

/**
 * Normalizes a couple or priest/religious display name for resilient matching
 * across Community Profiles, Weekend Teams, and Weekend Rosters.
 */
export function normalizeMemberNameKey(raw?: string): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\brev\.?\s+/gi, '')
    .replace(/[❤️♥❤†&+,]/g, ' ')
    .replace(/[^a-z0-9\s]/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Checks whether a Weekend Team or Roster name refers to a given CommunityProfile,
 * handling title variations (e.g., "Rev. Fr." vs "Fr.") and widowed/canonical names.
 */
export function doesNameMatchProfile(
  candidateName: string,
  profile: {
    displayName: string;
    entityType?: 'couple' | 'clergy_religious';
    maritalStatus?: 'active_married' | 'widowed' | 'separated';
    deceasedPartner?: 'none' | 'husband' | 'wife';
    husbandNickname?: string;
    husbandFirstName?: string;
    husbandLastName?: string;
    wifeNickname?: string;
    wifeFirstName?: string;
    wifeLastName?: string;
    religiousTitle?: string;
    clergyNickname?: string;
    clergyFirstName?: string;
    clergyLastName?: string;
    clergyFullName?: string;
  }
): boolean {
  const target = normalizeMemberNameKey(candidateName);
  if (!target) return false;

  const variants = new Set<string>();
  const addVariant = (v?: string) => {
    const k = normalizeMemberNameKey(v);
    if (k) variants.add(k);
  };

  addVariant(profile.displayName);
  addVariant(formatProfileDirectoryName(profile));

  if (profile.entityType === 'clergy_religious') {
    const title = profile.religiousTitle || 'Fr.';
    if (profile.clergyFullName) {
      addVariant(`${title} ${profile.clergyFullName}`);
      addVariant(`Fr. ${profile.clergyFullName}`);
      addVariant(profile.clergyFullName);
    }
    if (profile.clergyNickname || profile.clergyFirstName) {
      const first = profile.clergyNickname || profile.clergyFirstName || '';
      const last = profile.clergyLastName || '';
      addVariant(`${title} ${first} ${last}`);
      addVariant(`Fr. ${first} ${last}`);
      addVariant(`${title} ${first}`);
      addVariant(`Fr. ${first}`);
    }
  } else {
    const h = profile.husbandNickname || profile.husbandFirstName;
    const w = profile.wifeNickname || profile.wifeFirstName;
    if (h && w) {
      addVariant(`${h} ${w}`);
      if (profile.husbandLastName) {
        addVariant(`${h} ${w} ${profile.husbandLastName}`);
      }
    }
  }

  if (variants.has(target)) return true;

  // Fallback: handle congregation suffix like "Fr. Jun Santos, SDB" vs "Fr. Jun Santos"
  const stripSuffix = (s: string) => s.split(/\s+(?:osb|sdb|svd|sj|op|ofm|cmf|osa|rcj|csj|fmm|rgs|spc|dc)\b/i)[0].trim();
  const strippedTarget = stripSuffix(target);
  for (const v of variants) {
    if (strippedTarget && stripSuffix(v) === strippedTarget) return true;
  }
  return false;
}

export const TEAM_ROLE_DISPLAY_LABELS: Record<string, string> = {
  set_1: '1st Set Presenting Couple',
  set_2: '2nd Set Presenting Couple',
  set_3_mentor: '3rd Set Presenting Couple (Mentor)',
  presenting_priest: 'Presenting Priest',
  coordinators: 'Coordinating Couple',
  bell_ringer: 'Bell Ringers',
  sacristan: 'Supplies / Sacristan',
  registration_team: 'Registration Team',
};

export function formatTeamRoleLabel(roleType: string): string {
  return TEAM_ROLE_DISPLAY_LABELS[roleType] ?? roleType;
}

