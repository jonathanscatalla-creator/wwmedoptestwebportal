import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';
import {
  isPortalStorageConfigured,
  readPortalState,
  writePortalState,
} from '@/lib/server/portal-state-store';
import type { CommunityProfile } from '@/types/communio';

const ZET_ROLES = new Set(['zet_couple', 'zet_priest']);

/**
 * POST /api/zet/sanitize-legacy-pii
 * ZET-only RA 10173 Legacy PII Sanitization utility:
 * Strips any residential address where userProvidedAddress !== true and any
 * phone field where userProvidedPhone !== true. Never logs PII.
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
  if (session && !ZET_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only ZET leadership can run legacy PII sanitization.' },
      { status: 403 }
    );
  }

  if (!isPortalStorageConfigured()) {
    return NextResponse.json({
      ok: true,
      configured: false,
      mode: 'firestore_spark_client',
      sanitizedCount: 0,
      phonesRemoved: 0,
      addressesRemoved: 0,
    });
  }

  if (!session) {
    return NextResponse.json({ ok: false, error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const { envelope } = await readPortalState();
    if (!envelope?.state || !Array.isArray(envelope.state.communityProfiles)) {
      return NextResponse.json({
        ok: true,
        configured: true,
        sanitizedCount: 0,
        phonesRemoved: 0,
        addressesRemoved: 0,
      });
    }

    let sanitizedCount = 0;
    let phonesRemoved = 0;
    let addressesRemoved = 0;

    const state = { ...envelope.state };
    state.communityProfiles = (state.communityProfiles as CommunityProfile[]).map((p) => {
      let dirty = false;
      const cleaned: CommunityProfile = { ...p };

      if (cleaned.userProvidedAddress !== true && cleaned.homeAddress) {
        delete cleaned.homeAddress;
        delete cleaned.addressConsentTimestamp;
        cleaned.userProvidedAddress = false;
        addressesRemoved += 1;
        dirty = true;
      }

      if (
        cleaned.userProvidedPhone !== true &&
        (cleaned.husbandPhone ||
          cleaned.wifePhone ||
          cleaned.clergyPhone ||
          cleaned.survivingSpousePhone ||
          cleaned.emergencyContactPhone)
      ) {
        delete cleaned.husbandPhone;
        delete cleaned.wifePhone;
        delete cleaned.clergyPhone;
        delete cleaned.survivingSpousePhone;
        delete cleaned.emergencyContactPhone;
        delete cleaned.phoneConsentTimestamp;
        cleaned.userProvidedPhone = false;
        phonesRemoved += 1;
        dirty = true;
      }

      if (!dirty) return p;
      sanitizedCount += 1;
      cleaned.updatedAt = new Date().toISOString().slice(0, 10);
      return cleaned;
    });

    if (sanitizedCount > 0) {
      const writeRes = await writePortalState(state, session.email, envelope.version);
      if (!writeRes.ok) {
        return NextResponse.json(
          { ok: false, error: writeRes.error || 'Failed to persist legacy PII sanitization.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      sanitizedCount,
      phonesRemoved,
      addressesRemoved,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to sanitize legacy PII.',
      },
      { status: 500 }
    );
  }
}
