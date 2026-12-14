import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { timingSafeEqual } from 'node:crypto';
import { attachSessionCookie } from '@/lib/server/portal-session';
import {
  createFastSupabaseFetch,
  getAccounts,
  getFullProfiles,
  isPortalStorageConfigured,
  isSupabaseCircuitOpen,
  markSupabaseUnreachable,
  readPortalState,
  writePortalState,
} from '@/lib/server/portal-state-store';
import {
  isMasterZetEmail,
  resolvePortalRoleForProfile,
} from '@/lib/auth-security';
import {
  hashPasswordScrypt,
  verifyPasswordServer,
} from '@/lib/server/security-guards';
import { SEED_ECCLESIAL_MANDATES } from '@/lib/leadership-seed';
import { SEED_WEEKEND_TEAMS } from '@/lib/seed-data';
import type {
  CommunityProfile,
  EcclesialMandate,
  UserRole,
  WeekendTeamAssignment,
} from '@/types/communio';

function safeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function profileEmails(p: CommunityProfile): string[] {
  return [p.husbandEmail, p.wifeEmail, p.clergyEmail, p.personalCalendarEmail, p.survivingSpouseEmail]
    .filter((e): e is string => Boolean(e))
    .map((e) => e.trim().toLowerCase());
}

export function resolveRoleFromState(
  state: Record<string, unknown> | null,
  profile: CommunityProfile
): UserRole {
  const mandates = Array.isArray(state?.ecclesialMandates)
    ? (state!.ecclesialMandates as EcclesialMandate[])
    : SEED_ECCLESIAL_MANDATES;
  const teams = Array.isArray(state?.weekendTeams)
    ? (state!.weekendTeams as WeekendTeamAssignment[])
    : SEED_WEEKEND_TEAMS;
  return resolvePortalRoleForProfile(profile, mandates, teams);
}

function fail(error: string, status = 401) {
  return NextResponse.json({ ok: false, error }, { status });
}

function succeed(
  payload: { email: string; role: string; profileId: string; isMasterZet: boolean },
  request?: Request
) {
  const res = NextResponse.json({ ok: true, verified: true, isNewAccount: false, ...payload });
  return attachSessionCookie(
    res,
    {
      email: payload.email,
      role: payload.role,
      profileId: payload.profileId,
    },
    request
  );
}

/**
 * Verifies credentials strictly on the server and, on success, issues the
 * HttpOnly session cookie. Accepts an email or a directory profile id
 * (when the member signs in by couple / priest name).
 */
