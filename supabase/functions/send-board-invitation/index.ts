// Supabase Edge Function: send-board-invitation
// Dispatches a branded WWME Philippines Zone Board discernment invitation email
// with a secure one-click acceptance link via Resend.

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendBoardInvitationPayload {
  toEmail: string;
  coupleName: string;
  roleLabel: string;
  customMessage: string;
  invitedBy: string;
  acceptUrl: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as SendBoardInvitationPayload;
    const resendApiKey = Deno.env.get('RESEND_API_KEY');
    const fromEmail =
      Deno.env.get('BOARD_INVITE_FROM_EMAIL') ||
      'WWME Diocese of Parañaque <onboarding@resend.dev>';

    if (!body.toEmail || !body.acceptUrl) {
      return new Response(
        JSON.stringify({ ok: false, error: 'Missing toEmail or acceptUrl.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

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
            🏛️ ${body.roleLabel}
          </div>
          <div style="margin:12px 0 20px;padding:16px;border-left:3px solid #F0B323;background:#FAFAF8;border-radius:10px;font-size:14px;line-height:1.65;color:#53565A;white-space:pre-line;">
            ${body.customMessage}
          </div>
          <p style="margin:0 0 20px;font-size:13px;color:#53565A;">
            With love and prayers,<br/>
            <strong>${body.invitedBy}</strong><br/>
            Zone Ecclesial Team — WWME Diocese of Parañaque
          </p>
          <div style="margin:24px 0;text-align:center;">
            <a href="${body.acceptUrl}"
               style="display:inline-block;padding:13px 28px;background:#CB333B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;border-radius:999px;">
              🕊️ Respond to Board Invitation →
            </a>
          </div>
          <p style="margin:0;font-size:12px;color:#6B7280;line-height:1.5;">
            Or copy and paste this direct link into your browser:<br/>
            <span style="word-break:break-all;color:#00777F;">${body.acceptUrl}</span>
          </p>
        </div>
      </div>
    `;

    if (!resendApiKey) {
      return new Response(
        JSON.stringify({
          ok: true,
          deliveryMode: 'manual_link',
          message: 'RESEND_API_KEY not configured; invitation link generated for sharing.',
          acceptUrl: body.acceptUrl,
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [body.toEmail],
        subject: `A Calling to Servant Leadership — ${body.roleLabel} (WWME DOP)`,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      return new Response(
        JSON.stringify({ ok: false, error: errText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const data = await res.json();
    return new Response(
      JSON.stringify({ ok: true, deliveryMode: 'email', id: data.id, acceptUrl: body.acceptUrl }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ ok: false, error: String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
