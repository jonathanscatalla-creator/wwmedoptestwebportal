import { randomUUID } from 'node:crypto';
import { NextResponse, connection } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { PILLAR_ACCESS_RIGHTS } from '@/lib/pillar-rights';
import {
  signPillarInviteToken,
  verifyPillarInviteToken,
  type SignedPillarInvitePayload,
} from '@/lib/pillar-invite-token';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { isZetRole } from '@/lib/profile-privacy';
import { escapeHtml, verifySameOrigin } from '@/lib/server/security-guards';
import type {
  CanonicalPillar,
  PillarInvitationStatus,
  PillarInviteDeliveryMode,
  ProfileEntityType,
} from '@/types/communio';

const VALID_PILLARS: CanonicalPillar[] = [
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
];

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function resolveOrigin(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  const proto = request.headers.get('x-forwarded-proto') || 'https';
  if (host) return `${proto}://${host}`;
  return 'https://wwmedoptestwebportal.vercel.app';
}

function buildInvitationHtml(params: {
  inviteeName: string;
  pillarTitle: string;
  pillarSubtitle: string;
  rights: string[];
  inviteUrl: string;
  invitedBy: string;
  personalNote?: string;
}): string {
  const safeInvitee = escapeHtml(params.inviteeName);
  const safeTitle = escapeHtml(params.pillarTitle);
  const safeSubtitle = escapeHtml(params.pillarSubtitle);
  const safeInvitedBy = escapeHtml(params.invitedBy);
  const safeUrl = escapeHtml(params.inviteUrl);
  const rightsHtml = params.rights
    .map((r) => `<li style="margin:6px 0;color:#53565A;font-size:13px;">${escapeHtml(r)}</li>`)
    .join('');
  const noteBlock = params.personalNote
    ? `<div style="margin:16px 0;padding:12px 14px;border-left:3px solid #F0B323;background:#FAFAF8;border-radius:8px;font-size:13px;color:#53565A;">
         <strong>Personal Note from ${safeInvitedBy}:</strong><br/>${escapeHtml(params.personalNote)}
       </div>`
    : '';

  return `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#FAFAF8;color:#53565A;">
    <div style="background:#FFFFFF;border-radius:16px;border:1px solid #E5E7EB;border-top:4px solid #CB333B;padding:28px;">
      <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#CB333B;">
        Worldwide Marriage Encounter • Diocese of Parañaque
      </p>
      <h1 style="margin:8px 0 6px;font-size:22px;color:#1F2937;">
        You Are Invited to Serve as ${safeTitle}
      </h1>
      <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#53565A;">
        Dearest <strong>${safeInvitee}</strong>,<br/><br/>
        The Zone Ecclesial Team (<strong>${safeInvitedBy}</strong>) has invited you to take on the role of
        <strong>${safeTitle}</strong> (${safeSubtitle}) in the WWME Philippines Web Portal (DOP).
      </p>
      ${noteBlock}
      <div style="margin:18px 0;padding:14px 16px;background:#F5F5F3;border-radius:12px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;text-transform:uppercase;color:#53565A;">
          Portal Access Rights Included:
        </p>
        <ul style="margin:0;padding-left:18px;">${rightsHtml}</ul>
      </div>
      <div style="margin:24px 0;text-align:center;">
        <a href="${safeUrl}"
           style="display:inline-block;padding:13px 26px;background:#CB333B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;border-radius:999px;">
          Create Account &amp; Accept Pillar Role →
        </a>
      </div>
      <p style="margin:0;font-size:12px;color:#6B7280;line-height:1.5;">
        Already have a WWME DOP portal account? Clicking the button above also lets you sign in with your existing account to activate your Pillar access rights.<br/><br/>
        If the button does not open, copy and paste this link into your browser:<br/>
        <span style="word-break:break-all;color:#00777F;">${safeUrl}</span>
      </p>
    </div>
  </div>`;
}

/**
 * GET /api/invites/pillar?token=...
 * Verifies a Pillar invitation token (DB-backed if Supabase is configured,
 * with cryptographic HMAC-SHA256 verification fallback across devices).
 */
export async function GET(request: Request) {
  await connection();
  const { searchParams } = new URL(request.url);
  const token = (searchParams.get('token') ?? '').trim();

  if (!token) {
    return NextResponse.json(
      { ok: false, error: 'Missing invitation token.' },
      { status: 400 }
    );
  }

  const verified = verifyPillarInviteToken(token);
  if (!verified.valid) {
    return NextResponse.json({ ok: false, error: verified.reason }, { status: 400 });
  }

  // Check Supabase DB status if available (e.g., to detect revoked or already accepted invites)
  const supabase = getSupabaseAdmin();
  let dbStatus: PillarInvitationStatus = 'pending';
  let acceptedAt: string | undefined;

  if (supabase) {
    const { data } = await supabase
      .from('pillar_invitations')
      .select('status, accepted_at, expires_at')
      .eq('token', token)
      .maybeSingle();

    if (data) {
      const rowStatus = data.status as PillarInvitationStatus;
      dbStatus = rowStatus;
      acceptedAt = data.accepted_at ?? undefined;
      if (rowStatus === 'revoked') {
        return NextResponse.json(
          { ok: false, error: 'This Pillar invitation has been revoked by the ZET.' },
          { status: 410 }
        );
      }
    }
  }

  const pillarMeta = PILLAR_ACCESS_RIGHTS[verified.payload.assignedRole];

  return NextResponse.json({
    ok: true,
    invitation: {
      ...verified.payload,
      status: dbStatus,
      acceptedAt,
      pillarTitle: pillarMeta.title,
      pillarSubtitle: pillarMeta.subtitle,
      accessRights: pillarMeta.rights,
    },
  });
}

