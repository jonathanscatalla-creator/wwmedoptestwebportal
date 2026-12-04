import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { authenticateMember, profileEmails, resolveRoleFromState } from '@/lib/server/member-auth';
import {
  getAccounts,
  getFullProfiles,
  isPortalStorageConfigured,
  readPortalState,
  writePortalState,
} from '@/lib/server/portal-state-store';
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  hashPasswordScrypt,
  verifySameOrigin,
} from '@/lib/server/security-guards';

interface PendingClaimCode {
  profileId: string;
  email: string;
  codeHash: string;
  expiresAt: string;
  attempts: number;
}

interface PendingAccountClaim {
  id: string;
  profileId: string;
  displayName: string;
  email: string;
  passwordHash: string;
  reason: 'no_email_on_file' | 'manual_verification_required';
  requestedAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

function hashVerificationCode(profileId: string, email: string, code: string): string {
  return createHash('sha256')
    .update(`wwme-claim-code:${profileId}:${email.toLowerCase()}:${code.trim()}`, 'utf8')
    .digest('hex');
}

function safeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

async function sendClaimVerificationEmail(params: {
  toEmail: string;
  displayName: string;
  code: string;
}): Promise<boolean> {
  const resendApiKey = process.env.RESEND_API_KEY?.trim();
  if (!resendApiKey) return false;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() ||
    'WWME Diocese of Parañaque <onboarding@resend.dev>';

  const safeName = escapeHtml(params.displayName);
  const safeCode = escapeHtml(params.code);
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#FAFAF8;color:#53565A;">
      <div style="background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;border-top:4px solid #00A3AD;padding:28px;">
        <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#00A3AD;">
          Worldwide Marriage Encounter • Diocese of Parañaque
        </p>
        <h1 style="margin:10px 0 8px;font-size:20px;color:#1F2937;">
          Confirm Your Roster Profile
        </h1>
        <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
          Dearest <strong>${safeName}</strong>,<br/><br/>
          Please enter this 6-digit verification code in the WWME DOP Portal to confirm your email and activate your account:
        </p>
        <div style="margin:20px 0;padding:16px;text-align:center;background:#F0FDFA;border:1px solid #99F6E4;border-radius:12px;">
          <span style="font-size:28px;font-weight:800;letter-spacing:0.25em;color:#007a82;">${safeCode}</span>
        </div>
        <p style="margin:0;font-size:12px;color:#6B7280;line-height:1.5;">
          This code expires in 15 minutes. If you did not request to claim this profile, you may safely ignore this message or let the ZET know.
        </p>
      </div>
    </div>
  `;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [params.toEmail],
        subject: 'WWME DOP Portal — Your 6-Digit Verification Code',
        html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * POST /api/auth/claim — a roster member claims their existing directory entry.
 * Security hardening:
 * - Never auto-grants an active session without verifying ownership.
 * - When the profile has an email on file AND Resend is configured: sends a
 *   6-digit one-time code to that email and requires it in step 2 before activation.
 * - When the profile has NO email on file (or email delivery is unavailable):
 *   queues the claim for ZET / Continuity Pillar verification instead of auto-activating.
 */
export async function POST(request: Request) {
  await connection();

  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin claim requests are not allowed.' },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit('claim-ip', ip, 8, 15 * 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many profile claim attempts. Please wait ${Math.ceil(ipLimit.retryAfterSeconds / 60)} minute(s) and try again.`,
      },
      {
        status: 429,
        headers: { 'Retry-After': String(ipLimit.retryAfterSeconds) },
      }
    );
  }

  try {
    const body = (await request.json()) as {
      profileId?: string;
      email?: string;
      password?: string;
      verificationCode?: string;
    };
    const profileId = (body.profileId ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';
    const verificationCode = (body.verificationCode ?? '').trim();

    if (!profileId) {
      return NextResponse.json({ ok: false, error: 'Please choose your roster entry.' }, { status: 400 });
    }
    if (!email.includes('@')) {
      return NextResponse.json({ ok: false, error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { ok: false, error: 'Please choose a password with at least 6 characters.' },
        { status: 400 }
      );
    }
    if (!isPortalStorageConfigured()) {
      // Local preview without cloud storage
      return NextResponse.json({ ok: true, verified: false });
    }

    const { envelope } = await readPortalState();
    const state = envelope?.state ?? {};
    const profiles = getFullProfiles(state);
    const accounts = getAccounts(state);
    const profile = profiles.find((p) => p.id === profileId);

    if (!profile || profile.approvalStatus === 'rejected') {
      return NextResponse.json(
        { ok: false, error: 'We could not find that roster entry.' },
        { status: 404 }
      );
    }
    if (
      profile.id === 'cp-master-zet' ||
      profile.isClaimed ||
      accounts.some((a) => a.profileId === profile.id)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'This roster entry has already been claimed. Please sign in instead, or contact ZET if you believe this is a mistake.',
        },
        { status: 409 }
      );
    }
    if (accounts.some((a) => a.email.toLowerCase() === email)) {
      return NextResponse.json(
        { ok: false, error: 'An account with this email address is already registered. Please sign in instead.' },
        { status: 409 }
      );
    }

    const onFile = profileEmails(profile);
    if (onFile.length > 0 && !onFile.includes(email)) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'For your security, please use the same email address that is on file in the WWME DOP Roster for this entry. If your email has changed, please contact ZET or the Secretariat to update it first.',
        },
        { status: 403 }
      );
    }

    const nowIso = new Date().toISOString();
    const notifications = Array.isArray(state.portalNotifications)
      ? (state.portalNotifications as unknown[])
      : [];
    const existingCodes = Array.isArray(state.pendingClaimCodes)
      ? (state.pendingClaimCodes as PendingClaimCode[]).filter(
          (c) => new Date(c.expiresAt).getTime() > Date.now()
        )
      : [];
    const existingPendingClaims = Array.isArray(state.pendingAccountClaims)
      ? (state.pendingAccountClaims as PendingAccountClaim[])
      : [];

    // Path A: Profile has a matching email on file AND Resend is configured -> 6-digit OTP verification
    const canSendEmailOtp = onFile.length > 0 && Boolean(process.env.RESEND_API_KEY?.trim());

    if (canSendEmailOtp && !verificationCode) {
      const code = String(randomInt(100000, 1000000));
      const sent = await sendClaimVerificationEmail({
        toEmail: email,
        displayName: profile.displayName,
        code,
      });

      if (sent) {
        const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
        const nextCodes = [
          ...existingCodes.filter(
            (c) => !(c.profileId === profile.id && c.email.toLowerCase() === email)
          ),
          {
            profileId: profile.id,
            email,
            codeHash: hashVerificationCode(profile.id, email, code),
            expiresAt,
            attempts: 0,
          },
        ].slice(-100);

        const writeRes = await writePortalState(
          { ...state, pendingClaimCodes: nextCodes },
          email,
          envelope?.version ?? 0
        );
        if (!writeRes.ok) {
          return NextResponse.json(
            { ok: false, error: 'Unable to send verification code right now. Please try again.' },
            { status: 500 }
          );
        }

        return NextResponse.json({
          ok: true,
          requiresVerificationCode: true,
          message: `We sent a 6-digit verification code to ${email}. Please enter it below within 15 minutes to activate your portal account.`,
        });
      }
      // If email delivery failed, fall through to ZET manual verification queue
    }

    if (canSendEmailOtp && verificationCode) {
      const record = existingCodes.find(
        (c) => c.profileId === profile.id && c.email.toLowerCase() === email
      );
      if (!record) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Your verification code has expired or was not found. Please request a fresh code.',
          },
          { status: 400 }
        );
      }
      if (record.attempts >= 5) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Too many incorrect codes entered. Please request a new verification code.',
          },
          { status: 429 }
        );
      }

      const expectedHash = hashVerificationCode(profile.id, email, verificationCode);
      if (!safeHexEqual(record.codeHash, expectedHash)) {
        const updatedCodes = existingCodes.map((c) =>
          c.profileId === profile.id && c.email.toLowerCase() === email
            ? { ...c, attempts: c.attempts + 1 }
            : c
        );
        await writePortalState(
          { ...state, pendingClaimCodes: updatedCodes },
          email,
          envelope?.version ?? 0
        ).catch(() => {});
        return NextResponse.json(
          { ok: false, error: 'That verification code does not match. Please check your email and try again.' },
          { status: 400 }
        );
      }

      // Code verified! Activate account with salted scrypt password hash
      const role = resolveRoleFromState(state, profile);
      const nextProfiles = profiles.map((p) =>
        p.id === profile.id
          ? {
              ...p,
              isClaimed: true,
              claimedByUserId: `usr-claimed-${profile.id}`,
              claimedAt: nowIso,
              consentGiven: true,
              consentTimestamp: nowIso,
              claimToken: undefined,
              claimTokenExpiresAt: undefined,
              updatedAt: nowIso.slice(0, 10),
            }
          : p
      );
      const remainingCodes = existingCodes.filter(
        (c) => !(c.profileId === profile.id && c.email.toLowerCase() === email)
      );
      const nextState: Record<string, unknown> = {
        ...state,
        communityProfiles: nextProfiles,
        pendingClaimCodes: remainingCodes,
        registeredAccounts: [
          ...accounts,
          { email, password: hashPasswordScrypt(password), profileId: profile.id, role },
        ],
        portalNotifications: [
          {
            id: `notif-claim-reg-${Date.now()}`,
            recipientRoles: ['zet_couple', 'zet_priest'],
            eventType: 'profile_change',
            title: `Roster Claimed & Verified: ${profile.displayName}`,
            message: `${profile.displayName} (${email}) verified their email and activated their WWME DOP portal account.`,
            applicantName: profile.displayName,
            href: '/roster',
            channelsDispatched: ['email', 'in_app'],
            readByRoles: [],
            createdAt: nowIso,
          },
          ...notifications,
        ].slice(0, 100),
      };

      const writeRes = await writePortalState(nextState, email, envelope?.version ?? 0);
      if (!writeRes.ok) {
        return NextResponse.json(
          { ok: false, error: writeRes.error ?? 'Unable to save your account.' },
          { status: 500 }
        );
      }

      return await authenticateMember({ email, password, request });
    }

    // Path B: No email on file OR email delivery unavailable -> queue for ZET & Continuity verification
    const claimId = `claim-req-${Date.now()}`;
    const newClaim: PendingAccountClaim = {
      id: claimId,
      profileId: profile.id,
      displayName: profile.displayName,
      email,
      passwordHash: hashPasswordScrypt(password),
      reason: onFile.length === 0 ? 'no_email_on_file' : 'manual_verification_required',
      requestedAt: nowIso,
      status: 'pending',
    };

    const nextPendingClaims = [
      newClaim,
      ...existingPendingClaims.filter(
        (c) => !(c.profileId === profile.id && c.status === 'pending')
      ),
    ].slice(0, 200);

    const existingSubmissions = Array.isArray(state.pillarSubmissions)
      ? (state.pillarSubmissions as unknown[])
      : [];

    const nextState: Record<string, unknown> = {
      ...state,
      pendingAccountClaims: nextPendingClaims,
      pillarSubmissions: [
        {
          id: `sub-claim-${Date.now()}`,
          module: 'roster',
          pillarRole: 'pillar_community',
          submittedByName: profile.displayName,
          kind: 'profile_update',
          title: `Roster Account Verification: ${profile.displayName}`,
          details: `Requested to claim roster profile ${profile.displayName} with email ${email}. Queued for ZET / Continuity verification to protect member privacy.`,
          targetRecordLabel: profile.displayName,
          targetProfileId: profile.id,
          approverRole: 'zet_or_continuity',
          requesterEmail: email,
          status: 'pending',
          createdAt: nowIso,
        },
        ...existingSubmissions,
      ].slice(0, 200),
      portalNotifications: [
        {
          id: `notif-claim-pending-${Date.now()}`,
          recipientRoles: ['zet_couple', 'zet_priest', 'pillar_community'],
          eventType: 'account_claim',
          title: `Profile Claim Awaiting Verification: ${profile.displayName}`,
          message: `${profile.displayName} requested portal access with ${email}. Please verify their identity before activating this profile.`,
          applicantName: profile.displayName,
          href: '/governance',
          channelsDispatched: ['in_app'],
          readByRoles: [],
          createdAt: nowIso,
        },
        ...notifications,
      ].slice(0, 100),
    };

    const writeRes = await writePortalState(nextState, email, envelope?.version ?? 0);
    if (!writeRes.ok) {
      return NextResponse.json(
        { ok: false, error: 'Unable to submit your verification request. Please try again.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      pendingApproval: true,
      message:
        onFile.length === 0
          ? `Thank you, ${profile.displayName}! Because we don't have an email address on file for this roster entry yet, our ZET and Continuity Pillar will quickly verify your request before activating your login.`
          : `Thank you, ${profile.displayName}! Your claim request has been sent to our ZET and Continuity Pillar for quick verification to keep your family's record safe.`,
    });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid claim request.' }, { status: 400 });
  }
}
