import type { ReactNode } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { ROUTE_PATHS, useAuth } from '@/src/core';

export function AuthGuard({ children }: { children?: ReactNode }): ReactNode {
  const auth = useAuth();

  if (!auth.authenticated) {
    return <Navigate to={ROUTE_PATHS.auth.base} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}
