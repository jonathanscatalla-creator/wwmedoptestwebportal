'use client';

import { usePermissions } from '@/hooks/usePermissions';
import { useCommunioStore } from '@/store/useCommunioStore';

export type UniversalEntityType =
  | 'weekend'
  | 'candidate'
  | 'prayer_match'
  | 'presenting_team'
  | 'deeper_weekend'
  | 'rookie_record'
  | 'profile'
  | 'love_circle'
  | 'milestone'
  | 'board_portfolio'
  | 'financial_transaction'
  | 'board_document'
  | 'referral';

export interface EntityPermissionResult {
  canEdit: boolean;
  canDelete: boolean;
  canViewSensitive: boolean;
  maskedFields: string[];
  roleSummary: string;
}

/**
 * Canonical RBAC Permission Resolver for Universal Card-to-Modal Pop-Up Dossiers.
 * Inspects the logged-in user's role, pillar stewardship, and profile ownership to
 * determine Read-Only vs. Editable mode and field-level data masking.
 */
export function useEntityPermissions(
  entityType: UniversalEntityType,
  entityData?: {
    id?: string;
    ownerProfileId?: string;
    profileId?: string;
    observingAdminCouple?: string;
    leaderCouple?: string;
    status?: string;
  } | null
): EntityPermissionResult {
  const { isZET, role, canViewSensitiveHealth, canEditStructurePortfolio } = usePermissions();
  const claimedProfileId = useCommunioStore((s) => s.claimedProfileId);
  const communityProfiles = useCommunioStore((s) => s.communityProfiles);

  const myProfile = communityProfiles.find((p) => p.id === claimedProfileId) ?? null;
  const isOwner = Boolean(
    claimedProfileId &&
      entityData &&
      (entityData.ownerProfileId === claimedProfileId ||
        entityData.profileId === claimedProfileId ||
        entityData.id === claimedProfileId)
  );

  const isWeekendPillar = role === 'pillar_weekend';
  const isTeamsPillar = role === 'pillar_teams';
  const isCommunityPillar = role === 'pillar_community';
  const isSecretariat = canEditStructurePortfolio('secretariat');
  const isFinance = canEditStructurePortfolio('finance');
  const isGovernance = canEditStructurePortfolio('governance');

  switch (entityType) {
    case 'weekend':
      return {
        canEdit: isZET || isWeekendPillar || isTeamsPillar,
        canDelete: isZET,
        canViewSensitive: isZET || isWeekendPillar,
        maskedFields: isZET || isWeekendPillar ? [] : ['financialNotes'],
        roleSummary: isZET || isWeekendPillar ? 'Weekend Steward' : 'Community View',
      };

    case 'candidate':
      return {
        canEdit: isZET || isWeekendPillar,
        canDelete: isZET || isWeekendPillar,
        canViewSensitive: isZET || isWeekendPillar || canViewSensitiveHealth,
        maskedFields:
          isZET || isWeekendPillar || canViewSensitiveHealth
            ? []
            : ['dietaryRestrictions', 'medicalMobilityNotes', 'emergencyContactPhone'],
        roleSummary: isZET || isWeekendPillar ? 'Pillar 1 Steward' : 'Observer View',
      };

    case 'prayer_match':
      return {
        canEdit: isZET || isWeekendPillar || isOwner,
        canDelete: isZET || isWeekendPillar,
        canViewSensitive: isZET || isWeekendPillar,
        maskedFields: [],
        roleSummary: isZET || isWeekendPillar ? 'Pillar 1 Steward' : 'Prayer Intercessor',
      };

    case 'presenting_team':
      return {
        canEdit: isZET || isTeamsPillar,
        canDelete: isZET,
        canViewSensitive: isZET || isTeamsPillar,
        maskedFields: isZET || isTeamsPillar ? [] : ['discernmentNotes'],
        roleSummary: isZET || isTeamsPillar ? 'Pillar 2 Steward' : 'Community View',
      };

    case 'deeper_weekend':
      return {
        canEdit: isZET || isTeamsPillar,
        canDelete: isZET,
        canViewSensitive: isZET || isTeamsPillar,
        maskedFields: isZET || isTeamsPillar ? [] : ['discernmentNotes'],
        roleSummary: isZET || isTeamsPillar ? 'Zone Pre-Team Accompaniment' : 'Community View',
      };

    case 'rookie_record': {
      const isObservingAdmin = Boolean(
        myProfile &&
          entityData?.observingAdminCouple &&
          entityData.observingAdminCouple
            .toLowerCase()
            .includes(myProfile.displayName.toLowerCase())
      );
      const canEval = isZET || isTeamsPillar || isObservingAdmin;
      return {
        canEdit: canEval,
        canDelete: isZET,
        canViewSensitive: canEval,
        maskedFields: canEval ? [] : ['evaluatorFeedback', 'zetNote'],
        roleSummary: isObservingAdmin
          ? 'Observing Admin Couple'
          : isZET || isTeamsPillar
            ? 'Pillar 2 / ZET'
            : 'Community Celebration',
      };
    }

    case 'profile':
      return {
        canEdit: isZET || isCommunityPillar || isSecretariat || isOwner,
        canDelete: isZET,
        canViewSensitive: isZET || canViewSensitiveHealth || isOwner,
        maskedFields:
          isZET || canViewSensitiveHealth || isOwner
            ? []
            : ['dietaryRestrictions', 'medicalMobilityNotes', 'emergencyContactPhone'],
        roleSummary: isOwner
          ? 'Profile Owner'
          : isZET || isCommunityPillar || isSecretariat
            ? 'Secretariat / ZET'
            : 'Community Directory',
      };

    case 'love_circle': {
      const isCircleHead = Boolean(
        myProfile &&
          entityData?.leaderCouple &&
          entityData.leaderCouple
            .toLowerCase()
            .includes(myProfile.displayName.split(' ')[0]?.toLowerCase() || '___')
      );
      return {
        canEdit: isZET || isCommunityPillar || isOwner || isCircleHead,
        canDelete: isZET || isCommunityPillar,
        canViewSensitive: isZET || isCommunityPillar || isCircleHead,
        maskedFields: [],
        roleSummary:
          isZET || isCommunityPillar
            ? 'Pillar 3 Steward'
            : isCircleHead
              ? 'Love Circle Coordinator'
              : 'Community Member',
      };
    }

    case 'milestone':
      return {
        canEdit: true, // Community members can post congratulatory Palanca notes
        canDelete: isZET || isCommunityPillar,
        canViewSensitive: true,
        maskedFields: [],
        roleSummary: 'Community Celebration',
      };

    case 'board_portfolio':
      return {
        canEdit: isZET,
        canDelete: isZET,
        canViewSensitive: isZET || isGovernance || isSecretariat,
        maskedFields: isZET ? [] : ['discernmentNotes'],
        roleSummary: isZET ? 'ZET Pastoral Stewardship' : 'Community View',
      };

    case 'financial_transaction': {
      const canFinance = isZET || isFinance;
      return {
        canEdit: canFinance,
        canDelete: isZET,
        canViewSensitive: canFinance,
        maskedFields: canFinance ? [] : ['amount', 'receiptUrl', 'auditNotes'],
        roleSummary: canFinance ? 'Finance & ZET Stewardship' : 'Restricted Ledger',
      };
    }

    case 'board_document': {
      const canSec = isZET || isSecretariat;
      return {
        canEdit: canSec,
        canDelete: isZET,
        canViewSensitive: canSec,
        maskedFields: canSec ? [] : ['confidentialNotes'],
        roleSummary: canSec ? 'Secretariat & ZET' : 'Community Archive',
      };
    }

    case 'referral': {
      const isStillEditableBySponsor =
        !entityData?.status ||
        entityData.status === 'referred' ||
        entityData.status === 'submitted_to_pillar_1';
      const canEditReferral =
        isZET ||
        isWeekendPillar ||
        (isOwner && isStillEditableBySponsor);
      return {
        canEdit: canEditReferral,
        canDelete: isZET || isWeekendPillar,
        canViewSensitive: isZET || isWeekendPillar || isOwner,
        maskedFields: isZET || isWeekendPillar || isOwner ? [] : ['contactNumber', 'email'],
        roleSummary: isZET || isWeekendPillar ? 'Pillar 1 Follow-Up' : 'Sponsor View',
      };
    }

    default:
      return {
        canEdit: isZET,
        canDelete: isZET,
        canViewSensitive: isZET,
        maskedFields: [],
        roleSummary: 'Community View',
      };
  }
}

export const MASKED_VALUE = '••••••••';
