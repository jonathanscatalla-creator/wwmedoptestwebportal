'use client';

import { useCommunioStore } from '@/store/useCommunioStore';
import { DEMO_BOARD_PROFILES } from '@/lib/rbac';
import type { EventType, LibraryDocCategory } from '@/types/communio';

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

export function usePermissions() {
  const role = useCommunioStore((s) => s.activeRole);
  const profile = DEMO_BOARD_PROFILES.find((p) => p.role === role) ?? DEMO_BOARD_PROFILES[0];

  const isZET = role === 'zet_couple' || role === 'zet_priest';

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
    canManageProfiles || role === 'safeguarding';

  /**
   * Master ZET-only credential for de-linking / resetting a claimed account.
   */
  const canResetClaim = isZET;

  /**
   * Pillar-Scoped Edit permissions (ZET has full CRUD across all operational modules;
   * Safeguarding Vault editing is strictly restricted to Safeguarding Officer & ZET Priest).
   */
  const canEdit = (module: ModuleName): boolean => {
    if (module === 'safeguarding') {
      return role === 'safeguarding' || role === 'zet_priest';
    }
    if (module === 'library') {
      // Tier 1 Enrichments are editable by all board members; Tier 2 is gated via canManageLibraryCategory
      return true;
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
    if (category === 'weekend_talk_mentality') return isZET;
    return true;
  };

  const canManageLibraryCategory = (category: LibraryDocCategory): boolean => {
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
   * Cross-module read visibility: All Board members can view operational modules;
   * Safeguarding Audit is viewable by ZET Couple, ZET Priest & Safeguarding Officer;
   * Safeguarding Confidential Incident Vault is strictly ZET Priest & Safeguarding Officer ONLY.
   */
  const canView = (module: ModuleName): boolean => {
    if (module === 'safeguarding') {
      return role === 'safeguarding' || role === 'zet_priest' || role === 'zet_couple';
    }
    return true;
  };

  const canAccessConfidentialVault = role === 'safeguarding' || role === 'zet_priest';

  return {
    role,
    profile,
    isZET,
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
