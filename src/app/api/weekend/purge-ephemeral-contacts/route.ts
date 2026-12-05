import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';
import {
  isPortalStorageConfigured,
  readPortalState,
  writePortalState,
} from '@/lib/server/portal-state-store';
import type { CandidateCouple, CommunityProfile, WeekendBatch, WeekendRosterEntry } from '@/types/communio';

const PURGE_AUTHORIZED_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'weekend_admin',
]);

/**
 * POST /api/weekend/purge-ephemeral-contacts
 * RA 10173 Data Minimization: strips temporary participant phone numbers and
 * carpool/residential addresses after a Weekend concludes (unless the participant
 * explicitly set retainPhonePostWeekend: true). Records only counts in audit logs.
 */
export async function POST(request: Request) {
  await connection();

  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin requests are not allowed.' },
      { status: 403 }
    );
  }

  const session = getSessionFromRequest(request);
  if (session && !PURGE_AUTHORIZED_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only Pillar 1 (Weekend), Weekend Admin, or ZET can purge Weekend contacts.' },
      { status: 403 }
    );
  }

  let weekendId = '';
  try {
    const body = (await request.json()) as { weekendId?: string };
    weekendId = typeof body.weekendId === 'string' ? body.weekendId.trim() : '';
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request payload.' }, { status: 400 });
  }

  if (!weekendId) {
    return NextResponse.json({ ok: false, error: 'Missing weekendId.' }, { status: 400 });
  }

  if (!isPortalStorageConfigured()) {
    return NextResponse.json({
      ok: true,
      configured: false,
      mode: 'firestore_spark_client',
      weekendId,
      purgedCandidates: 0,
      purgedProfiles: 0,
    });
  }

  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const { envelope } = await readPortalState();
    if (!envelope?.state) {
      return NextResponse.json({
        ok: true,
        configured: true,
        weekendId,
        purgedCandidates: 0,
        purgedProfiles: 0,
      });
    }

    const state = { ...envelope.state };
    const weekends = Array.isArray(state.weekends) ? (state.weekends as WeekendBatch[]) : [];
    const targetWeekend = weekends.find((w) => w.id === weekendId);
    const rosters = Array.isArray(state.weekendRosters)
      ? (state.weekendRosters as WeekendRosterEntry[])
      : [];
    const rosterProfileIds = new Set(
      rosters.filter((r) => r.weekendId === weekendId).map((r) => r.participantId)
    );

    let purgedCandidates = 0;
    let purgedProfiles = 0;

    if (Array.isArray(state.candidates)) {
      state.candidates = (state.candidates as CandidateCouple[]).map((c) => {
        if (c.weekendId !== weekendId || c.retainPhonePostWeekend === true) return c;
        if (!c.contactNumber && !c.carpoolPickupAddress) return c;
        purgedCandidates += 1;
        return {
          ...c,
          contactNumber: '',
          carpoolPickupAddress: undefined,
          userProvidedPhone: false,
          userProvidedAddress: false,
        };
      });
    }

    if (Array.isArray(state.communityProfiles)) {
      state.communityProfiles = (state.communityProfiles as CommunityProfile[]).map((p) => {
        const belongsToBatch =
          rosterProfileIds.has(p.id) ||
          (targetWeekend &&
            typeof p.batchNumber === 'number' &&
            p.batchNumber === targetWeekend.batchNumber);
        if (!belongsToBatch || p.retainPhonePostWeekend === true) return p;

        const hasEphemeral = Boolean(
          p.husbandPhone || p.wifePhone || p.clergyPhone || p.homeAddress
        );
        if (!hasEphemeral) return p;

        purgedProfiles += 1;
        const cleaned: CommunityProfile = { ...p };
        delete cleaned.husbandPhone;
        delete cleaned.wifePhone;
        delete cleaned.clergyPhone;
        delete cleaned.homeAddress;
        delete cleaned.phoneConsentTimestamp;
        delete cleaned.addressConsentTimestamp;
        cleaned.userProvidedPhone = false;
        cleaned.userProvidedAddress = false;
        cleaned.updatedAt = new Date().toISOString().slice(0, 10);
        return cleaned;
      });
    }

    if (purgedCandidates + purgedProfiles > 0) {
      const writeRes = await writePortalState(state, session.email, envelope.version);
      if (!writeRes.ok) {
        return NextResponse.json(
          { ok: false, error: writeRes.error || 'Failed to persist contact purge.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      weekendId,
      purgedCandidates,
      purgedProfiles,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to purge Weekend ephemeral contacts.',
      },
      { status: 500 }
    );
  }
}
