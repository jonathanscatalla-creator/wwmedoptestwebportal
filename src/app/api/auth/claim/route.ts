import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { hashAccountPassword } from '@/lib/auth-security';
import { authenticateMember, profileEmails, resolveRoleFromState } from '@/lib/server/member-auth';
import {
  getAccounts,
  getFullProfiles,
  isPortalStorageConfigured,
  readPortalState,
  writePortalState,
} from '@/lib/server/portal-state-store';

/**
 * POST /api/auth/claim — a roster member claims their existing directory
 * entry and sets a password. Done entirely on the server so nobody can attach
 * an account to someone else's roster profile from the browser.
 */
export async function POST(request: Request) {
  await connection();
  try {
    const body = (await request.json()) as {
      profileId?: string;
      email?: string;
      password?: string;
    };
    const profileId = (body.profileId ?? '').trim();
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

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
      // Local development without cloud storage: browser-only claim flow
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
            husbandEmail:
              p.entityType === 'couple' && !p.husbandEmail && !p.wifeEmail ? email : p.husbandEmail,
            clergyEmail: p.entityType !== 'couple' && !p.clergyEmail ? email : p.clergyEmail,
            updatedAt: nowIso.slice(0, 10),
          }
        : p
    );
    const notifications = Array.isArray(state.portalNotifications)
      ? (state.portalNotifications as unknown[])
      : [];
    const nextState: Record<string, unknown> = {
      ...state,
      communityProfiles: nextProfiles,
      registeredAccounts: [
        ...accounts,
        { email, password: hashAccountPassword(email, password), profileId: profile.id, role },
      ],
      portalNotifications: [
        {
          id: `notif-claim-reg-${Date.now()}`,
          recipientRoles: ['zet_couple', 'zet_priest'],
          eventType: 'profile_change',
          title: `Roster Claimed & New Account: ${profile.displayName}`,
          message: `${profile.displayName} (${email}) claimed their WWME DOP roster entry and registered a new portal account.`,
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

    // Sign the member in immediately (sets the HttpOnly session cookie)
    return await authenticateMember({ email, password });
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid claim request.' }, { status: 400 });
  }
}
