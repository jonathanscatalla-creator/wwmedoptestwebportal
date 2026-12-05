import {
  FIXED_FEAST_MAP,
  MOVABLE_FEAST_MAP,
  type FeastDialogueEntry,
} from '@/data/feastCompanionQuestions';
import type { DialogueVocation } from '@/lib/dialogue-questions';
import type { SupportedDialect } from '@/types/communio';

export interface ResolvedLiturgicalDay {
  /** ISO calendar key YYYY-MM-DD in Asia/Manila */
  dateKey: string;
  /** Human-readable date label (e.g., "Tuesday, December 8, 2026") */
  formattedDate: string;
  /** Short date label (e.g., "Dec 8, 2026") */
  shortDate: string;
  /** Whether this day is today in Asia/Manila */
  isToday: boolean;
  /** Whether this day is a Sunday (Day of Obligation in PH) */
  isSunday: boolean;
  /** Whether resolved from a movable/rule-based feast or liturgical transfer */
  isMovableOrTransferred: boolean;
  /** Subtle liturgical note for precedence, transfers, or CBCP norms */
  liturgicalNote?: string;
  /** Highlighted precedence/transfer callout when a liturgical collision occurs */
  precedenceNotice?: string;
  /** The resolved FeastDialogueEntry */
  entry: FeastDialogueEntry;
}

const MONTH_NAMES_FULL = [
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

const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAY_NAMES_FULL = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatDateKeyFromParts(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseDateKey(dateKey: string): { year: number; month: number; day: number } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!m) {
    const today = getManilaTodayDateKey();
    return parseDateKey(today);
  }
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  };
}

/**
 * Returns today's calendar date (`YYYY-MM-DD`) in `Asia/Manila` timezone.
 */
export function getManilaTodayDateKey(now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now);
    const y = parts.find((p) => p.type === 'year')?.value;
    const mo = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && mo && d) return `${y}-${mo}-${d}`;
  } catch {
    // Fallback if Intl timezone data is unavailable
  }
  const manilaMs = now.getTime() + 8 * 60 * 60 * 1000;
  const dt = new Date(manilaMs);
  return formatDateKeyFromParts(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/**
 * Pure UTC-safe day offset on a `YYYY-MM-DD` key.
 */
export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const { year, month, day } = parseDateKey(dateKey);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return formatDateKeyFromParts(
    utc.getUTCFullYear(),
    utc.getUTCMonth() + 1,
    utc.getUTCDate()
  );
}

/**
 * Day of week for `YYYY-MM-DD` (0 = Sunday .. 6 = Saturday).
 */
