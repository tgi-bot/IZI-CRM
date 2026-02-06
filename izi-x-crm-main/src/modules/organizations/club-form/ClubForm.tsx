import React from 'react';
import type { FC } from 'react';
import { useParams } from 'react-router-dom';
import { ClubUpsertView } from './views/ClubUpsertView';
import { useClubForm } from './hooks/useClubForm';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';

/**
 * ClubForm (Organization)
 *
 * Page component rendered under `/orgs/:organizationId/clubs/*` for create/edit flows:
 * - /orgs/:organizationId/clubs/new
 * - /orgs/:organizationId/clubs/:clubId
 */
export const ClubForm: FC = () => {
  const { organizationId } = useCurrentOrganization();
  const { clubId } = useParams<{ clubId?: string }>();

  const page = useClubForm({ organizationId, clubId });

  return <ClubUpsertView {...page} />;
};
