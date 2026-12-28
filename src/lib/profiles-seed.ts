import type { CommunityProfile, ReligiousVocation } from '@/types/communio';

export const RELIGIOUS_VOCATION_LABELS: Record<ReligiousVocation, string> = {
  diocesan_priest: 'Diocesan Priest',
  religious_priest: 'Religious Priest',
  deacon: 'Permanent / Transitional Deacon',
  religious_brother: 'Religious Brother',
  religious_sister: 'Religious Sister',
};

export const MEMBER_STATUS_LABELS: Record<CommunityProfile['memberStatus'], string> = {
  candidate: 'Candidate',
  encountered: 'Encountered',
  active: 'Active Community',
  presenter: 'Presenting Team',
  inactive: 'Inactive',
};

export function generateClaimToken(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = 'DOP-';
  for (let i = 0; i < 8; i++) {
    token += chars[Math.floor(Math.random() * chars.length)];
  }
  return token;
}

export function buildClaimInviteMessage(
  profile: CommunityProfile,
  baseUrl = '',
  explicitClaimUrl?: string
): string {
  const claimLink =
    explicitClaimUrl ||
    `${baseUrl || 'https://wwme-dop.portal'}/claim?token=${encodeURIComponent(profile.claimToken ?? '')}`;
  const greeting =
    profile.entityType === 'couple'
      ? `Dearest ${profile.husbandNickname ?? ''}❤️${profile.wifeNickname ?? ''}`
      : `Dearest ${profile.religiousTitle ?? ''} ${profile.clergyFullName ?? profile.displayName}`;

  return `${greeting},\n\nWarm WWME greetings! Your Diocese of Parañaque community profile is ready for you to review and keep up to date under RA 10173 (Data Privacy Act).\n\nOpen your personal 7-day single-use Claim Link below and sign in with Google or any personal email (Yahoo, iCloud, Outlook, or Gmail via One-Tap Email Link) to link your profile:\n${claimLink}\n\nThis personal link expires in 7 days and can only be used once.\n\nLive your best life in love! ❤️`;
}

export const MASTER_ZET_PROFILE: CommunityProfile = {
  id: 'cp-master-zet',
  entityType: 'couple',
  displayName: 'Jonathan❤️Eden',
  husbandFirstName: 'Jonathan',
  husbandNickname: 'Jonathan',
  husbandEmail: '',
  wifeFirstName: 'Eden',
  wifeNickname: 'Eden',
  homeParish: 'Diocese of Parañaque',
  batchNumber: 120,
  weekendDate: '2019-03-15',
  originalWeekendVenue: 'Tagaytay City, Cavite',
  memberStatus: 'presenter',
  approvalStatus: 'approved',
  isClaimed: true,
  claimedByUserId: 'usr-master-zet',
  claimedAt: '2026-11-27T00:00:00+08:00',
  consentGiven: true,
  consentTimestamp: '2026-11-27T00:00:00+08:00',
  directoryOptIn: true,
  mediaOptIn: true,
  userProvidedPhone: false,
  userProvidedAddress: false,
  createdByRole: 'zet_couple',
  updatedAt: '2026-11-27',
};

export const CLEAN_SLATE_COMMUNITY_PROFILES: CommunityProfile[] = [MASTER_ZET_PROFILE];

/**
 * RA 10173 Zero-Harvesting Seed Profiles:
 * Member directory names and rosters are never shipped in the public client bundle;
 * authenticated members hydrate live profiles from Cloud Firestore / server session.
 */
export const SEED_COMMUNITY_PROFILES: CommunityProfile[] = CLEAN_SLATE_COMMUNITY_PROFILES;
