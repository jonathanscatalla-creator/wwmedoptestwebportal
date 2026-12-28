import { NextResponse } from 'next/server';
import {
  createPublicWeekendApplicationViaRest,
  listOpenPublicWeekendsForApply,
  type ServerPublicApplicationCreateInput,
} from '@/lib/google-sheets-server';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';

const MAX_APPLY_PAYLOAD_BYTES = 32_768;
const SAFE_DOC_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;
const BASIC_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SAFE_PHONE_RE = /^[0-9+\-()\s./]{6,40}$/;

/**
 * GET /api/apply/submit
 * Returns strictly zero-PII upcoming Weekend schedules (dates, venue, modality)
 * so unauthenticated visitors on `/apply` can view open Weekend batches without
 * shipping `SEED_WEEKENDS` in the public client bundle.
 */
export async function GET(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit('public-apply-schedules', ip, 60, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please wait a moment.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const weekends = await listOpenPublicWeekendsForApply();
  return NextResponse.json(
    { ok: true, weekends },
    { headers: { 'Cache-Control': 'no-store, max-age=0' } }
  );
}

/**
 * POST /api/apply/submit
 * Server-verified intake endpoint for public `/apply` Weekend registrations (SEC-2).
 * 1. Enforces strict same-origin (`verifySameOrigin()`), payload size cap, and IP rate limiting.
 * 2. Strictly validates all fields against R.A. 10173 & Firestore schema constraints.
 * 3. Creates `/publicWeekendApplications/{id}` via privileged Service Account / Admin REST commit
 *    (`currentDocument.exists = false` + `REQUEST_TIME` server timestamps).
 * 4. Writes ZERO plaintext PII to server logs or `/auditLogs`.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    console.error('[POST /api/apply/submit] status=403 reason=invalid_origin');
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }

  const ip = getClientIp(request);
  const limit = checkRateLimit('public-apply-submit', ip, 12, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many registration submissions. Please wait a few minutes.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_APPLY_PAYLOAD_BYTES) {
    return NextResponse.json(
      { ok: false, error: 'Registration payload is too large.' },
      { status: 413 }
    );
  }

  let rawBody: Record<string, unknown>;
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, 'utf8') > MAX_APPLY_PAYLOAD_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'Registration payload is too large.' },
        { status: 413 }
      );
    }
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return NextResponse.json({ ok: false, error: 'Invalid application payload.' }, { status: 400 });
    }
    rawBody = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (rawBody.consentGiven !== true) {
    return NextResponse.json(
      { ok: false, error: 'Data Privacy Policy consent is required.' },
      { status: 400 }
    );
  }

  const weekendId = typeof rawBody.weekendId === 'string' ? rawBody.weekendId.trim() : '';
  if (!weekendId || !SAFE_DOC_ID_RE.test(weekendId)) {
    return NextResponse.json(
      { ok: false, error: 'Please select a valid upcoming Weekend schedule.' },
      { status: 400 }
    );
  }

  const applicantType: 'couple' | 'priest' | 'religious' =
    rawBody.applicantType === 'priest' || rawBody.applicantType === 'religious'
      ? rawBody.applicantType
      : rawBody.applicantType === 'couple' || rawBody.applicantType === undefined
        ? 'couple'
        : 'couple';
  if (
    rawBody.applicantType !== undefined &&
    rawBody.applicantType !== 'couple' &&
    rawBody.applicantType !== 'priest' &&
    rawBody.applicantType !== 'religious'
  ) {
    return NextResponse.json(
      { ok: false, error: 'Invalid applicant type.' },
      { status: 400 }
    );
  }

  const husbandName = typeof rawBody.husbandName === 'string' ? rawBody.husbandName.trim() : '';
  if (husbandName.length < 2 || husbandName.length > 140) {
    return NextResponse.json(
      { ok: false, error: 'Primary applicant name is required (2–140 characters).' },
      { status: 400 }
    );
  }

  const wifeName =
    applicantType === 'couple' && typeof rawBody.wifeName === 'string'
      ? rawBody.wifeName.trim()
      : '';
  if (applicantType === 'couple' && (wifeName.length < 2 || wifeName.length > 140)) {
    return NextResponse.json(
      { ok: false, error: 'Spouse full name is required for couple registrations (2–140 characters).' },
      { status: 400 }
    );
  }

  const email = typeof rawBody.email === 'string' ? rawBody.email.trim() : '';
  if (email && (email.length > 200 || !BASIC_EMAIL_RE.test(email))) {
    return NextResponse.json(
      { ok: false, error: 'Please enter a valid email address.' },
      { status: 400 }
    );
  }

  const cellphoneNumber =
    typeof rawBody.cellphoneNumber === 'string' ? rawBody.cellphoneNumber.trim() : '';
  if (cellphoneNumber && (cellphoneNumber.length > 40 || !SAFE_PHONE_RE.test(cellphoneNumber))) {
    return NextResponse.json(
      { ok: false, error: 'Please enter a valid mobile / contact number.' },
      { status: 400 }
    );
  }

  const messengerName =
    typeof rawBody.messengerName === 'string' ? rawBody.messengerName.trim() : '';
  if (!email && !cellphoneNumber && !messengerName) {
    return NextResponse.json(
      {
        ok: false,
        error: 'Please provide at least one contact method (mobile number, email, or Messenger).',
      },
      { status: 400 }
    );
  }

  const rawId = typeof rawBody.id === 'string' ? rawBody.id.trim() : '';
  if (rawId && !SAFE_DOC_ID_RE.test(rawId)) {
    return NextResponse.json(
      { ok: false, error: 'Invalid registration identifier format.' },
      { status: 400 }
    );
  }

  const input: ServerPublicApplicationCreateInput = {
    id: rawId || `apply-${Date.now()}`,
    weekendId,
    weekendTitle:
      typeof rawBody.weekendTitle === 'string' && rawBody.weekendTitle.trim()
        ? rawBody.weekendTitle.trim()
        : 'WWME Marriage Encounter Weekend',
    applicantType,
    husbandName,
    husbandNickname:
      typeof rawBody.husbandNickname === 'string' ? rawBody.husbandNickname : undefined,
    wifeName,
    wifeNickname:
      applicantType === 'couple' && typeof rawBody.wifeNickname === 'string'
        ? rawBody.wifeNickname
        : undefined,
    anniversaryDate:
      typeof rawBody.anniversaryDate === 'string' ? rawBody.anniversaryDate : undefined,
    homeParish: typeof rawBody.homeParish === 'string' ? rawBody.homeParish : '',
    cellphoneNumber,
    email,
    hasWhatsApp: Boolean(rawBody.hasWhatsApp),
    hasViber: Boolean(rawBody.hasViber),
    messengerName,
    retainPhonePostWeekend: Boolean(rawBody.retainPhonePostWeekend),
    prayerCoupleName:
      typeof rawBody.prayerCoupleName === 'string' ? rawBody.prayerCoupleName : undefined,
    dietaryRestrictions:
      typeof rawBody.dietaryRestrictions === 'string' ? rawBody.dietaryRestrictions : undefined,
    medicalMobilityNotes:
      typeof rawBody.medicalMobilityNotes === 'string' ? rawBody.medicalMobilityNotes : undefined,
    emergencyContactName:
      typeof rawBody.emergencyContactName === 'string' ? rawBody.emergencyContactName : undefined,
    emergencyContactPhone:
      typeof rawBody.emergencyContactPhone === 'string' ? rawBody.emergencyContactPhone : undefined,
    remarks: typeof rawBody.remarks === 'string' ? rawBody.remarks : undefined,
    registeredBy:
      typeof rawBody.registeredBy === 'string' && rawBody.registeredBy.trim()
        ? rawBody.registeredBy.trim()
        : husbandName,
    submittedByUid:
      typeof rawBody.submittedByUid === 'string' ? rawBody.submittedByUid : undefined,
  };

  const result = await createPublicWeekendApplicationViaRest(input);
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reasonCode: result.reasonCode, error: result.error },
      { status: result.httpStatus }
    );
  }

  return NextResponse.json({
    ok: true,
    registrationId: result.registrationId,
    registrationProof: result.registrationProof,
  });
}
