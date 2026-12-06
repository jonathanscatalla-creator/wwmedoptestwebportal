import { getAccessTier, isStructureRole } from '@/lib/rbac';
import type { StructurePortfolio, UserRole } from '@/types/communio';

export type HubSpokeTileId =
  | 'zet_shepherd'
  | 'zet_approvals'
  | 'zet_growth_tools'
  | 'pillar_weekend'
  | 'pillar_teams'
  | 'pillar_community'
  | 'pillar_structure'
  | 'presenting_team_home'
  | 'roster'
  | 'community_love_circle'
  | 'scheduler'
  | 'photos'
  | 'my_profile';

/**
 * Strictly determines which Spoke Bento Tiles are permitted and displayed
 * on the Central Hub for each authenticated role.
 *
 * Privacy & RBAC guarantees:
 * - ZET leadership tiles (`zet_shepherd`, `zet_approvals`, `zet_growth_tools`) appear ONLY for ZET.
 * - Pillar-specific stewardship tiles appear ONLY for that Pillar's coordinator(s) and ZET
 *   (plus `pillar_weekend` for Presenting Teams assisting an assigned Weekend).
 * - Encountered Members see ONLY universal community tiles (`roster`, `community_love_circle`,
 *   `scheduler`, `photos`, `my_profile`).
 */
export function getPermittedHubTileIdsForRole(role: UserRole): HubSpokeTileId[] {
  const tier = getAccessTier(role);

  const universalMemberTiles: HubSpokeTileId[] = [
    'roster',
    'community_love_circle',
    'scheduler',
    'photos',
    'my_profile',
  ];

  if (tier === 'zet') {
    return [
      'zet_shepherd',
      'zet_approvals',
      'zet_growth_tools',
      'pillar_weekend',
      'pillar_teams',
      'pillar_community',
      'pillar_structure',
      ...universalMemberTiles,
    ];
  }

  if (role === 'pillar_weekend') {
    return ['pillar_weekend', ...universalMemberTiles];
  }

  if (role === 'pillar_teams') {
    return ['pillar_teams', ...universalMemberTiles];
  }

  if (role === 'pillar_community') {
    return [
      'pillar_community',
      'roster',
      'scheduler',
      'photos',
      'my_profile',
    ];
  }

  if (isStructureRole(role)) {
    return ['pillar_structure', ...universalMemberTiles];
  }

  if (role === 'presenting_team') {
    return ['presenting_team_home', 'pillar_weekend', ...universalMemberTiles];
  }

  // Encountered Member (Non-Team)
  return universalMemberTiles;
}

/**
 * Checks whether a role can edit a specific Pillar 4 Structure portfolio.
 * Enforces strict 3-couple isolation on the Hub's Pillar 4 tile and links.
 */
export function canEditStructurePortfolioOnHub(
  role: UserRole,
  portfolio: StructurePortfolio
): boolean {
  if (role === 'zet_couple' || role === 'zet_priest' || role === 'pillar_structure') {
    return true;
  }
  if (portfolio === 'secretariat') return role === 'pillar_structure_secretariat';
  if (portfolio === 'finance') return role === 'pillar_structure_finance';
  if (portfolio === 'governance') return role === 'pillar_structure_governance';
  return false;
}
