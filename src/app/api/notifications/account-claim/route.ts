import { NextResponse } from 'next/server';
import type { BoardNotificationPreference } from '@/types/communio';

interface AccountClaimNotifyBody {
  eventKind: 'roster_claim' | 'new_registration';
  memberName: string;
  entityType: 'couple' | 'clergy_religious';
  homeParish?: string;
  registeredEmail?: string;
  profileId: string;
  zetRecipients: BoardNotificationPreference[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AccountClaimNotifyBody;
    const recipients = Array.isArray(body.zetRecipients) ? body.zetRecipients : [];

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.BOARD_INVITE_FROM_EMAIL?.trim() ||
      process.env.PILLAR_INVITE_FROM_EMAIL?.trim() ||
      'WWME Diocese of Parañaque <onboarding@resend.dev>';
    const fallbackZetEmail = process.env.MASTER_ZET_EMAIL?.trim();

    const targetEmails = new Set<string>();
    for (const pref of recipients) {
      if (pref.emailAddress?.trim()) {
        targetEmails.add(pref.emailAddress.trim());
      }
    }
    if (fallbackZetEmail) {
      targetEmails.add(fallbackZetEmail);
    }

    const isClaim = body.eventKind === 'roster_claim';
    const subject = isClaim
      ? `Roster Entry Claimed & New Portal Account: ${body.memberName} (WWME DOP)`
      : `New Portal Registration Pending Review: ${body.memberName} (WWME DOP)`;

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
            <strong>Member:</strong> ${body.memberName}<br/>
            <strong>Category:</strong> ${body.entityType === 'couple' ? 'Married Couple' : 'Priest / Religious'}<br/>
            <strong>Home Parish:</strong> ${body.homeParish || 'Diocese of Parañaque'}<br/>
            <strong>Registered Email:</strong> ${body.registeredEmail || 'Not provided'}<br/>
            <strong>Profile ID:</strong> ${body.profileId}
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
        recipients: emails,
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
      recipients: emails,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to send ZET account claim notification.' },
      { status: 500 }
    );
  }
}
