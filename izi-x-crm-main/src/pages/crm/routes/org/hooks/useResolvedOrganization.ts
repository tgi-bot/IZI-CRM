import { useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useSuspenseQuery } from '@apollo/client/react';
import { GetOrganizationsDocument, type GetOrganizationsQuery } from '@graphql/generated/graphql';
import { useStorageState } from '@/src/core';

type Organization = GetOrganizationsQuery['organizations']['items'][0];

/**
 * Resolve current organization for CRM org routes.
 *
 * Behavior:
 * - tries URL param first (if it exists in fetched organizations)
 * - then tries stored selection (if it exists)
 * - falls back to the first organization
 *
 * Returns null when there are no organizations.
 */
export function useResolvedOrganization(): {
  organizations: Organization[];
  organization: Organization | null;
} {
  const { organizationId: urlParamId } = useParams<{ organizationId?: string }>();
  const [storedOrganizationId, setStoredOrganizationId] =
    useStorageState<string>('selectedOrganizationId');

  const { data } = useSuspenseQuery<GetOrganizationsQuery>(GetOrganizationsDocument);
  const organizations = data.organizations.items;

  const organization = useMemo(() => {
    const byId = (id: string | null | undefined) =>
      id ? (organizations.find((e) => e.id === id) ?? null) : null;

    return byId(urlParamId) ?? byId(storedOrganizationId) ?? organizations[0] ?? null;
  }, [organizations, storedOrganizationId, urlParamId]);

  useEffect(() => {
    if (!organization) return;
    if (storedOrganizationId === organization.id) return;

    setStoredOrganizationId(organization.id);
  }, [organization, setStoredOrganizationId, storedOrganizationId]);

  return { organizations, organization };
}
