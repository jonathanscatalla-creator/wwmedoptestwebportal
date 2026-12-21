import { NextResponse } from 'next/server';
import { formatCoupleName } from '@/lib/formatters';
import { verifyPublicWeekendApplicationInFirestore } from '@/lib/google-sheets-server';
import {
  DEFAULT_WEEKEND_VENUE_LABEL,
  resolveWeekendVenueMapsUrl,
  sanitizeGoogleMapsUrl,
} from '@/lib/venues';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';

const EMAIL_RE = /^[^\s@<>()[\]\\,;:\s"]+@[^\s@<>()[\]\\,;:\s"]+\.[^\s@<>()[\]\\,;:\s"]{2,}$/;
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const ALLOWED_WEBHOOK_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);
const WEBHOOK_TIMEOUT_MS = 10_000;

interface IncomingRegistrationEmailRequest {
  registrationId?: unknown;
  registrationProof?: unknown;
  husbandName?: unknown;
  email?: unknown;
  coupleName?: unknown;
  weekendDates?: unknown;
  weekendVenue?: unknown;
  googleMapsUrl?: unknown;
  // Explicitly ignored under R.A. 10173 Privacy Guard even if passed by a caller:
  dietaryRestrictions?: unknown;
  medicalMobilityNotes?: unknown;
  medicalNotes?: unknown;
  needsFinancialAssistance?: unknown;
  assisted?: unknown;
  mobile?: unknown;
  phone?: unknown;
  cellphoneNumber?: unknown;
  homeAddress?: unknown;
  address?: unknown;
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_RE, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLength);
}

function parseAllowedWebhookUrl(rawUrl: string | undefined): URL | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (!ALLOWED_WEBHOOK_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    console.error('[POST /api/send-registration-email] failed status=403 reason=invalid_origin');
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit('send-registration-email', ip, 6, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  let body: IncomingRegistrationEmailRequest;
  try {
    const raw = await request.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }
    body = raw as IncomingRegistrationEmailRequest;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const registrationId = sanitizeText(body.registrationId, 128);
  const registrationProof = sanitizeText(body.registrationProof, 1024);
  const husbandName = sanitizeText(body.husbandName, 140);
  const email = sanitizeText(body.email, 254).toLowerCase();
  const rawCoupleName = sanitizeText(body.coupleName, 160);
  const coupleName = formatCoupleName(rawCoupleName);
  const weekendDates = sanitizeText(body.weekendDates, 120);
  const weekendVenue = sanitizeText(body.weekendVenue, 160) || DEFAULT_WEEKEND_VENUE_LABEL;
  const isVirtualVenue = /\bonline\b|\bvirtual\b|\bzoom\b|\bgoogle meet\b/i.test(weekendVenue);
  const rawMapsUrl = sanitizeText(body.googleMapsUrl, 500);
  const googleMapsUrl = isVirtualVenue
    ? ''
    : sanitizeGoogleMapsUrl(rawMapsUrl) || resolveWeekendVenueMapsUrl(weekendVenue);

  if (!registrationId) {
    console.error('[POST /api/send-registration-email] failed status=403 reason=missing_registration_id');
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  if (!email || !EMAIL_RE.test(email) || !coupleName || !weekendDates || !weekendVenue) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const verification = await verifyPublicWeekendApplicationInFirestore({
    registrationId,
    registrationProof,
    email,
    husbandName,
    coupleName,
    requireEmail: true,
    request,
  });
  if (!verification.ok) {
    console.error(
      `[POST /api/send-registration-email] failed status=${verification.httpStatus} reason=${verification.reasonCode || 'verification_failed'}`
    );
    return NextResponse.json({ ok: false }, { status: verification.httpStatus });
  }

  const webhookUrl = parseAllowedWebhookUrl(process.env.APPS_SCRIPT_EMAIL_WEBHOOK_URL);
  const webhookSecret = process.env.APPS_SCRIPT_SECRET?.trim();

  if (!webhookUrl || !webhookSecret) {
    console.warn(
      '[send-registration-email] Apps Script webhook is not configured; skipping confirmation email.'
    );
    return NextResponse.json({ ok: false });
  }

  // R.A. 10173 Privacy Guard: strictly allowlist only the 5 confirmation fields + server secret.
  // Never forward dietary restrictions, medical notes, needsFinancialAssistance / Assisted status,
  // mobile numbers, or home addresses to the email webhook.
  const outboundPayload = {
    secret: webhookSecret,
    email,
    coupleName,
    weekendDates,
    weekendVenue,
    googleMapsUrl,
  };

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

  try {
    const res = await fetch(webhookUrl.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(outboundPayload),
      redirect: 'follow',
      signal: controller.signal,
    });

    if (!res.ok) {
      console.warn(`[send-registration-email] Apps Script webhook responded with HTTP ${res.status}.`);
      return NextResponse.json({ ok: false });
    }

    // Apps Script Web Apps may return JSON `{ ok: true }` or `{ status: 'ok' }` or plain text
    const text = await res.text().catch(() => '');
    if (text) {
      try {
        const parsed = JSON.parse(text) as { ok?: boolean; success?: boolean; error?: string };
        if (parsed.ok === false || parsed.success === false) {
          console.warn(
            `[send-registration-email] Apps Script reported failure: ${sanitizeText(parsed.error, 120) || 'unknown error'}`
          );
          return NextResponse.json({ ok: false });
        }
      } catch {
        // Non-JSON 2xx response from Apps Script is treated as delivered
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const reason = err instanceof Error ? err.name : 'request_failed';
    console.warn(`[send-registration-email] Webhook dispatch failed (${reason}).`);
    return NextResponse.json({ ok: false });
  } finally {
    clearTimeout(timeoutId);
  }
}
