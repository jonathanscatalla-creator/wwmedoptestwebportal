import { NextResponse } from 'next/server';
import { diagnoseFormsSheetSync } from '@/lib/google-sheets-server';

export const dynamic = 'force-dynamic';

/** GET /api/sheets/health — non-secret status of portal sign-up → Google Sheet sync. */
export async function GET() {
  try {
    return NextResponse.json(await diagnoseFormsSheetSync(), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, problem: err instanceof Error ? err.message : 'Unexpected error' },
      { status: 500 }
    );
  }
}