export function getWeekdayOfDateKey(dateKey: string): number {
  const { year, month, day } = parseDateKey(dateKey);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function formatReadableDateKey(dateKey: string): {
  full: string;
  short: string;
} {
  const { year, month, day } = parseDateKey(dateKey);
  const weekday = WEEKDAY_NAMES_FULL[getWeekdayOfDateKey(dateKey)] ?? '';
  const monthFull = MONTH_NAMES_FULL[month - 1] ?? '';
  const monthShort = MONTH_NAMES_SHORT[month - 1] ?? '';
  return {
    full: `${weekday}, ${monthFull} ${day}, ${year}`,
    short: `${monthShort} ${day}, ${year}`,
  };
}

/**
 * Anonymous Gregorian (Meeus / Jones / Butcher) algorithm for Easter Sunday.
 */
export function computeGregorianEaster(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = March, 4 = April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return formatDateKeyFromParts(year, month, day);
}

/**
 * Finds the Nth occurrence of a weekday (0=Sun..6=Sat) in a given year & month (1..12).
 */
function getNthWeekdayOfMonth(
  year: number,
  month: number,
  weekday: number,
  nth: number
): string {
  const firstDow = getWeekdayOfDateKey(formatDateKeyFromParts(year, month, 1));
  const offset = (weekday - firstDow + 7) % 7;
  const day = 1 + offset + (nth - 1) * 7;
  return formatDateKeyFromParts(year, month, day);
}

/**
 * Finds the last occurrence of a weekday (0=Sun..6=Sat) in a given year & month (1..12).
 */
function getLastWeekdayOfMonth(year: number, month: number, weekday: number): string {
  const lastDayDate = new Date(Date.UTC(year, month, 0));
  const lastDay = lastDayDate.getUTCDate();
  const lastDow = lastDayDate.getUTCDay();
  const backOffset = (lastDow - weekday + 7) % 7;
  return formatDateKeyFromParts(year, month, lastDay - backOffset);
}

export interface PhilippineLiturgicalYearTable {
  year: number;
  easter: string;
  epiphany: string;
  santoNino: string;
  worldMarriageDay: string;
  ashWednesday: string;
  firstSundayLent: string;
  palmSunday: string;
  holyThursday: string;
  goodFriday: string;
  divineMercySunday: string;
  goodShepherdSunday: string;
  ascension: string;
  pentecost: string;
  maryMotherOfChurch: string;
  eternalHighPriest: string;
  trinitySunday: string;
  corpusChristi: string;
  sacredHeart: string;
  grandparentsDay: string;
  worldPriestDay: string;
  christTheKing: string;
  firstSundayAdvent: string;
  holyFamily: string;
  /** Resolved actual observance date of Annunciation (Mar 25 or transferred) */
  annunciationDate: string;
  annunciationTransferredReason?: string;
  /** Resolved actual observance date of St. Joseph (Mar 19 or transferred) */
  stJosephDate: string;
  stJosephTransferredReason?: string;
  /** Whether Dec 8 falls on a Sunday in Advent (transfers to Dec 9, no obligation on Mon) */
  immaculateConceptionTransfersToDec9: boolean;
  /** Whether World Marriage Day coincides with the 1st Sunday of Lent */
  wmdCollidesWithFirstSundayLent: boolean;
}

const yearCache = new Map<number, PhilippineLiturgicalYearTable>();

/**
 * Computes all Philippine CBCP movable feasts, WWME observances, and liturgical transfers
 * for a given Gregorian year.
 */
export function getPhilippineLiturgicalYearTable(year: number): PhilippineLiturgicalYearTable {
  const cached = yearCache.get(year);
  if (cached) return cached;

  const easter = computeGregorianEaster(year);

  // Epiphany (PH CBCP norm: Sunday between Jan 2 and Jan 8)
  let epiphany = formatDateKeyFromParts(year, 1, 6);
  for (let d = 2; d <= 8; d++) {
    const candidate = formatDateKeyFromParts(year, 1, d);
    if (getWeekdayOfDateKey(candidate) === 0) {
      epiphany = candidate;
      break;
    }
  }

  const santoNino = getNthWeekdayOfMonth(year, 1, 0, 3); // 3rd Sunday of January
  const worldMarriageDay = getNthWeekdayOfMonth(year, 2, 0, 2); // 2nd Sunday of February

  const ashWednesday = addDaysToDateKey(easter, -46);
  const firstSundayLent = addDaysToDateKey(easter, -42);
  const palmSunday = addDaysToDateKey(easter, -7);
  const holyThursday = addDaysToDateKey(easter, -3);
  const goodFriday = addDaysToDateKey(easter, -2);
  const divineMercySunday = addDaysToDateKey(easter, 7);
  const goodShepherdSunday = addDaysToDateKey(easter, 21); // 4th Sunday of Easter
  const ascension = addDaysToDateKey(easter, 42); // PH CBCP norm: 7th Sunday of Easter
  const pentecost = addDaysToDateKey(easter, 49);
  const maryMotherOfChurch = addDaysToDateKey(easter, 50); // Monday after Pentecost
  const eternalHighPriest = addDaysToDateKey(easter, 53); // Thursday after Pentecost
  const trinitySunday = addDaysToDateKey(easter, 56);
  const corpusChristi = addDaysToDateKey(easter, 63); // PH CBCP norm: Sunday after Trinity
  const sacredHeart = addDaysToDateKey(easter, 68); // Friday after 2nd Sun after Pentecost

  const grandparentsDay = getNthWeekdayOfMonth(year, 7, 0, 4); // 4th Sunday of July
  const worldPriestDay = getLastWeekdayOfMonth(year, 9, 0); // Last Sunday of September

  // 1st Sunday of Advent (4th Sunday before Christmas)
  const christmas = formatDateKeyFromParts(year, 12, 25);
  const christmasDow = getWeekdayOfDateKey(christmas);
  const fourthSundayAdvent = addDaysToDateKey(christmas, -(christmasDow === 0 ? 7 : christmasDow));
  const firstSundayAdvent = addDaysToDateKey(fourthSundayAdvent, -21);
  const christTheKing = addDaysToDateKey(firstSundayAdvent, -7);

  // Feast of the Holy Family (Sunday within Christmas Octave, or Dec 30 if Dec 25 is Sunday)
  const holyFamily =
    christmasDow === 0
      ? formatDateKeyFromParts(year, 12, 30)
      : addDaysToDateKey(christmas, 7 - christmasDow);

  // Precedence & Transfer 1: Annunciation (Mar 25)
  const mar25 = formatDateKeyFromParts(year, 3, 25);
  let annunciationDate = mar25;
  let annunciationTransferredReason: string | undefined;

  if (mar25 >= palmSunday && mar25 <= divineMercySunday) {
    // Falls during Holy Week or the Easter Octave -> transfers to Monday after 2nd Sunday of Easter
    annunciationDate = addDaysToDateKey(easter, 8);
    annunciationTransferredReason =
      'Transferred from Mar 25 (Holy Week / Easter Octave takes liturgical precedence)';
  } else if (
    getWeekdayOfDateKey(mar25) === 0 &&
    mar25 >= firstSundayLent &&
    mar25 < palmSunday
  ) {
    // Falls on a Sunday of Lent -> transfers to Monday Mar 26
    annunciationDate = formatDateKeyFromParts(year, 3, 26);
    annunciationTransferredReason =
      'Transferred from Mar 25 (Sunday of Lent takes liturgical precedence)';
  }

  // Precedence & Transfer 2: St. Joseph (Mar 19)
  const mar19 = formatDateKeyFromParts(year, 3, 19);
  let stJosephDate = mar19;
  let stJosephTransferredReason: string | undefined;

  if (mar19 >= palmSunday && mar19 < easter) {
    // Falls during Holy Week -> transferred to Saturday before Palm Sunday
    stJosephDate = addDaysToDateKey(palmSunday, -1);
    stJosephTransferredReason = 'Transferred from Mar 19 (Holy Week takes liturgical precedence)';
  } else if (
    getWeekdayOfDateKey(mar19) === 0 &&
    mar19 >= firstSundayLent &&
    mar19 < palmSunday
  ) {
    stJosephDate = formatDateKeyFromParts(year, 3, 20);
    stJosephTransferredReason =
      'Transferred from Mar 19 (Sunday of Lent takes liturgical precedence)';
  }

  // Precedence & Transfer 3: Immaculate Conception (Dec 8) falling on 2nd Sunday of Advent
  const dec8 = formatDateKeyFromParts(year, 12, 8);
  const immaculateConceptionTransfersToDec9 = getWeekdayOfDateKey(dec8) === 0;

  // Collision Check: World Marriage Day (2nd Sun of Feb) coinciding with 1st Sunday of Lent
  const wmdCollidesWithFirstSundayLent = worldMarriageDay === firstSundayLent;

  const table: PhilippineLiturgicalYearTable = {
    year,
    easter,
    epiphany,
    santoNino,
    worldMarriageDay,
    ashWednesday,
    firstSundayLent,
    palmSunday,
    holyThursday,
    goodFriday,
    divineMercySunday,
    goodShepherdSunday,
    ascension,
    pentecost,
    maryMotherOfChurch,
    eternalHighPriest,
    trinitySunday,
    corpusChristi,
    sacredHeart,
    grandparentsDay,
    worldPriestDay,
    christTheKing,
    firstSundayAdvent,
    holyFamily,
    annunciationDate,
    annunciationTransferredReason,
    stJosephDate,
    stJosephTransferredReason,
    immaculateConceptionTransfersToDec9,
    wmdCollidesWithFirstSundayLent,
  };

  yearCache.set(year, table);
  return table;
}

/**
 * Resolves any date (`Date` or `YYYY-MM-DD` string, defaulting to today in `Asia/Manila`)
 * using our two-step Philippine Catholic Liturgical + WWME precedence resolver.
 */
export function resolveLiturgicalDialogueDay(
  input?: Date | string
): ResolvedLiturgicalDay {
  const todayKey = getManilaTodayDateKey();
  const dateKey =
    typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.trim())
      ? input.trim()
      : input instanceof Date
        ? getManilaTodayDateKey(input)
        : todayKey;

  const { year, month, day } = parseDateKey(dateKey);
  const mmdd = `${pad2(month)}-${pad2(day)}`;
  const { full: formattedDate, short: shortDate } = formatReadableDateKey(dateKey);
  const isToday = dateKey === todayKey;
  const isSunday = getWeekdayOfDateKey(dateKey) === 0;
  const table = getPhilippineLiturgicalYearTable(year);

  const buildResult = (
    entry: FeastDialogueEntry,
    opts?: {
      isMovableOrTransferred?: boolean;
      liturgicalNote?: string;
      precedenceNotice?: string;
    }
  ): ResolvedLiturgicalDay => ({
    dateKey,
    formattedDate,
    shortDate,
    isToday,
    isSunday,
    isMovableOrTransferred: Boolean(opts?.isMovableOrTransferred),
    liturgicalNote: opts?.liturgicalNote ?? entry.liturgicalNote,
    precedenceNotice: opts?.precedenceNotice,
    entry,
  });

  // =========================================================================
  // STEP 1: Movable Feasts, Privileged Sundays & Liturgical Transfers
  // =========================================================================

  // Easter-Anchored Movable Feasts (Highest Precedence)
  const easterMovableMap: Record<string, string> = {
    [table.ashWednesday]: 'movable:ash_wednesday',
    [table.palmSunday]: 'movable:palm_sunday',
    [table.holyThursday]: 'movable:holy_thursday',
    [table.goodFriday]: 'movable:good_friday',
    [table.easter]: 'movable:easter_sunday',
    [table.divineMercySunday]: 'movable:divine_mercy_sunday',
    [table.goodShepherdSunday]: 'movable:good_shepherd_sunday',
    [table.ascension]: 'movable:ascension',
    [table.pentecost]: 'movable:pentecost',
    [table.maryMotherOfChurch]: 'movable:mary_mother_of_church',
    [table.eternalHighPriest]: 'movable:eternal_high_priest',
    [table.trinitySunday]: 'movable:trinity_sunday',
    [table.corpusChristi]: 'movable:corpus_christi',
    [table.sacredHeart]: 'movable:sacred_heart',
  };

  if (easterMovableMap[dateKey]) {
    const movableEntry = MOVABLE_FEAST_MAP[easterMovableMap[dateKey]];
    if (movableEntry) {
      let precedenceNotice: string | undefined;
      if (mmdd === '03-25' && table.annunciationTransferredReason) {
        const { short: movedShort } = formatReadableDateKey(table.annunciationDate);
        precedenceNotice = `Takes liturgical precedence over the Annunciation (transferred to ${movedShort})`;
      } else if (mmdd === '03-19' && table.stJosephTransferredReason) {
        const { short: movedShort } = formatReadableDateKey(table.stJosephDate);
        precedenceNotice = `Takes liturgical precedence over St. Joseph (transferred to ${movedShort})`;
      }
      return buildResult(movableEntry, {
        isMovableOrTransferred: true,
        precedenceNotice,
      });
    }
  }

  // Transferred Annunciation (e.g., 2027-04-05 when Mar 25 fell in Holy Week)
  if (table.annunciationTransferredReason && dateKey === table.annunciationDate) {
    const annunciationEntry = FIXED_FEAST_MAP['03-25'];
    if (annunciationEntry) {
      return buildResult(
        {
          ...annunciationEntry,
          title: 'Solemnity of the Annunciation of the Lord (Transferred)',
        },
        {
          isMovableOrTransferred: true,
          liturgicalNote: table.annunciationTransferredReason,
          precedenceNotice: 'Transferred from Mar 25',
        }
      );
    }
  }

  // Transferred St. Joseph (when Mar 19 fell on Sunday of Lent or Holy Week)
  if (table.stJosephTransferredReason && dateKey === table.stJosephDate) {
    const stJosephEntry = FIXED_FEAST_MAP['03-19'];
    if (stJosephEntry) {
      return buildResult(
        {
          ...stJosephEntry,
          title: 'Solemnity of St. Joseph, Spouse of the Blessed Virgin Mary (Transferred)',
        },
        {
          isMovableOrTransferred: true,
          liturgicalNote: table.stJosephTransferredReason,
          precedenceNotice: 'Transferred from Mar 19',
        }
      );
    }
  }

  // Dec 8 / Dec 9 Immaculate Conception Sunday-in-Advent transfer rule (PH CBCP)
  if (table.immaculateConceptionTransfersToDec9 && mmdd === '12-08') {
    const icEntry = FIXED_FEAST_MAP['12-08'];
    if (icEntry) {
      return buildResult(
        {
          ...icEntry,
          title: '2nd Sunday of Advent · Immaculate Conception Transfers to Mon, Dec 9',
        },
        {
          isMovableOrTransferred: true,
          liturgicalNote:
            '2nd Sunday of Advent takes liturgical precedence; Solemnity of the Immaculate Conception transfers to Mon, Dec 9 (Mass obligation does not transfer to Monday)',
          precedenceNotice:
            '2nd Sunday of Advent takes precedence; Immaculate Conception transfers to Dec 9 (obligation does not transfer)',
        }
      );
    }
  }

  if (table.immaculateConceptionTransfersToDec9 && mmdd === '12-09') {
    const icEntry = FIXED_FEAST_MAP['12-08'];
    if (icEntry) {
      return buildResult(
        {
          ...icEntry,
          title: 'Solemnity of the Immaculate Conception (Transferred from Sun, Dec 8)',
        },
        {
          isMovableOrTransferred: true,
          liturgicalNote:
            'Transferred from Sun, Dec 8 (2nd Sunday of Advent took precedence; Mass obligation does not transfer to Monday in PH)',
          precedenceNotice: 'Transferred from Sun, Dec 8 · Mass obligation does not transfer to Monday',
        }
      );
    }
  }

  // Rule-Based & WWME Observances
  if (dateKey === table.epiphany) {
    return buildResult(MOVABLE_FEAST_MAP['movable:epiphany'], {
      isMovableOrTransferred: true,
    });
  }

  if (dateKey === table.santoNino) {
    return buildResult(MOVABLE_FEAST_MAP['movable:santo_nino'], {
      isMovableOrTransferred: true,
    });
  }

  if (dateKey === table.worldMarriageDay) {
    const wmdEntry = MOVABLE_FEAST_MAP['movable:world_marriage_day'];
    if (table.wmdCollidesWithFirstSundayLent) {
      return buildResult(wmdEntry, {
        isMovableOrTransferred: true,
        liturgicalNote:
          '1st Sunday of Lent takes liturgical precedence; World Marriage Day observed',
        precedenceNotice: '1st Sunday of Lent takes precedence; World Marriage Day observed',
      });
    }
    return buildResult(wmdEntry, { isMovableOrTransferred: true });
  }

  if (dateKey === table.grandparentsDay) {
    return buildResult(MOVABLE_FEAST_MAP['movable:grandparents_day'], {
      isMovableOrTransferred: true,
    });
  }

  if (dateKey === table.worldPriestDay) {
    return buildResult(MOVABLE_FEAST_MAP['movable:world_priest_day'], {
      isMovableOrTransferred: true,
    });
  }

  if (dateKey === table.christTheKing) {
    return buildResult(MOVABLE_FEAST_MAP['movable:christ_the_king'], {
      isMovableOrTransferred: true,
    });
  }

  if (dateKey === table.firstSundayAdvent) {
    return buildResult(MOVABLE_FEAST_MAP['movable:first_sunday_advent'], {
      isMovableOrTransferred: true,
    });
  }

  if (dateKey === table.holyFamily) {
    return buildResult(MOVABLE_FEAST_MAP['movable:holy_family'], {
      isMovableOrTransferred: true,
    });
  }

  // =========================================================================
  // STEP 2: Fixed Calendar Date (`MM-DD`) Fallback
  // =========================================================================
  const fixedEntry = FIXED_FEAST_MAP[mmdd] ?? FIXED_FEAST_MAP['01-01'];

  // Subtle note on Jan 6 when PH celebrates Epiphany on a different Sunday
  if (mmdd === '01-06' && dateKey !== table.epiphany) {
    const { short: epiShort } = formatReadableDateKey(table.epiphany);
    return buildResult(fixedEntry, {
      liturgicalNote: `Traditional Epiphany date · Observed in the Philippines on Sun, ${epiShort}`,
    });
  }

  // Subtle note if Mar 25 was transferred due to Holy Week / Sunday of Lent
  if (mmdd === '03-25' && table.annunciationTransferredReason) {
    const { short: movedShort } = formatReadableDateKey(table.annunciationDate);
    return buildResult(fixedEntry, {
      precedenceNotice: `Annunciation transferred to ${movedShort} this year`,
    });
  }

  return buildResult(fixedEntry);
}

