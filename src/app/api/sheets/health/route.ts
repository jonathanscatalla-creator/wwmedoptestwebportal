import { NextResponse } from 'next/server';
import {
  diagnoseFormsSheetSync,
  verifyFirebaseIdTokenFromRequest,
} from '@/lib/google-sheets-server';
import { getSessionFromRequest } from '@/lib/server/portal-session';

export const dynamic = 'force-dynamic';

const SHEETS_HEALTH_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'weekend_admin',
]);

/** GET /api/sheets/health — non-secret status of portal sign-up → Google Sheet sync (ZET / Pillar 1 only). */
export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  const firebaseCaller = session ? null : await verifyFirebaseIdTokenFromRequest(request);

  if (!session && !firebaseCaller) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required (ZET or Pillar 1 Weekend Coordinators only).' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (session && !SHEETS_HEALTH_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only Pillar 1 Weekend Coordinators and ZET can view Google Sheets sync health.' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    return NextResponse.json(await diagnoseFormsSheetSync(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, problem: err instanceof Error ? err.message : 'Unexpected error' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
