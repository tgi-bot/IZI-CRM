import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ROUTE_PATHS } from '@/src/core';
import { useAuth } from '@/src/core';

export function AuthGate({ children }: { children: ReactNode }): ReactNode {
  const auth = useAuth();

  if (!auth.authenticated) {
    return <Navigate to={ROUTE_PATHS.auth.base} replace />;
  }

  return <>{children}</>;
}
