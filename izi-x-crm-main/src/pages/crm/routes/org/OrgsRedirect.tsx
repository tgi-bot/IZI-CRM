import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useSuspenseQuery } from '@apollo/client/react';
import { GetOrganizationsDocument, type GetOrganizationsQuery } from '@graphql/generated/graphql';
import { ROUTE_PATHS, useAppRouter, useStorageState } from '@/src/core';

type Organization = GetOrganizationsQuery['organizations']['items'][0];

/**
 * Redirects from /orgs to /orgs/:organizationId
 * Resolves organization using the same logic as useResolvedOrganization:
 * - stored selection (if it exists)
 * - falls back to the first organization
 * - redirects to onboarding if no organizations exist
 */
export function OrgsRedirect(): ReactNode {
  const router = useAppRouter();
  const [storedOrganizationId] = useStorageState<string>('selectedOrganizationId');
  const { data } = useSuspenseQuery<GetOrganizationsQuery>(GetOrganizationsDocument);
  const organizations = data.organizations.items;

  const organization: Organization | null =
    (storedOrganizationId
      ? (organizations.find((e) => e.id === storedOrganizationId) ?? null)
      : null) ??
    organizations[0] ??
    null;

  if (!organization) {
    return (
      <Navigate to={`${ROUTE_PATHS.auth.base}/${ROUTE_PATHS.auth.relative.onboarding}`} replace />
    );
  }

  return <Navigate to={router.build.crm.org(organization.id)} replace />;
}
