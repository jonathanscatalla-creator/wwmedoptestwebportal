import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { getRuntimeFallbackSecret } from '@/lib/server/security-guards';
import type { CanonicalPillar, ProfileEntityType } from '@/types/communio';

export interface SignedPillarInvitePayload {
  id: string;
  entityType: ProfileEntityType;
  inviteeName: string;
  email: string;
  secondaryEmail?: string;
  homeParish: string;
  assignedRole: CanonicalPillar;
  personalNote?: string;
  invitedBy: string;
  createdAt: string;
  expiresAt: string;
}

const VALID_PILLAR_ROLES: CanonicalPillar[] = [
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
];

function getInviteSigningSecret(): string {
  return (
    process.env.PILLAR_INVITE_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.MASTER_ZET_INITIAL_PASSWORD?.trim() ||
    getRuntimeFallbackSecret('invite')
  );
}

/**
 * Signs a Pillar invitation payload with HMAC-SHA256 so invited couples/priests
 * can open their email link on ANY device and have their assigned Pillar role
 * cryptographically verified even when running in preview mode without a live DB.
 */
export function signPillarInviteToken(payload: SignedPillarInvitePayload): string {
  const nonce = randomBytes(6).toString('hex');
  const envelope = { ...payload, nonce };
  const encoded = Buffer.from(JSON.stringify(envelope), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getInviteSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyPillarInviteToken(
  token: string
): { valid: true; payload: SignedPillarInvitePayload } | { valid: false; reason: string } {
  if (!token || !token.includes('.')) {
    return { valid: false, reason: 'Invalid invitation link format.' };
  }
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) {
    return { valid: false, reason: 'Incomplete invitation token.' };
  }

  const expectedSig = createHmac('sha256', getInviteSigningSecret())
    .update(encoded)
    .digest('base64url');

  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !timingSafeEqual(bufA, bufB)) {
    return { valid: false, reason: 'Invitation signature could not be verified.' };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SignedPillarInvitePayload;

    if (!parsed.email || !parsed.inviteeName || !VALID_PILLAR_ROLES.includes(parsed.assignedRole)) {
      return { valid: false, reason: 'Invitation payload is missing required Pillar fields.' };
    }

    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() < Date.now()) {
      return { valid: false, reason: 'This Pillar invitation link has expired. Please request a fresh invite from the ZET.' };
    }

    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, reason: 'Unable to decode invitation token.' };
  }
}
