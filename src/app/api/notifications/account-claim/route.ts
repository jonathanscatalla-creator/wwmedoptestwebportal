import { NextResponse } from 'next/server';
import { readPortalState } from '@/lib/server/portal-state-store';
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';
import type { BoardNotificationPreference } from '@/types/communio';

interface AccountClaimNotifyBody {
  eventKind: 'roster_claim' | 'new_registration';
  memberName: string;
  entityType: 'couple' | 'clergy_religious';
  homeParish?: string;
  registeredEmail?: string;
  profileId: string;
  zetRecipients?: BoardNotificationPreference[];
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const ip = getClientIp(request);
  const limit = checkRateLimit('notify-account-claim', ip, 6, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many notification requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as AccountClaimNotifyBody;

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.BOARD_INVITE_FROM_EMAIL?.trim() ||
      process.env.PILLAR_INVITE_FROM_EMAIL?.trim() ||
      'WWME Diocese of Parañaque <onboarding@resend.dev>';
    const fallbackZetEmail = process.env.MASTER_ZET_EMAIL?.trim();

    // Only dispatch to server-stored ZET recipient addresses (never client-supplied arbitrary addresses)
    const targetEmails = new Set<string>();
    const { envelope } = await readPortalState().catch(() => ({ envelope: null }));
    const serverPrefs = envelope?.state?.boardNotificationPrefs as
      | Record<string, BoardNotificationPreference>
      | undefined;
    if (serverPrefs) {
      for (const roleKey of ['zet_couple', 'zet_priest']) {
        const email = serverPrefs[roleKey]?.emailAddress?.trim();
        if (email) targetEmails.add(email);
      }
    }
    if (fallbackZetEmail) {
      targetEmails.add(fallbackZetEmail);
    }

    const isClaim = body.eventKind === 'roster_claim';
    const subject = isClaim
      ? `Roster Entry Claimed & New Portal Account: ${body.memberName} (WWME DOP)`
      : `New Portal Registration Pending Review: ${body.memberName} (WWME DOP)`;

    const safeMember = escapeHtml(body.memberName ?? '');
    const safeParish = escapeHtml(body.homeParish || 'Diocese of Parañaque');
    const safeRegEmail = escapeHtml(body.registeredEmail || 'Not provided');
    const safeProfileId = escapeHtml(body.profileId ?? '');

    const html = `
      <div style="font-family:Montserrat,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FAFAF8;color:#53565A;">
        <div style="background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;border-top:4px solid #CB333B;padding:26px;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#CB333B;">
            WWME Philippines • Diocese of Parañaque
          </p>
          <h1 style="margin:8px 0 6px;font-size:20px;color:#1F2937;">
            ${isClaim ? 'Roster Entry Claimed &amp; New Account Registered' : 'New Community Account Registration'}
          </h1>
          <p style="margin:0 0 14px;font-size:13px;color:#53565A;">
            Dearest Zone Ecclesial Team (ZET), a community member has just ${
              isClaim
                ? 'claimed their roster entry and registered a new account in the WWME DOP Web Portal'
                : 'submitted a new portal registration awaiting review'
            }:
          </p>
          <div style="padding:14px 16px;border-left:3px solid #F0B323;background:#FAFAF8;border-radius:10px;font-size:13px;line-height:1.65;">
            <strong>Member:</strong> ${safeMember}<br/>
            <strong>Category:</strong> ${body.entityType === 'couple' ? 'Married Couple' : 'Priest / Religious'}<br/>
            <strong>Home Parish:</strong> ${safeParish}<br/>
            <strong>Registered Email:</strong> ${safeRegEmail}<br/>
            <strong>Profile ID:</strong> ${safeProfileId}
          </div>
          <p style="margin:16px 0 0;font-size:12px;color:#6B7280;">
            An in-app notification has also been placed in your ZET notification bell inside the WWME DOP Web Portal.
          </p>
        </div>
      </div>
    `;

    const emails = Array.from(targetEmails);
    if (!resendApiKey || emails.length === 0) {
      return NextResponse.json({
        ok: true,
        deliveryMode: 'staged',
      });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: emails,
        subject,
        html,
      }),
    });

    return NextResponse.json({
      ok: true,
      deliveryMode: res.ok ? 'email' : 'staged',
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to send ZET account claim notification.' },
      { status: 500 }
    );
  }
}
