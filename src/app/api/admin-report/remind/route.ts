import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';

const REMIND_ALLOWED_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_structure',
  'weekend_admin',
  'presenting_couple',
  'presenting_priest',
]);

/**
 * POST /api/admin-report/remind
 * Sends a Day+1 (or later) post-Weekend email prompt to the designated Admin Team
 * reminding them to submit the WWME Philippines Weekend Admin Report.
 * Uses Resend when RESEND_API_KEY is configured, or returns a ready-to-send email preview.
 */
export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const session = getSessionFromRequest(request);
  if (!session || !REMIND_ALLOWED_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only ZET, Pillar Coordinators, or Weekend Teams can send Admin Report reminders.' },
      { status: session ? 403 : 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      weekendCode?: string;
      weekendEndDate?: string;
      adminTeamName?: string;
      adminTeamEmail?: string;
      reportUrl?: string;
      daysAfterWeekend?: number;
    };

    const weekendCode = (body.weekendCode ?? 'WWME DOP Weekend').trim();
    const adminTeamName = (body.adminTeamName ?? 'Admin Team').trim();
    const adminTeamEmail = (body.adminTeamEmail ?? '').trim();
    const reportUrl = (body.reportUrl ?? 'https://portal.wwme.ph/weekend-admin-report').trim();
    const daysAfter = typeof body.daysAfterWeekend === 'number' ? body.daysAfterWeekend : 1;

    const subject = `Action Needed: Submit Weekend Admin Report for ${weekendCode}`;
    const textBody = `Dearest ${adminTeamName},

Praise God for the grace-filled completion of ${weekendCode}!

As the designated Admin Team for this Weekend, you are gently prompted (Day +${Math.max(
      1,
      daysAfter
    )} post-Weekend) to prepare and submit the official WWME Philippines Weekend Admin Report.

You may complete the report online or upload a legacy/scanned report (handwritten scan, PDF, spreadsheet, or Word document) directly here:
${reportUrl}

Once submitted, the two other presenting couples will review and concur (or suggest revisions) before final approval.

With love and gratitude,
WWME Philippines — Diocese of Parañaque Portal`;

    const resendKey = process.env.RESEND_API_KEY;
    const fromEmail =
      process.env.RESEND_FROM_EMAIL || 'WWME DOP Portal <onboarding@resend.dev>';

    if (resendKey && adminTeamEmail) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminTeamEmail],
          subject,
          text: textBody,
        }),
      });

      if (res.ok) {
        return NextResponse.json({
          ok: true,
          deliveryMode: 'resend',
          sentTo: adminTeamEmail,
          subject,
          sentAt: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({
      ok: true,
      deliveryMode: 'preview_ready',
      sentTo: adminTeamEmail || '(No email configured — copy draft below)',
      subject,
      textBody,
      sentAt: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Failed to dispatch Admin Team email reminder.' },
      { status: 400 }
    );
  }
}
