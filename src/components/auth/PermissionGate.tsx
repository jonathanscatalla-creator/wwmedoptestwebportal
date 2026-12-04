'use client';

import type { ReactNode } from 'react';
import { Eye, Lock } from 'lucide-react';
import { EntityTagButton } from '@/components/ui/EntityTagButton';
import { usePermissions, type ModuleName } from '@/hooks/usePermissions';

interface PermissionGateProps {
  module: ModuleName;
  children: ReactNode;
  fallback?: ReactNode;
}

/**
 * Declarative guard for mutation buttons, forms, and action drawers.
 * Renders children only when the active board role has EDIT rights on `module`.
 */
export function PermissionGate({ module, children, fallback = null }: PermissionGateProps) {
  const { canEdit } = usePermissions();

  if (!canEdit(module)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * Contextual soft-gray header status chip shown whenever a board member views a module
 * outside their designated pillar stewardship.
 */
export function ReadOnlyBadge({ module }: { module: ModuleName }) {
  const { canEdit, getPillarOwnerLabel } = usePermissions();

  if (canEdit(module)) return null;

  const owner = getPillarOwnerLabel(module);
  return (
    <EntityTagButton
      variant="slate"
      size="sm"
      icon={<Eye className="h-3.5 w-3.5 text-[#53565A]/75" />}
      title={`Only the ZET or the ${owner} Coordinator can edit this section.`}
      target={{
        kind: 'info',
        category: 'governance permissions',
        title: 'View-Only Access',
        subtitle: `Managed by ${owner}`,
        summary: `Only the Zone Ecclesial Team (ZET) or the ${owner} Coordinator can edit records in this section.`,
      }}
    >
      View-Only Mode: Managed by {owner}
    </EntityTagButton>
  );
}

/**
 * Interactive stewardship chip shown to read-only board viewers when editing is restricted.
 */
export function LockedActionChip({ module, label }: { module: ModuleName; label: string }) {
  const { getPillarOwnerLabel } = usePermissions();
  const owner = getPillarOwnerLabel(module);
  return (
    <EntityTagButton
      variant="slate"
      size="sm"
      icon={<Lock className="h-3.5 w-3.5" />}
      title={`Only the ZET or the ${owner} Coordinator can edit this section.`}
      target={{
        kind: 'info',
        category: 'locked action',
        title: label,
        subtitle: `Managed by ${owner}`,
        summary: `Only the Zone Ecclesial Team (ZET) or the ${owner} Coordinator can perform "${label}".`,
      }}
    >
      {label}
    </EntityTagButton>
  );
}
