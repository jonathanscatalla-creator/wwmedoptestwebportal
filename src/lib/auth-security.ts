import { sha256Hex } from '@/lib/audit-chain';
import { isMandateCurrentlyActive } from '@/lib/leadership-seed';
import { getZoneBoardPortfolioMeta } from '@/lib/zone-board';
import type {
  CommunityProfile,
  EcclesialMandate,
  UserRole,
  WeekendTeamAssignment,
} from '@/types/communio';

export const MASTER_ZET_KNOWN_EMAILS = new Set([
  'jonathan.s.catalla@gmail.com',
  'embc1290@gmail.com',
  'jonathanedenwwmedop@gmail.com',
]);

export function isMasterZetEmail(email: string): boolean {
  return MASTER_ZET_KNOWN_EMAILS.has(email.trim().toLowerCase());
}

export function hashAccountPassword(email: string, plainPassword: string): string {
  if (plainPassword.startsWith('sha256$')) {
    return plainPassword;
  }
  return (
    'sha256$' +
    sha256Hex(`wwme-dop-auth-v1|${email.trim().toLowerCase()}|${plainPassword}`)
  );
}

export function verifyAccountPassword(
  email: string,
  candidatePassword: string,
  storedPassword: string
): boolean {
  if (storedPassword.startsWith('sha256$')) {
    return hashAccountPassword(email, candidatePassword) === storedPassword;
  }
  return candidatePassword === storedPassword;
}

export function resolvePortalRoleForProfile(
  profile: CommunityProfile,
  ecclesialMandates: EcclesialMandate[],
  weekendTeams: WeekendTeamAssignment[]
): UserRole {
  const displayLower = profile.displayName.toLowerCase();
  const activeMandates = ecclesialMandates.filter(
    (m) =>
      isMandateCurrentlyActive(m) &&
      (m.profileId === profile.id || m.leaderDisplayName.toLowerCase() === displayLower)
  );

  // 1. ZET Coordinator Couple
  if (
    profile.id === 'cp-master-zet' ||
    activeMandates.some((m) => m.position === 'zet_couple')
  ) {
    return 'zet_couple';
  }

  // 2. ZET Ecclesial Priest
  if (
    profile.activeBoardRole === 'zet_priest' ||
    activeMandates.some((m) => m.position === 'zet_priest')
  ) {
    return 'zet_priest';
  }

  // 3. Accepted Zone Board role assigned on profile
  if (profile.activeBoardRole) {
    return getZoneBoardPortfolioMeta(profile.activeBoardRole).mappedPortalRole;
  }

  // 4. Active Pillar Coordinator mandate
  const pillarPositions: UserRole[] = [
    'pillar_weekend',
    'pillar_teams',
    'pillar_community',
    'pillar_structure',
  ];
  const activePillarMandate = activeMandates.find(
    (m) => m.level === 'PILLAR' && pillarPositions.includes(m.position as UserRole)
  );
  if (activePillarMandate) {
    return activePillarMandate.position as UserRole;
  }

  // 5. Presenting Team member
  if (
    profile.memberStatus === 'presenter' ||
    weekendTeams.some((t) => t.coupleOrPriestName.toLowerCase() === displayLower)
  ) {
    return 'presenting_team';
  }

  // 6. Standard Encountered Community Member
  return 'encountered_member';
}