/**
 * POST /api/invites/pillar
 * Creates a ZET Pillar email invitation, signs the onboarding link, stores it
 * in Supabase (if configured), and dispatches an HTML email via Resend (if configured).
 */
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
      { ok: false, error: 'Only the Zone Ecclesial Team (ZET) can issue Pillar invitations.' },
      { status: session ? 403 : 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      entityType?: ProfileEntityType;
      inviteeName?: string;
      email?: string;
      secondaryEmail?: string;
      homeParish?: string;
      assignedRole?: CanonicalPillar;
      personalNote?: string;
      invitedBy?: string;
    };

    const entityType: ProfileEntityType =
      body.entityType === 'clergy_religious' ? 'clergy_religious' : 'couple';
    const inviteeName = (body.inviteeName ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const secondaryEmail = (body.secondaryEmail ?? '').trim().toLowerCase() || undefined;
    const homeParish = (body.homeParish ?? '').trim();
    const assignedRole = body.assignedRole;
    const personalNote = (body.personalNote ?? '').trim() || undefined;
    const invitedBy = (body.invitedBy ?? 'Zone Ecclesial Team (ZET)').trim();

    if (!inviteeName) {
      return NextResponse.json(
        { ok: false, error: 'Please enter the couple or priest/religious name.' },
        { status: 400 }
      );
    }
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid primary email address.' },
        { status: 400 }
      );
    }
    if (!assignedRole || !VALID_PILLARS.includes(assignedRole)) {
      return NextResponse.json(
        { ok: false, error: 'Please select a valid Canonical Pillar role.' },
        { status: 400 }
      );
    }

    const id = randomUUID();
    const now = new Date();
    const expires = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const payload: SignedPillarInvitePayload = {
      id,
      entityType,
      inviteeName,
      email,
      secondaryEmail,
      homeParish,
      assignedRole,
      personalNote,
      invitedBy,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
    };

    const token = signPillarInviteToken(payload);
    const origin = resolveOrigin(request);
    const inviteUrl = `${origin}/invite/pillar?token=${encodeURIComponent(token)}`;
    const pillarMeta = PILLAR_ACCESS_RIGHTS[assignedRole];

    let deliveryMode: PillarInviteDeliveryMode = 'manual_link';
    let emailError: string | undefined;

    // 1. Attempt live email delivery via Resend REST API if RESEND_API_KEY is configured
    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    if (resendApiKey) {
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() ||
        'WWME DOP Portal <onboarding@resend.dev>';
      const recipients = secondaryEmail ? [email, secondaryEmail] : [email];
      try {
        const res = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddress,
            to: recipients,
            subject: `WWME DOP Invitation: Serve as ${pillarMeta.title}`,
            html: buildInvitationHtml({
              inviteeName,
              pillarTitle: pillarMeta.title,
              pillarSubtitle: pillarMeta.subtitle,
              rights: pillarMeta.rights,
              inviteUrl,
              invitedBy,
              personalNote,
            }),
          }),
        });
        if (res.ok) {
          deliveryMode = 'resend';
        } else {
          const errText = await res.text().catch(() => '');
          emailError = `Email service returned ${res.status}. You can still share the invite link directly below.`;
          console.error('Resend Pillar invite failed:', res.status, errText);
        }
      } catch (err) {
        emailError = 'Could not reach email service. Share the direct invite link below.';
        console.error('Resend Pillar invite error:', err);
      }
    }

    // 2. Persist to Supabase pillar_invitations if configured
    const supabase = getSupabaseAdmin();
    if (supabase) {
      await supabase.from('pillar_invitations').insert({
        id,
        token,
        entity_type: entityType,
        invitee_name: inviteeName,
        email,
        secondary_email: secondaryEmail ?? null,
        home_parish: homeParish,
        assigned_role: assignedRole,
        personal_note: personalNote ?? null,
        invited_by: invitedBy,
        status: 'pending',
        delivery_mode: deliveryMode,
        expires_at: expires.toISOString(),
      });
    }

    const emailSubject = `WWME DOP Invitation: Serve as ${pillarMeta.title}`;
    const emailBody = [
      `Dearest ${inviteeName},`,
      '',
      `The Zone Ecclesial Team (${invitedBy}) invites you to serve as ${pillarMeta.title} (${pillarMeta.subtitle}) in the WWME Philippines Web Portal (Diocese of Parañaque).`,
      personalNote ? `\nPersonal note from ZET: "${personalNote}"` : '',
      '',
      'Click the link below to create your portal account (or sign in to your existing account) and accept your Pillar access rights:',
      inviteUrl,
      '',
      'Live your best life in love,',
      invitedBy,
    ]
      .filter((line) => line !== undefined)
      .join('\n');

    const ccParam = secondaryEmail ? `&cc=${encodeURIComponent(secondaryEmail)}` : '';
    const mailtoHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
      emailSubject
    )}${ccParam}&body=${encodeURIComponent(emailBody)}`;

    return NextResponse.json({
      ok: true,
      invitation: {
        ...payload,
        token,
        inviteUrl,
        status: 'pending' as const,
        deliveryMode,
      },
      emailSent: deliveryMode === 'resend',
      emailError,
      mailtoHref,
      emailBody,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to create Pillar invitation.' },
      { status: 400 }
    );
  }
}
