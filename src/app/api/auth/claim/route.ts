import { NextResponse } from 'next/server';

/**
 * Legacy self-service placeholder claiming is disabled under RA 10173.
 * Placeholder claiming requires an authenticated, leadership-issued 7-day
 * single-use invite link opened at `/claim?token=...`.
 */
export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      error:
        'Open self-service profile claiming is disabled. Please open the 7-day personal claim link issued by the ZET or Structure Secretariat and sign in with Google at /claim.',
    },
    { status: 403 }
  );
}