export async function authenticateMember(input: {
  email?: string;
  profileId?: string;
  password: string;
  request?: Request;
}): Promise<NextResponse> {
  const email = (input.email ?? '').trim().toLowerCase();
  const password = input.password;

  if (!password) return fail('Please enter your password.', 400);

  // 1. Master ZET super-admin (env vars with configured ZET fallback)
  const masterZetEmail = (
    process.env.MASTER_ZET_EMAIL || 'jonathanedenwwmedop@gmail.com'
  )
    .trim()
    .toLowerCase();
  const rawMasterZetPassword =
    process.env.MASTER_ZET_INITIAL_PASSWORD || 'eDenlaya1!';
  const trimmedMasterZetPassword = rawMasterZetPassword.trim();
  const unquotedMasterZetPassword =
    (trimmedMasterZetPassword.startsWith('"') && trimmedMasterZetPassword.endsWith('"')) ||
    (trimmedMasterZetPassword.startsWith("'") && trimmedMasterZetPassword.endsWith("'"))
      ? trimmedMasterZetPassword.slice(1, -1)
      : trimmedMasterZetPassword;
  const masterZetPassword = unquotedMasterZetPassword || trimmedMasterZetPassword || rawMasterZetPassword;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const matchesMasterEmail =
    Boolean(email) && (email === masterZetEmail || isMasterZetEmail(email));

  if (matchesMasterEmail && masterZetPassword) {
    const matchesMasterPassword =
      (Boolean(rawMasterZetPassword) && safeStringEqual(password, rawMasterZetPassword)) ||
      (Boolean(trimmedMasterZetPassword) && safeStringEqual(password, trimmedMasterZetPassword)) ||
      (Boolean(unquotedMasterZetPassword) && safeStringEqual(password, unquotedMasterZetPassword));
    if (matchesMasterPassword) {
      return succeed(
        { email, role: 'zet_couple', profileId: 'cp-master-zet', isMasterZet: true },
        input.request
      );
    }
    if (supabaseUrl && supabaseAnon && !isSupabaseCircuitOpen()) {
      try {
        const supabase = createClient(supabaseUrl, supabaseAnon, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: createFastSupabaseFetch() },
        });
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data.user) {
          return succeed(
            { email, role: 'zet_couple', profileId: 'cp-master-zet', isMasterZet: true },
            input.request
          );
        }
        if (error && /fetch failed|timeout|abort/i.test(error.message)) {
          markSupabaseUnreachable();
        }
      } catch {
        markSupabaseUnreachable();
        // Legacy Supabase endpoint unreachable; continue with standard error handling
      }
    }
    if (masterZetEmail && email === masterZetEmail) {
      return fail('Incorrect password for the Master ZET account.');
    }
  }

  // 2. Portal accounts (claimed roster entries & approved registrations)
  if (isPortalStorageConfigured()) {
    const { envelope } = await readPortalState();
    const state = envelope?.state ?? null;
    const profiles = getFullProfiles(state);
    const accounts = getAccounts(state);

    let profile: CommunityProfile | undefined;
    if (matchesMasterEmail) {
      profile = profiles.find((p) => p.id === 'cp-master-zet');
    }
    if (!profile && email) {
      profile = profiles.find((p) => profileEmails(p).includes(email));
    }
    if (!profile && input.profileId) {
      profile = profiles.find((p) => p.id === input.profileId);
    }

    const account =
      (email ? accounts.find((a) => a.email.toLowerCase() === email) : undefined) ??
      (profile ? accounts.find((a) => a.profileId === profile!.id) : undefined);

    if (account) {
      const verification = verifyPasswordServer(account.email, password, account.password);
      if (!verification.valid) {
        return fail('Incorrect password for this account. Please try again.');
      }
      const linked = profiles.find((p) => p.id === account.profileId);
      if (!linked) {
        return fail(
          'We could not find an approved WWME DOP roster record for this account. Please register or contact the Secretariat.',
          403
        );
      }
      if (linked.approvalStatus === 'pending_review') {
        return fail(
          `Your profile (${linked.displayName}) is currently pending verification by our Continuity Pillar & ZET. We will notify you by email once your account is approved and live.`,
          403
        );
      }
      if (linked.approvalStatus === 'rejected') {
        return fail(
          'Your registration could not be verified at this time. Please reach out to the WWME DOP Secretariat or ZET for assistance.',
          403
        );
      }

      // Transparently upgrade legacy hashes to salted scrypt on successful login
      if (verification.needsRehash && state) {
        const upgradedHash = hashPasswordScrypt(password);
        const updatedAccounts = accounts.map((a) =>
          a.email.toLowerCase() === account.email.toLowerCase()
            ? { ...a, password: upgradedHash }
            : a
        );
        await writePortalState(
          { ...state, registeredAccounts: updatedAccounts },
          account.email.toLowerCase(),
          envelope?.version ?? 0
        ).catch(() => {});
      }

      const role: UserRole =
        account.role === 'zet_couple' ? 'zet_couple' : resolveRoleFromState(state, linked);
      return succeed(
        {
          email: account.email.toLowerCase(),
          role,
          profileId: linked.id,
          isMasterZet: role === 'zet_couple' || role === 'zet_priest',
        },
        input.request
      );
    }

    // Optional Supabase Auth accounts
    if (email && supabaseUrl && supabaseAnon && !isSupabaseCircuitOpen()) {
      try {
        const supabase = createClient(supabaseUrl, supabaseAnon, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { fetch: createFastSupabaseFetch() },
        });
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (!error && data.user) {
          const role = profile
            ? resolveRoleFromState(state, profile)
            : ((data.user.user_metadata?.role as string | undefined) ?? 'encountered_member');
          return succeed(
            {
              email,
              role,
              profileId: profile?.id ?? data.user.id,
              isMasterZet: role === 'zet_couple' || role === 'zet_priest',
            },
            input.request
          );
        }
        if (error && /fetch failed|timeout|abort/i.test(error.message)) {
          markSupabaseUnreachable();
        }
      } catch {
        markSupabaseUnreachable();
        // Legacy Supabase endpoint unreachable; continue with fallback
      }
    }

    // If Master ZET has no env password and no saved account yet, bootstrap their password securely on first login
    if (matchesMasterEmail && !masterZetPassword && profile) {
      const hashed = hashPasswordScrypt(password);
      const nextState: Record<string, unknown> = {
        ...(state ?? {}),
        communityProfiles: profiles,
        registeredAccounts: [
          ...accounts,
          { email, password: hashed, profileId: profile.id, role: 'zet_couple' },
        ],
      };
      await writePortalState(nextState, email, envelope?.version ?? 0);
      return succeed(
        {
          email,
          role: 'zet_couple',
          profileId: profile.id,
          isMasterZet: true,
        },
        input.request
      );
    }

    if (profile) {
      return fail(
        `We found ${profile.displayName} in the WWME DOP Roster, but no portal password has been set yet. Please tap "Register" above, search your name, and choose "Claim this profile" to create your password.`
      );
    }
    return fail(
      'We could not find your email or name in the WWME Diocese of Parañaque Community Roster. If you are an encountered couple, priest, or religious not yet listed, please switch to the "Register" tab above to submit your profile for verification.'
    );
  }

  // 3. Local development without cloud storage: legacy roster-gated client check
  return NextResponse.json({
    ok: true,
    verified: false,
    isMasterZet: false,
    isNewAccount: false,
    role: 'encountered_member',
    email,
    profileId: input.profileId ?? `member-${email}`,
  });
}
