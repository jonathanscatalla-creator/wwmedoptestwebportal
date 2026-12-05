import type { CommunityProfile } from '@/types/communio';

/**
 * Personal / contact fields that must never be sent to a browser that is not
 * signed in (and are never compiled into the public JavaScript bundle).
 * Public visitors only see names, entity type, approval & claim status so the
 * Sign In / Register (claim your profile) screens keep working.
 */
export const SENSITIVE_PROFILE_KEYS = [
  'husbandMiddleName',
  'husbandBirthDate',
  'husbandPhone',
  'husbandMessengerName',
  'husbandEmail',
  'wifeMiddleName',
  'wifeBirthDate',
  'wifePhone',
  'wifeMessengerName',
  'wifeEmail',
  'civilWeddingDate',
  'churchWeddingDate',
  'clergyBirthDate',
  'clergyPhone',
  'clergyMessengerName',
  'clergyEmail',
  'homeAddress',
  'dietaryRestrictions',
  'medicalMobilityNotes',
  'emergencyContactName',
  'emergencyContactPhone',
  'survivingSpousePhone',
  'survivingSpouseEmail',
  'personalCalendarEmail',
  'claimedByUid',
  'redeemedInviteId',
  'claimToken',
  'claimTokenExpiresAt',
  'memorialNotes',
  'photoPath',
] as const;

export function sanitizeProfileForPublic(profile: CommunityProfile): CommunityProfile {
  const clean: Record<string, unknown> = { ...profile };
  for (const key of SENSITIVE_PROFILE_KEYS) {
    delete clean[key];
  }
  return clean as unknown as CommunityProfile;
}

/** Roles allowed to upload event photos (ZET, Zone Board / Pillars, Presenting / Event Teams). */
export const EVENT_PHOTO_UPLOAD_ROLES = new Set<string>([
  'zet_couple',
  'zet_priest',
  'pillar_weekend',
  'pillar_teams',
  'pillar_community',
  'pillar_structure',
  'presenting_team',
]);

export function canUploadEventPhotos(role: string | null | undefined): boolean {
  return Boolean(role && EVENT_PHOTO_UPLOAD_ROLES.has(role));
}

export function isZetRole(role: string | null | undefined): boolean {
  return role === 'zet_couple' || role === 'zet_priest';
}

/** Builds the members-only URL used to display a private photo. */
export function photoViewUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  return `/api/photos/view?path=${encodeURIComponent(path)}`;
}