const DIALECT_PROMPT_PREFIX: Record<
  Exclude<SupportedDialect, 'english'>,
  Record<DialogueVocation, string>
> = {
  taglish: {
    couple: 'Para sa ating 10/10 Dialogue ngayon: ',
    religious: 'Para sa aking 10/10 Dialogue at panalangin ngayon: ',
  },
  cebuano: {
    couple: 'Alang sa atong 10/10 Dialogue karong adlawa: ',
    religious: 'Alang sa akong 10/10 Dialogue ug pag-ampo karon: ',
  },
  hiligaynon: {
    couple: 'Para sa aton 10/10 Dialogue subong nga adlaw: ',
    religious: 'Para sa akon 10/10 Dialogue kag pangamuyo subong: ',
  },
  bikol: {
    couple: 'Para sa satuyang 10/10 Dialogue ngonyan na aldaw: ',
    religious: 'Para sa sakong 10/10 Dialogue asin pamibi ngonyan: ',
  },
};

/**
 * Resolves the localized question text for a FeastDialogueEntry according to the active
 * vocation (`couple` | `religious`) and dialect (`english` | `taglish` | `cebuano` | `hiligaynon` | `bikol`).
 */
export function getLocalizedFeastPrompt(
  entry: FeastDialogueEntry,
  vocation: DialogueVocation,
  dialect: SupportedDialect
): string {
  const promptSet =
    vocation === 'religious' ? entry.priestReligiousQuestion : entry.coupleQuestion;

  if (dialect === 'english') return promptSet.en;
  if (dialect === 'taglish' && promptSet.taglish) return promptSet.taglish;
  if (dialect === 'cebuano' && promptSet.ceb) return promptSet.ceb;
  if (dialect === 'hiligaynon' && promptSet.hil) return promptSet.hil;
  if (dialect === 'bikol' && promptSet.bik) return promptSet.bik;

  // Warm dialect framing preserving the feast-anchored reflection & canonical WWME terms (HDIF/WAMF)
  const prefix = DIALECT_PROMPT_PREFIX[dialect]?.[vocation] ?? '';
  return `${prefix}${promptSet.en}`;
}
