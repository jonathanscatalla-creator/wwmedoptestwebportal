import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { isZetRole } from '@/lib/profile-privacy';
import { escapeHtml, verifySameOrigin } from '@/lib/server/security-guards';

function resolveOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  if (host) return `${proto}://${host}`;
  return 'https://wwmedoptestwebportal.vercel.app';
}

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin invitation requests are not allowed.' },
      { status: 403 }
    );
  }
  const session = getSessionFromRequest(request);
  if (!session || !isZetRole(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only the Zone Ecclesial Team (ZET) can dispatch Zone Board invitations.' },
      { status: session ? 403 : 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      toEmail?: string;
      coupleName?: string;
      roleLabel?: string;
      customMessage?: string;
      invitedBy?: string;
      invitationToken?: string;
    };

    const token = (body.invitationToken ?? '').trim();
    const coupleName = (body.coupleName ?? '').trim() || 'Beloved Couple';
    const roleLabel = (body.roleLabel ?? '').trim() || 'Zone Board Servant Leader';
    const customMessage = (body.customMessage ?? '').trim();
    const invitedBy = (body.invitedBy ?? '').trim() || 'Zone Ecclesial Team (WWME DOP)';
    const toEmail = (body.toEmail ?? '').trim();

    if (!token) {
      return NextResponse.json(
        { ok: false, error: 'Missing invitationToken.' },
        { status: 400 }
      );
    }

    const origin = resolveOrigin(request);
    const acceptUrl = `${origin}/invitations/board/${encodeURIComponent(token)}`;
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const fromEmail =
      process.env.BOARD_INVITE_FROM_EMAIL?.trim() ||
      process.env.PILLAR_INVITE_FROM_EMAIL?.trim() ||
      'WWME Diocese of Parañaque <onboarding@resend.dev>';

    if (!resendApiKey || !toEmail) {
      return NextResponse.json({
        ok: true,
        deliveryMode: 'in_app_and_link',
        acceptUrl,
        note: !toEmail
          ? 'In-app invitation staged. No email address on file for this couple — share the direct acceptance link.'
          : 'In-app invitation staged and direct acceptance link generated (email provider not configured in preview).',
      });
    }

    const safeRoleLabel = escapeHtml(roleLabel);
    const safeCustomMessage = escapeHtml(customMessage);
    const safeInvitedBy = escapeHtml(invitedBy);
    const safeCoupleName = escapeHtml(coupleName);
    const safeAcceptUrl = escapeHtml(acceptUrl);

    const html = `
      <div style="font-family:Montserrat,Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FAFAF8;color:#53565A;">
        <div style="background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;border-top:4px solid #CB333B;padding:28px;">
          <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#CB333B;">
            Worldwide Marriage Encounter • Diocese of Parañaque
          </p>
          <h1 style="margin:10px 0 6px;font-size:22px;color:#1F2937;">
            A Calling to Servant Leadership
          </h1>
          <div style="display:inline-block;margin:8px 0 16px;padding:6px 14px;border-radius:999px;background:#FFF7E0;border:1px solid #F0B323;color:#7A5800;font-size:12px;font-weight:700;">
            🏛️ ${safeRoleLabel}
          </div>
          <div style="margin:12px 0 20px;padding:16px;border-left:3px solid #F0B323;background:#FAFAF8;border-radius:10px;font-size:14px;line-height:1.65;color:#53565A;white-space:pre-line;">
            ${safeCustomMessage}
          </div>
          <p style="margin:0 0 20px;font-size:13px;color:#53565A;">
            With love and prayers,<br/>
            <strong>${safeInvitedBy}</strong><br/>
            Zone Ecclesial Team — WWME Diocese of Parañaque
          </p>
          <div style="margin:24px 0;text-align:center;">
            <a href="${safeAcceptUrl}"
               style="display:inline-block;padding:13px 28px;background:#CB333B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;border-radius:999px;">
              🕊️ Respond to Board Invitation →
            </a>
          </div>
          <p style="margin:0;font-size:12px;color:#6B7280;line-height:1.5;">
            Dearest ${safeCoupleName}, you can also sign in directly to the WWME DOP Web Portal — your invitation will welcome you right away.<br/><br/>
            Direct acceptance link:<br/>
            <span style="word-break:break-all;color:#00777F;">${safeAcceptUrl}</span>
          </p>
        </div>
      </div>
    `;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `A Calling to Servant Leadership — ${roleLabel} (WWME DOP)`,
        html,
      }),
    });

    if (!resendRes.ok) {
      return NextResponse.json({
        ok: true,
        deliveryMode: 'in_app_and_link',
        acceptUrl,
        note: 'In-app invitation staged. Email provider returned an error, so you may share the direct link below.',
      });
    }

    return NextResponse.json({
      ok: true,
      deliveryMode: 'email',
      acceptUrl,
      note: `Official invitation email dispatched to ${toEmail} and staged in-app.`,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to dispatch board invitation.' },
      { status: 500 }
    );
  }
}
