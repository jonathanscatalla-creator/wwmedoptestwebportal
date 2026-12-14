/**
 * Shared formatting utilities for WWME Philippines Web Portal (Diocese of Parañaque).
 * Enforces the Global Couple Name Rule: replaces `&` between husband and wife names
 * with `❤️` across every screen, banner, sidebar, roster, and modal.
 */

const NON_COUPLE_AMPERSAND_PHRASES =
  /\b(teams|formation|structure|finance|governance|care|outlines|library|candidates|roster|priests|religious|bridging|circles|photos|secretariat|claims|audit|retention|pulse|ledger|liturgy|hospitality|safeguarding|stewardship|privacy|history|memories|reminders|community|weekend|dialogue|prayer|salubong|ministry|administration|reports)\b/i;

/**
 * Formats a couple's name using the official WWME `❤️` separator.
 *
 * Accepts either:
 *  - two arguments: `formatCoupleName('Jonathan', 'Eden')` -> `'Jonathan ❤️ Eden'`
 *  - a single display string: `formatCoupleName('Jonathan & Eden')` -> `'Jonathan ❤️ Eden'`
 *
 * Safely leaves clergy/religious names and organizational titles containing `&` untouched.
 */
export function formatCoupleName(nameOrHusband?: string | null, wife?: string | null): string {
  const first = (nameOrHusband ?? '').trim();
  if (wife !== undefined) {
    const second = (wife ?? '').trim();
    if (!first) return second;
    if (!second) return first;
    return `${first} ❤️ ${second}`;
  }

  if (!first) return '';

  // Normalize existing heart spacing (e.g., "Jonathan❤️Eden" -> "Jonathan ❤️ Eden")
  if (first.includes('❤️')) {
    return first.replace(/\s*❤️\s*/g, ' ❤️ ').replace(/\s{2,}/g, ' ').trim();
  }

  // Leave organizational titles (e.g., "Teams & Formation") untouched
  if (NON_COUPLE_AMPERSAND_PHRASES.test(first)) {
    return first;
  }

  // Replace couple ampersand with spaced heart (e.g., "Jay & Ana" -> "Jay ❤️ Ana")
  if (first.includes('&')) {
    return first.replace(/\s*&\s*/g, ' ❤️ ').replace(/\s{2,}/g, ' ').trim();
  }

  return first;
}

/**
 * Returns a warm time-of-day greeting for the top merged banner.
 * Uses Asia/Manila timezone deterministically so SSR and client hydration always match.
 */
export function getTimeOfDayGreeting(now: Date = new Date()): 'Good Morning' | 'Good Afternoon' | 'Good Evening' {
  let hour: number | null = null;
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Manila',
      hour: 'numeric',
      hour12: false,
    }).formatToParts(now);
    const hourStr = parts.find((p) => p.type === 'hour')?.value;
    if (hourStr !== undefined) {
      const parsed = Number(hourStr);
      if (Number.isFinite(parsed)) {
        hour = parsed === 24 ? 0 : parsed;
      }
    }
  } catch {
    // Fallback to UTC+8 offset if Intl timezone data is unavailable
  }
  if (hour === null) {
    hour = new Date(now.getTime() + 8 * 60 * 60 * 1000).getUTCHours();
  }
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * Extracts crisp initials for compact top-bar avatars.
 */
export function getMemberInitials(displayName?: string | null): string {
  const cleaned = (displayName ?? '')
    .replace(/❤️|&|†|\bFr\.?\b|\bSr\.?\b|\bRev\.?\b|\bBro\.?\b/gi, ' ')
    .replace(/[^A-Za-z\s]/g, ' ')
    .trim();
  if (!cleaned) return 'ME';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
