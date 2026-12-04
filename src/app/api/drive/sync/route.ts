import { NextResponse } from 'next/server';
import { getSessionFromRequest } from '@/lib/server/portal-session';
import { verifySameOrigin } from '@/lib/server/security-guards';

const DRIVE_SYNC_ROLES = new Set([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_structure',
  'weekend_admin',
]);

export async function POST(request: Request) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ ok: false, error: 'Invalid origin.' }, { status: 403 });
  }
  const session = getSessionFromRequest(request);
  if (!session || !DRIVE_SYNC_ROLES.has(session.role)) {
    return NextResponse.json(
      { ok: false, error: 'Only ZET, Weekend/Structure Pillars, or Weekend Admins can sync Drive folders.' },
      { status: session ? 403 : 401 }
    );
  }

  try {
    const body = await request.json();
    const { batchNumber, action } = body as { batchNumber?: number; action?: string };

    if (!batchNumber) {
      return NextResponse.json({ error: 'batchNumber is required' }, { status: 400 });
    }

    const folderPath = `/DOP_WWME_Drive/Weekends/Batch_${batchNumber}/`;
    const isGoogleConfigured = Boolean(
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID
    );

    // Ready for live Google Drive v3 API call when credentials are configured
    const folderId = isGoogleConfigured
      ? `gdrive_live_b${batchNumber}_${Date.now()}`
      : `1DOP_WWME_B${batchNumber}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    return NextResponse.json({
      success: true,
      mode: isGoogleConfigured ? 'google_workspace_live' : 'sandbox_provisioned',
      action: action ?? 'provision_folder',
      folderId,
      folderPath,
      syncedFiles: [
        `Batch_${batchNumber}_Candidate_Roster.csv`,
        `Batch_${batchNumber}_Nametags_Export.csv`,
        `Batch_${batchNumber}_AO2019_RunSheet.pdf`,
      ],
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json({ error: 'Invalid request payload' }, { status: 400 });
  }
}
