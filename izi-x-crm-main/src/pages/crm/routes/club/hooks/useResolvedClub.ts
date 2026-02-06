import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useSuspenseQuery, skipToken } from '@apollo/client/react';
import {
  ClubGateBootstrapDocument,
  type ClubGateBootstrapQuery,
  GetCrmClubsForGateDocument,
  type GetCrmClubsForGateQuery,
} from '@graphql/generated/graphql';
import { useStorageState } from '@/src/core';
import { find } from 'lodash';

type Organization = ClubGateBootstrapQuery['organizations']['items'][0];
type BootstrapClub = NonNullable<NonNullable<ClubGateBootstrapQuery['club']>>;
type FirstClub = GetCrmClubsForGateQuery['crmClubs']['items'][0];
type Club = BootstrapClub | FirstClub;

const SELECTED_ORGANIZATION_ID_KEY = 'selectedOrganizationId';
const SELECTED_CLUB_ID_KEY = 'selectedClubId';

export function useResolvedClub(): {
  organizations: Organization[];
  organization: Organization | null;
  club: Club | null;
  clubs: Array<{ id: string; name: string }>;
} {
  const { clubId: urlClubId } = useParams<{ clubId?: string }>();
  const [storedOrgId, setStoredOrgId] = useStorageState<string>(SELECTED_ORGANIZATION_ID_KEY);
  const [storedClubId, setStoredClubId] = useStorageState<string>(SELECTED_CLUB_ID_KEY);

  const clubId = urlClubId ?? storedClubId ?? '';

  const { data: bootstrapData } = useSuspenseQuery<ClubGateBootstrapQuery>(
    ClubGateBootstrapDocument,
    {
      variables: { clubId: clubId, skipClub: !clubId },
    }
  );

  const organizations = bootstrapData.organizations.items;
  const fetchedClub = bootstrapData.club ?? null;

  const resolvedOrganizationId =
    fetchedClub?.organizationId ?? storedOrgId ?? organizations[0]?.id ?? null;

  const { data: clubsData } = useSuspenseQuery<GetCrmClubsForGateQuery>(
    GetCrmClubsForGateDocument,
    resolvedOrganizationId
      ? {
          variables: { organizationId: resolvedOrganizationId, limit: 300 },
        }
      : skipToken
  );

  const clubs = clubsData?.crmClubs.items ?? [];

  const club: Club | null = fetchedClub ?? clubs[0] ?? null;
  const organization = find(organizations, { id: club?.organizationId });

  useEffect(() => {
    if (!club || !organization) return;

    if (storedClubId !== club.id) setStoredClubId(club.id);

    if (storedOrgId !== organization.id) setStoredOrgId(organization.id);
  }, [club, organization, setStoredClubId, setStoredOrgId, storedClubId, storedOrgId]);

  return {
    organizations,
    organization,
    club,
    clubs,
  };
}
