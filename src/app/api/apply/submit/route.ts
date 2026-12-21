import { NextResponse } from 'next/server';
import {
  createPublicWeekendApplicationViaRest,
  type ServerPublicApplicationCreateInput,
} from '@/lib/google-sheets-server';
import {
  checkRateLimit,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';

/**
 * POST /api/apply/submit
 * Server-verified intake endpoint for public `/apply` Weekend registrations.
 * 1. Enforces strict same-origin + rate limiting.
 * 2. Creates `/publicWeekendApplications/{id}` directly in Cloud Firestore via REST
 *    (`currentDocument.exists = false` + `REQUEST_TIME` server timestamps).
 * 3. Only after Cloud Firestore confirms creation, returns a short-lived HMAC-SHA256
 *    `registrationProof` authorizing downstream `Form responses 1` append and confirmation email.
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

  let rawBody: Record<string, unknown>;
  try {
    const parsed = await request.json();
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
  const husbandName = typeof rawBody.husbandName === 'string' ? rawBody.husbandName.trim() : '';
  if (!weekendId || !husbandName) {
    return NextResponse.json(
      { ok: false, error: 'Weekend selection and primary applicant name are required.' },
      { status: 400 }
    );
  }

  const applicantType: 'couple' | 'priest' | 'religious' =
    rawBody.applicantType === 'priest' || rawBody.applicantType === 'religious'
      ? rawBody.applicantType
      : 'couple';

  const input: ServerPublicApplicationCreateInput = {
    id:
      typeof rawBody.id === 'string' && rawBody.id.trim()
        ? rawBody.id.trim()
        : `apply-${Date.now()}`,
    weekendId,
    weekendTitle:
      typeof rawBody.weekendTitle === 'string' && rawBody.weekendTitle.trim()
        ? rawBody.weekendTitle.trim()
        : 'WWME Marriage Encounter Weekend',
    applicantType,
    husbandName,
    husbandNickname:
      typeof rawBody.husbandNickname === 'string' ? rawBody.husbandNickname : undefined,
    wifeName:
      applicantType === 'couple' && typeof rawBody.wifeName === 'string' ? rawBody.wifeName : '',
    wifeNickname:
      applicantType === 'couple' && typeof rawBody.wifeNickname === 'string'
        ? rawBody.wifeNickname
        : undefined,
    anniversaryDate:
      typeof rawBody.anniversaryDate === 'string' ? rawBody.anniversaryDate : undefined,
    homeParish: typeof rawBody.homeParish === 'string' ? rawBody.homeParish : '',
    cellphoneNumber: typeof rawBody.cellphoneNumber === 'string' ? rawBody.cellphoneNumber : '',
    email: typeof rawBody.email === 'string' ? rawBody.email : '',
    hasWhatsApp: Boolean(rawBody.hasWhatsApp),
    hasViber: Boolean(rawBody.hasViber),
    messengerName: typeof rawBody.messengerName === 'string' ? rawBody.messengerName : '',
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
