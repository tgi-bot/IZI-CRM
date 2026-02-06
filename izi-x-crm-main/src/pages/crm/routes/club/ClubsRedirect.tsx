import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { ROUTE_PATHS, useAppRouter } from '@/src/core';
import { useResolvedClub } from './hooks/useResolvedClub';

/**
 * Redirects from /clubs to /clubs/:clubId
 * Uses the same resolution logic as ClubGate (stored selection -> first club).
 */
export function ClubsRedirect(): ReactNode {
  const router = useAppRouter();
  const { club } = useResolvedClub();

  if (!club) return <Navigate to={ROUTE_PATHS.crm.orgs} replace />;

  return <Navigate to={router.build.crm.club(club.id)} replace />;
}
