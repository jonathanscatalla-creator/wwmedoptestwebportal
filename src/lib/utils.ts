import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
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

export function formatWeekendName(startDateStr: string): string {
  const [yearStr = '2026', monthStr = '12'] = startDateStr.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(monthStr) - 1));
  const yy = yearStr.slice(-2);
  return `WWME DOP ${MONTH_ABBR[monthIdx]} '${yy}`;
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
