'use client';

import { useCommunioStore } from '@/store/useCommunioStore';
import {
  DEMO_BOARD_PROFILES,
  getAccessTier,
  getCanonicalPillarLabel,
} from '@/lib/rbac';
import { isMandateCurrentlyActive } from '@/lib/leadership-seed';
import type {
  CanonicalPillar,
  EventType,
  LibraryDocCategory,
  PillarAssignedModule,
  UserRole,
} from '@/types/communio';

export type { CanonicalPillar };

export type ModuleName =
  | 'weekends'
  | 'teams'
  | 'continuity'
  | 'community'
  | 'structure'
  | 'profiles'
  | 'library'
  | 'finance'
  | 'secretariat'
  | 'scheduler'
  | 'safeguarding';

export const PILLAR_OWNER_LABELS: Record<ModuleName, string> = {
  weekends: 'Pillar 1: The Weekend',
  teams: 'Pillar 2: Teams',
  continuity: 'Pillar 3: Community',
  community: 'Pillar 3: Community',
  structure: 'Pillar 4: Structure',
  profiles: 'Pillar 1 (Weekend), Pillar 3 (Community) & ZET',
  library: 'ZET & Pillar 2: Teams (Weekend Talks) • ZET & Pillar 3: Community (Enrichments)',
  finance: 'Pillar 4: Structure',
  secretariat: 'Pillar 4: Structure',
  scheduler: 'Pillar 4 (Structure) & ZET',
  safeguarding: 'Pillar 4 (Structure) & ZET Priest',
};

export function getAssignedPillarModule(role: UserRole): PillarAssignedModule | null {
  switch (role) {
    case 'pillar_weekend':
      return 'weekend';
    case 'pillar_teams':
      return 'teams';
    case 'pillar_community':
      return 'community';
    case 'pillar_structure':
      return 'structure';
    default:
      return null;
  }
}

