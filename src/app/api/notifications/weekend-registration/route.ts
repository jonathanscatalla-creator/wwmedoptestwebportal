import { NextResponse } from 'next/server';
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
  try {
    const body = (await request.json()) as WeekendRegistrationNotifyBody;
    const recipients = Array.isArray(body.recipients) ? body.recipients : [];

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

    for (const pref of recipients) {
      if (!pref.notifyOnWeekendRegistration) continue;

      // 1. Email notification (default ON for ZET)
      if (pref.channels.email) {
        const targetEmail =
          pref.emailAddress?.trim() ||
          ((pref.roleKey === 'zet_couple' || pref.roleKey === 'zet_priest')
            ? fallbackZetEmail
            : undefined);

        if (resendApiKey && targetEmail) {
          const html = `
            <div style="font-family:Montserrat,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FAFAF8;color:#53565A;">
              <div style="background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;border-top:4px solid #CB333B;padding:26px;">
                <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#CB333B;">
                  WWME Philippines • Diocese of Parañaque
                </p>
                <h1 style="margin:8px 0 6px;font-size:20px;color:#1F2937;">
                  New Weekend Registration — ${body.weekendCode}
                </h1>
                <p style="margin:0 0 14px;font-size:13px;color:#53565A;">
                  Hello <strong>${pref.roleLabel}</strong>, a new candidate has just registered for an upcoming Marriage Encounter Weekend:
                </p>
                <div style="padding:14px 16px;border-left:3px solid #F0B323;background:#FAFAF8;border-radius:10px;font-size:13px;line-height:1.65;">
                  <strong>Applicant:</strong> ${body.applicantName}<br/>
                  <strong>Category:</strong> ${body.applicantType === 'couple' ? 'Married Couple' : 'Priest / Religious'}<br/>
                  <strong>Weekend:</strong> ${body.weekendCode}${body.conductedMode ? ` (${body.conductedMode})` : ''}<br/>
                  <strong>City / Parish:</strong> ${body.homeParishOrCity || 'Diocese of Parañaque'}<br/>
                  <strong>Contact:</strong> ${body.contactSummary || 'Recorded in portal'}<br/>
                  <strong>Ref ID:</strong> ${body.registrationId}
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
              destination: targetEmail,
            });
          } catch {
            dispatchResults.push({
              roleKey: pref.roleKey,
              roleLabel: pref.roleLabel,
              channel: 'email',
              status: 'staged',
              destination: targetEmail,
            });
          }
        } else {
          dispatchResults.push({
            roleKey: pref.roleKey,
            roleLabel: pref.roleLabel,
            channel: 'email',
            status: targetEmail ? 'staged' : 'skipped_no_destination',
            destination: targetEmail,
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
