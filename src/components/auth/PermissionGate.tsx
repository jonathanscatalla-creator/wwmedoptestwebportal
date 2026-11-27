'use client';

import type { ReactNode } from 'react';
import { Eye, Lock } from 'lucide-react';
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
    <span
      title={`Only the ZET or the ${owner} Coordinator can edit this section.`}
      className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-[#F5F5F3] px-3 py-1 text-xs font-medium text-[#53565A]"
    >
      <Eye className="h-3.5 w-3.5 text-[#53565A]/75" />
      View-Only Mode: Managed by {owner}
    </span>
  );
}

/**
 * Disabled button fallback with explanatory tooltip for read-only board viewers.
 */
export function LockedActionChip({ module, label }: { module: ModuleName; label: string }) {
  const { getPillarOwnerLabel } = usePermissions();
  const owner = getPillarOwnerLabel(module);
  return (
    <span
      title={`Only the ZET or the ${owner} Coordinator can edit this section.`}
      className="inline-flex min-h-[38px] cursor-not-allowed items-center gap-1.5 rounded-full border border-gray-200 bg-[#F5F5F3] px-3.5 py-1.5 text-xs font-medium text-[#53565A]/60"
    >
      <Lock className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}
