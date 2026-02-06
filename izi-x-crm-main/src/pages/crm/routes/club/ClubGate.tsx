import React from 'react';
import type { ReactNode } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { skipToken, useSuspenseQuery } from '@apollo/client/react';
import { GetClubCashboxAdapterDocument } from '@graphql/generated/graphql';
import { ROUTE_PATHS, useAppRouter } from '@/src/core';
import { OrgProvider } from '../org/hooks/useCurrentOrganization';
import { ClubProvider } from './hooks/useCurrentClub';
import { useResolvedClub } from './hooks/useResolvedClub';

export function ClubGate({ children }: { children: ReactNode }): ReactNode {
  const router = useAppRouter();
  const { clubId: urlClubId, pageId } = useParams<{ clubId?: string; pageId?: string }>();
  const { club, clubs, organization, organizations } = useResolvedClub();

  if (!club) {
    return <Navigate to={ROUTE_PATHS.crm.orgs} replace />;
  }

  if (urlClubId !== club.id) {
    return <Navigate to={router.build.crm.club(club.id, pageId)} replace />;
  }

  if (!organization) {
    return <Navigate to={ROUTE_PATHS.crm.orgs} replace />;
  }

  const { data: cashboxData } = useSuspenseQuery(
    GetClubCashboxAdapterDocument,
    club ? { variables: { clubId: club.id } } : skipToken
  );

  const cashboxConfig = cashboxData?.clubCashboxProviderConfig?.organizationCashboxProvider ?? null;

  return (
    <OrgProvider organization={organization} organizations={organizations}>
      <ClubProvider club={club} clubs={clubs} cashboxConfig={cashboxConfig}>
        {children}
      </ClubProvider>
    </OrgProvider>
  );
}
