import React from 'react';
import type { ReactNode } from 'react';
import type { AccessKey } from './configs/config';
import { useAccess } from './useAccess';

interface RequireAccessProps {
  access: AccessKey | readonly AccessKey[];
  mode?: 'all' | 'any';
  fallback?: ReactNode;
  children: ReactNode;
}

export { hasAccess } from './utils/permissions';

export function RequireAccess({
  access,
  mode = 'all',
  fallback = null,
  children,
}: RequireAccessProps): ReactNode {
  const accessHook = useAccess();
  const allowed = accessHook.has(access, { mode });

  return allowed ? <>{children}</> : <>{fallback}</>;
}
