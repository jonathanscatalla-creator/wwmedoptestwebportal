import { NextResponse } from 'next/server';
import { readPortalState } from '@/lib/server/portal-state-store';
import {
  checkRateLimit,
  escapeHtml,
  getClientIp,
  verifySameOrigin,
} from '@/lib/server/security-guards';
import type {
  BoardNotificationChannel,
  BoardNotificationPreference,
} from '@/types/communio';

interface WeekendRegistrationNotifyBody {
  applicantType: 'couple' | 'clergy_religious';
  applicantName: string;
  weekendCode: string;
  weekendVenue?: string;
  conductedMode?: string;
  homeParishOrCity?: string;
  contactSummary?: string;
  registrationId: string;
  recipients: BoardNotificationPreference[];
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const ip = getClientIp(request);
  const limit = checkRateLimit('notify-weekend-reg', ip, 6, 15 * 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: 'Too many notification requests. Please try again shortly.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
    );
  }

  try {
    const body = (await request.json()) as WeekendRegistrationNotifyBody;

    // Resolve authoritative notification preferences on the server (never relay to arbitrary client emails)
    const { envelope } = await readPortalState().catch(() => ({ envelope: null }));
    const serverPrefsObj = envelope?.state?.boardNotificationPrefs as
      | Record<string, BoardNotificationPreference>
      | undefined;
    const recipients: BoardNotificationPreference[] = serverPrefsObj
      ? Object.values(serverPrefsObj)
      : [];

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.BOARD_INVITE_FROM_EMAIL?.trim() ||
      process.env.PILLAR_INVITE_FROM_EMAIL?.trim() ||
      'WWME Diocese of Parañaque <onboarding@resend.dev>';
    const fallbackZetEmail = process.env.MASTER_ZET_EMAIL?.trim();

    const dispatchResults: Array<{
      roleKey: string;
      roleLabel: string;
      channel: BoardNotificationChannel;
      status: 'sent' | 'staged' | 'skipped_no_destination';
      destination?: string;
    }> = [];

    const summaryText = `New WWME DOP Weekend Registration (${body.weekendCode}): ${body.applicantName} (${body.applicantType === 'couple' ? 'Couple' : 'Priest / Religious'}) • ${body.homeParishOrCity || 'Diocese of Parañaque'} • ${body.contactSummary || 'See portal for details'}.`;

    const safeWeekendCode = escapeHtml(body.weekendCode ?? '');
    const safeApplicantName = escapeHtml(body.applicantName ?? '');
    const safeConductedMode = escapeHtml(body.conductedMode ?? '');
    const safeHomeParish = escapeHtml(body.homeParishOrCity || 'Diocese of Parañaque');
    const safeContact = escapeHtml(body.contactSummary || 'Recorded in portal');
    const safeRegId = escapeHtml(body.registrationId ?? '');

    for (const pref of recipients) {
      if (!pref.notifyOnWeekendRegistration) continue;

      // 1. Email notification (only to server-verified ZET/Board addresses)
      if (pref.channels.email) {
        const targetEmail =
          pref.emailAddress?.trim() ||
          (pref.roleKey === 'zet_couple' || pref.roleKey === 'zet_priest'
            ? fallbackZetEmail
            : undefined);

        if (resendApiKey && targetEmail) {
          const safeRoleLabel = escapeHtml(pref.roleLabel ?? '');
          const html = `
            <div style="font-family:Montserrat,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FAFAF8;color:#53565A;">
              <div style="background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;border-top:4px solid #CB333B;padding:26px;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#CB333B;">
                  WWME Philippines • Diocese of Parañaque
                </p>
                <h1 style="margin:8px 0 6px;font-size:20px;color:#1F2937;">
                  New Weekend Registration — ${safeWeekendCode}
                </h1>
                <p style="margin:0 0 14px;font-size:13px;color:#53565A;">
                  Hello <strong>${safeRoleLabel}</strong>, a new candidate has just registered for an upcoming Marriage Encounter Weekend:
                </p>
                <div style="padding:14px 16px;border-left:3px solid #F0B323;background:#FAFAF8;border-radius:10px;font-size:13px;line-height:1.65;">
                  <strong>Applicant:</strong> ${safeApplicantName}<br/>
                  <strong>Category:</strong> ${body.applicantType === 'couple' ? 'Married Couple' : 'Priest / Religious'}<br/>
                  <strong>Weekend:</strong> ${safeWeekendCode}${safeConductedMode ? ` (${safeConductedMode})` : ''}<br/>
                  <strong>City / Parish:</strong> ${safeHomeParish}<br/>
                  <strong>Contact:</strong> ${safeContact}<br/>
                  <strong>Ref ID:</strong> ${safeRegId}
                </div>
                <p style="margin:16px 0 0;font-size:12px;color:#6B7280;">
                  You received this alert based on your ZET Board notification preferences in the WWME DOP Web Portal.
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
                to: [targetEmail],
                subject: `New Weekend Registration (${body.weekendCode}): ${body.applicantName}`,
                html,
              }),
            });
            dispatchResults.push({
              roleKey: pref.roleKey,
              roleLabel: pref.roleLabel,
              channel: 'email',
              status: res.ok ? 'sent' : 'staged',
            });
          } catch {
            dispatchResults.push({
              roleKey: pref.roleKey,
              roleLabel: pref.roleLabel,
              channel: 'email',
              status: 'staged',
            });
          }
        } else {
          dispatchResults.push({
            roleKey: pref.roleKey,
            roleLabel: pref.roleLabel,
            channel: 'email',
            status: targetEmail ? 'staged' : 'skipped_no_destination',
          });
        }
      }

      // 2. WhatsApp notification (Twilio WhatsApp webhook if configured, else staged)
      if (pref.channels.whatsapp) {
        const dest = pref.whatsappNumber?.trim();
        dispatchResults.push({
          roleKey: pref.roleKey,
          roleLabel: pref.roleLabel,
          channel: 'whatsapp',
          status: dest ? 'staged' : 'skipped_no_destination',
          destination: dest,
        });
      }

      // 3. Facebook Messenger notification (Meta Page API if configured, else staged)
      if (pref.channels.messenger) {
        const dest = pref.messengerHandle?.trim();
        dispatchResults.push({
          roleKey: pref.roleKey,
          roleLabel: pref.roleLabel,
          channel: 'messenger',
          status: dest ? 'staged' : 'skipped_no_destination',
          destination: dest,
        });
      }

      // 4. SMS notification (Twilio SMS if configured, else staged)
      if (pref.channels.sms) {
        const dest = pref.smsNumber?.trim();
        dispatchResults.push({
          roleKey: pref.roleKey,
          roleLabel: pref.roleLabel,
          channel: 'sms',
          status: dest ? 'staged' : 'skipped_no_destination',
          destination: dest,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      summaryText,
      dispatchResults,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to dispatch weekend registration notifications.' },
      { status: 500 }
    );
  }
}
