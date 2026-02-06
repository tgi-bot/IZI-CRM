import { useCallback, useMemo } from 'react';
import { usePermissions } from '@/src/pages/crm/hooks';
import type { AccessKey } from './configs/config';
import { hasAccess as hasAccessInternal } from './utils/permissions';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import { useCurrentUserProfile } from '@/src/core/auth';

export interface HasAccessOptions {
  mode?: 'all' | 'any';
}

/**
 * Single entry-point hook for access checks.
 *
 * WHY: calling hooks inside loops/maps is forbidden, so we expose a hook that returns
 * a stable `has(...)` function you can use anywhere (including building menu items).
 */
export function useAccess() {
  const { permissions } = usePermissions();
  const user = useCurrentUserProfile();
  const org = useCurrentOrganization();
  const isOrgOwner = Boolean(
    user.id && org.organization.ownerId && user.id === org.organization.ownerId
  );

  const has = useCallback(
    (access: AccessKey | readonly AccessKey[], options?: HasAccessOptions) =>
      hasAccessInternal(permissions, access, { mode: options?.mode, isOrgOwner }),
    [permissions, isOrgOwner]
  );

  const hasAll = useCallback((access: AccessKey | readonly AccessKey[]) => has(access), [has]);
  const hasAny = useCallback(
    (access: AccessKey | readonly AccessKey[]) => has(access, { mode: 'any' }),
    [has]
  );

  return useMemo(() => ({ has, hasAll, hasAny }), [has, hasAll, hasAny]);
}
