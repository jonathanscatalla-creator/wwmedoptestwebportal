'use client';

import { useCommunioStore } from '@/store/useCommunioStore';
import { DEMO_BOARD_PROFILES, getAccessTier } from '@/lib/rbac';
import type { EventType, LibraryDocCategory, PillarAssignedModule, UserRole } from '@/types/communio';

export type ModuleName =
  | 'weekends'
  | 'continuity'
  | 'profiles'
  | 'library'
  | 'finance'
  | 'secretariat'
  | 'scheduler'
  | 'safeguarding';

export const PILLAR_OWNER_LABELS: Record<ModuleName, string> = {
  weekends: 'Pre-Weekend / Weekend Pillar',
  continuity: 'Post-Weekend / Continuity Pillar',
  profiles: 'Weekend Pillar, Continuity Pillar & ZET',
  library: 'All Board (Enrichments) • ZET Only (Weekend Mentalities)',
  finance: 'Finance Pillar',
  secretariat: 'Secretariat Pillar',
  scheduler: 'Secretariat & ZET',
  safeguarding: 'Safeguarding Officer & ZET Priest',
};

export function getAssignedPillarModule(role: UserRole): PillarAssignedModule | null {
  switch (role) {
    case 'pillar_weekend':
      return 'weekend';
    case 'pillar_continuity':
      return 'continuity';
    case 'pillar_finance':
      return 'finance';
    case 'pillar_secretariat':
      return 'secretariat';
    case 'safeguarding':
      return 'safeguarding';
    default:
      return null;
  }
}

export function usePermissions() {
  const role = useCommunioStore((s) => s.activeRole);
  const profile = DEMO_BOARD_PROFILES.find((p) => p.role === role) ?? DEMO_BOARD_PROFILES[0];

  const accessTier = getAccessTier(role);
  const isZET = accessTier === 'zet';
  const isPillar = accessTier === 'pillar';
  const isPresentingTeam = accessTier === 'presenting_team';
  const isEncounteredMember = accessTier === 'encountered';
  const assignedPillarModule = getAssignedPillarModule(role);

  /**
   * ZET Super-Admin Governance Capabilities
   */
  const canApproveBoardClaims = isZET;
  const canApprovePillarSubmissions = isZET;
  const needsZetApprovalForChanges = isPillar;

  /**
   * Presenting Team capability: minor edits on assigned Weekend & participating couple details.
   */
  const canEditAssignedWeekendMinorDetails =
    isZET || role === 'pillar_weekend' || isPresentingTeam;

  /**
   * Primary Profile Data-Entry Authority:
   * ZET (Master), Weekend Pillar, and Continuity Pillar.
   */
  const canManageProfiles =
    isZET || role === 'pillar_weekend' || role === 'pillar_continuity';

  /**
   * Field-level health/dietary/mobility masking for non-authorized pillars
   * (Finance & Secretariat see masked health fields).
   */
  const canViewSensitiveHealth =
    canManageProfiles || role === 'safeguarding' || isPresentingTeam;

  /**
   * Master ZET-only credential for de-linking / resetting a claimed account.
   */
  const canResetClaim = isZET;

  /**
   * Pillar-Scoped Edit permissions (ZET has full CRUD across all operational modules;
   * Safeguarding Vault editing is strictly restricted to Safeguarding Officer & ZET Priest).
   */
  const canEdit = (module: ModuleName): boolean => {
    if (isEncounteredMember) return false;
    if (isPresentingTeam) {
      return module === 'weekends';
    }
    if (module === 'safeguarding') {
      return role === 'safeguarding' || role === 'zet_priest';
    }
    if (module === 'library') {
      return isZET || isPillar;
    }
    if (module === 'profiles') {
      return canManageProfiles;
    }
    if (isZET) return true;

    switch (module) {
      case 'weekends':
        return role === 'pillar_weekend';
      case 'continuity':
        return role === 'pillar_continuity';
      case 'finance':
        return role === 'pillar_finance';
      case 'secretariat':
        return role === 'pillar_secretariat';
      case 'scheduler':
        return (
          role === 'pillar_secretariat' ||
          role === 'pillar_weekend' ||
          role === 'pillar_continuity'
        );
      default:
        return false;
    }
  };

  /**
   * Two-tier Document Library access control (mirrors Supabase RLS policies):
   * - Tier 1 ('enrichment_module'): Any authenticated Board member can view & manage.
   * - Tier 2 ('weekend_talk_mentality'): Strictly restricted to ZET (zet_couple & zet_priest).
   */
  const canViewLibraryCategory = (category: LibraryDocCategory): boolean => {
    if (isEncounteredMember) return false;
    if (category === 'weekend_talk_mentality') return isZET;
    return true;
  };

  const canManageLibraryCategory = (category: LibraryDocCategory): boolean => {
    if (isEncounteredMember || isPresentingTeam) return false;
    if (category === 'weekend_talk_mentality') return isZET;
    return true;
  };

  /**
   * Scoped Scheduler edit check by EventType (mirrors Supabase RLS policy).
   */
  const canEditEventType = (eventType: EventType): boolean => {
    if (isZET || role === 'pillar_secretariat') return true;
    if (role === 'pillar_weekend') {
      return eventType === 'original_weekend' || eventType === 'deeper_weekend';
    }
    if (role === 'pillar_continuity') {
      return (
        eventType === 'enrichment_session' ||
        eventType === 'team_meeting' ||
        eventType === 'family_day'
      );
    }
    return false;
  };

  /**
   * Cross-module read visibility by Access Tier:
   * - ZET: All operational modules (Safeguarding Confidential Vault: ZET Priest & Safeguarding only).
   * - Pillars: Operational modules (admin on assigned module; ZET approval for entries/tasks/revisions).
   * - Presenting Teams: Assigned Weekend & Scheduler only.
   * - Encountered (Non-Team): Weekend schedules & own profile only.
   */
  const canView = (module: ModuleName): boolean => {
    if (module === 'safeguarding') {
      return role === 'safeguarding' || role === 'zet_priest' || role === 'zet_couple';
    }
    if (isEncounteredMember) {
      return module === 'scheduler';
    }
    if (isPresentingTeam) {
      return module === 'weekends' || module === 'scheduler';
    }
    return true;
  };

  const canAccessConfidentialVault = role === 'safeguarding' || role === 'zet_priest';

  return {
    role,
    profile,
    accessTier,
    isZET,
    isPillar,
    isPresentingTeam,
    isEncounteredMember,
    assignedPillarModule,
    canApproveBoardClaims,
    canApprovePillarSubmissions,
    needsZetApprovalForChanges,
    canEditAssignedWeekendMinorDetails,
    canManageProfiles,
    canViewSensitiveHealth,
    canResetClaim,
    canEdit,
    canView,
    canEditEventType,
    canViewLibraryCategory,
    canManageLibraryCategory,
    canAccessConfidentialVault,
    getPillarOwnerLabel: (module: ModuleName) => PILLAR_OWNER_LABELS[module],
  };
}