export function usePermissions() {
  const role = useCommunioStore((s) => s.activeRole);
  const authenticatedRole = useCommunioStore((s) => s.authenticatedRole);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);
  const ecclesialMandates = useCommunioStore((s) => s.ecclesialMandates);
  const baseProfile = DEMO_BOARD_PROFILES.find((p) => p.role === role) ?? DEMO_BOARD_PROFILES[0];

  const activeZetPriestProfile =
    communityProfiles.find((p) => p.activeBoardRole === 'zet_priest') ??
    (() => {
      const m = ecclesialMandates.find(
        (mand) => mand.position === 'zet_priest' && isMandateCurrentlyActive(mand)
      );
      if (!m) return undefined;
      return communityProfiles.find(
        (p) =>
          p.id === m.profileId ||
          p.displayName.toLowerCase() === m.leaderDisplayName.toLowerCase()
      );
    })();

  const activeZetPriestMandate = ecclesialMandates.find(
    (mand) => mand.position === 'zet_priest' && isMandateCurrentlyActive(mand)
  );

  const profile =
    role === 'zet_priest' && (activeZetPriestProfile || activeZetPriestMandate)
      ? {
          ...baseProfile,
          coupleNickname:
            activeZetPriestProfile?.displayName ||
            activeZetPriestMandate?.leaderDisplayName ||
            baseProfile.coupleNickname,
          priestTitle:
            activeZetPriestProfile?.displayName ||
            activeZetPriestMandate?.leaderDisplayName ||
            baseProfile.priestTitle,
          email: activeZetPriestProfile?.clergyEmail || baseProfile.email,
          phone: activeZetPriestProfile?.clergyPhone || baseProfile.phone,
        }
      : baseProfile;

  const accessTier = getAccessTier(role);
  const isZET = accessTier === 'zet';
  const isPillar = accessTier === 'pillar';
  const isPresentingTeam = accessTier === 'presenting_team';
  const isEncounteredMember = accessTier === 'encountered';
  const assignedPillarModule = getAssignedPillarModule(role);

  const canApproveBoardClaims = isZET;
  const canApprovePillarSubmissions = isZET;
  const canCoApproveTeamsChanges = isZET || role === 'pillar_teams';
  const needsZetApprovalForChanges = isPillar;

  const canEditAssignedWeekendMinorDetails =
    isZET || isPillar || isPresentingTeam;

  const canManageProfiles =
    isZET || role === 'pillar_weekend' || role === 'pillar_community' || role === 'pillar_structure';

  const canIssueClaimInvites = isZET || role === 'pillar_structure';

  const canViewSensitiveHealth =
    canManageProfiles || isPresentingTeam;

  const canResetClaim = isZET;

  /**
   * Canonical Four-Pillar edit guard:
   * ZET has full CRUD across all Four Pillars; each Pillar Coordinator edits their own Pillar.
   */
  const canEditPillar = (targetPillar: CanonicalPillar): boolean => {
    if (isZET) return true;
    return role === targetPillar;
  };

  /**
   * Module-level edit check (supports both canonical Pillar names and legacy sub-module routes).
   */
  const canEdit = (module: ModuleName | CanonicalPillar): boolean => {
    if (
      module === 'pillar_weekend' ||
      module === 'pillar_teams' ||
      module === 'pillar_community' ||
      module === 'pillar_structure'
    ) {
      return canEditPillar(module);
    }
    if (isEncounteredMember) return false;
    if (isPresentingTeam) {
      return module === 'weekends';
    }
    if (module === 'safeguarding') {
      return role === 'pillar_structure' || role === 'zet_priest';
    }
    if (module === 'library') {
      return isZET || role === 'pillar_structure' || isPillar;
    }
    if (module === 'profiles') {
      return canManageProfiles;
    }
    if (isZET) return true;

    switch (module) {
      case 'weekends':
        return role === 'pillar_weekend';
      case 'teams':
        return role === 'pillar_teams';
      case 'continuity':
      case 'community':
        return role === 'pillar_community';
      case 'structure':
      case 'finance':
      case 'secretariat':
        return role === 'pillar_structure';
      case 'scheduler':
        return (
          role === 'pillar_structure' ||
          role === 'pillar_weekend' ||
          role === 'pillar_teams' ||
          role === 'pillar_community'
        );
      default:
        return false;
    }
  };

  const canViewLibraryCategory = (category: LibraryDocCategory): boolean => {
    if (isEncounteredMember) return false;
    if (category === 'weekend_talk_mentality') return isZET || role === 'pillar_teams';
    return true;
  };

  /**
   * Library Super-Admin Authority:
   * - Weekend Talk Outlines & Mentality: ZET + Pillar 2 (Teams)
   * - Enrichment Outlines & Mentality: ZET + Pillar 3 (Community)
   */
  const canManageLibraryCategory = (category: LibraryDocCategory): boolean => {
    if (category === 'weekend_talk_mentality') return isZET || role === 'pillar_teams';
    return isZET || role === 'pillar_community';
  };

  const canEditEventType = (eventType: EventType): boolean => {
    if (isZET || role === 'pillar_structure') return true;
    if (role === 'pillar_weekend') {
      return eventType === 'original_weekend';
    }
    if (role === 'pillar_teams') {
      return eventType === 'deeper_weekend' || eventType === 'team_meeting';
    }
    if (role === 'pillar_community') {
      return eventType === 'enrichment_session' || eventType === 'family_day';
    }
    return false;
  };

  const canView = (module: ModuleName): boolean => {
    if (module === 'safeguarding') {
      return role === 'pillar_structure' || role === 'zet_priest' || role === 'zet_couple';
    }
    if (isEncounteredMember) {
      return module === 'scheduler';
    }
    if (isPresentingTeam) {
      return module === 'weekends' || module === 'scheduler';
    }
    return true;
  };

  const canAccessConfidentialVault = role === 'pillar_structure' || role === 'zet_priest';

  return {
    role,
    authenticatedRole,
    profile,
    accessTier,
    isZET,
    isPillar,
    isPresentingTeam,
    isEncounteredMember,
    assignedPillarModule,
    canApproveBoardClaims,
    canApprovePillarSubmissions,
    canCoApproveTeamsChanges,
    needsZetApprovalForChanges,
    canEditAssignedWeekendMinorDetails,
    canManageProfiles,
    canIssueClaimInvites,
    canViewSensitiveHealth,
    canResetClaim,
    canEditPillar,
    canEdit,
    canView,
    canEditEventType,
    canViewLibraryCategory,
    canManageLibraryCategory,
    canAccessConfidentialVault,
    getPillarLabel: getCanonicalPillarLabel,
    getPillarOwnerLabel: (module: ModuleName) => PILLAR_OWNER_LABELS[module],
  };
}
