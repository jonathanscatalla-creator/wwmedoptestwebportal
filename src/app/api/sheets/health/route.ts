import { NextResponse } from 'next/server';
import {
  diagnoseFormsSheetSync,
  resolveVerifiedCaller,
} from '@/lib/google-sheets-server';

export const dynamic = 'force-dynamic';

const SHEETS_HEALTH_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'weekend_admin',
]);

/** GET /api/sheets/health — non-secret status of portal sign-up → Google Sheet sync (ZET / Pillar 1 only). */
export async function GET(request: Request) {
  const caller = await resolveVerifiedCaller(request);

  if (!caller) {
    return NextResponse.json(
      { ok: false, error: 'Authentication required (ZET or Pillar 1 Weekend Coordinators only).' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (!caller.role || !SHEETS_HEALTH_ROLES.has(caller.role)) {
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
