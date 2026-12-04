import { connection, NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';
import {
  getFullProfilesForSession,
  isPortalStorageConfigured,
  mergeMemberSave,
  mergeVisitorSave,
  readPortalState,
  shapeStateForMember,
  shapeStateForPublic,
  writePortalState,
} from '@/lib/server/portal-state-store';

const NO_STORE = { 'Cache-Control': 'no-store, max-age=0' };

/**
 * GET /api/portal-state
 * - Signed-in members (valid HttpOnly session cookie): role-shaped shared
 *   portal state (password hashes and unauthorized sensitive slices removed).
 * - Visitors: names-only public directory so Sign In / Register keep working.
 */
export async function GET(request: Request) {
  await connection();

  if (!isPortalStorageConfigured()) {
    return NextResponse.json(
      { ok: true, configured: false, hasData: false },
      { headers: NO_STORE }
    );
  }

  const session = getSessionFromRequest(request);

  try {
    const { configured, backend, envelope } = await readPortalState();

    if (!session) {
      return NextResponse.json(
        {
          ok: true,
          configured,
          backend,
          scope: 'public',
          hasData: true,
          version: envelope?.version ?? 0,
          state: shapeStateForPublic(envelope?.state ?? null),
        },
        { headers: NO_STORE }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        configured,
        backend,
        scope: 'member',
        session: { email: session.email, role: session.role, profileId: session.profileId },
        hasData: Boolean(envelope),
        version: envelope?.version ?? 0,
        updatedAt: envelope?.updatedAt ?? null,
        updatedBy: envelope?.updatedBy ?? null,
        state: envelope ? shapeStateForMember(envelope.state, session) : null,
        // Brand-new cloud store: hand members the role-filtered directory
        seedProfiles: envelope ? undefined : getFullProfilesForSession(null, session),
      },
      { headers: NO_STORE }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'Unable to read cloud state.',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/portal-state
 * - Signed-in members: role-scoped merge into shared state (unauthorized slices
 *   and password hashes are protected on the server).
 * - Visitors: may only add brand-new pending registrations.
 */
export async function POST(request: Request) {
  await connection();

  if (!verifySameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: 'Cross-origin state updates are not allowed.' },
      { status: 403 }
    );
  }

  if (!isPortalStorageConfigured()) {
    return NextResponse.json({ ok: true, configured: false });
  }

  const session = getSessionFromRequest(request);

  try {
    const body = (await request.json()) as { state?: Record<string, unknown> };
    if (!body.state || typeof body.state !== 'object') {
      return NextResponse.json({ ok: false, error: 'Missing state payload.' }, { status: 400 });
    }

    const { envelope } = await readPortalState();
    const previousVersion = envelope?.version ?? 0;

    let nextState: Record<string, unknown> | null;
    let updatedBy: string;
    if (session) {
      nextState = mergeMemberSave(envelope?.state ?? null, body.state, session);
      updatedBy = session.email;
    } else {
      nextState = mergeVisitorSave(envelope?.state ?? null, body.state);
      updatedBy = 'public_registration';
      if (!nextState) {
        return NextResponse.json({
          ok: true,
          configured: true,
          scope: 'public',
          ignored: true,
          version: previousVersion,
        });
      }
    }

    const writeRes = await writePortalState(nextState, updatedBy, previousVersion);
    if (!writeRes.ok) {
      return NextResponse.json(
        { ok: false, configured: true, error: writeRes.error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      configured: true,
      scope: session ? 'member' : 'public',
      backend: writeRes.backend,
      version: writeRes.version,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        configured: true,
        error: err instanceof Error ? err.message : 'Unable to save cloud state.',
      },
      { status: 500 }
    );
  }
}
