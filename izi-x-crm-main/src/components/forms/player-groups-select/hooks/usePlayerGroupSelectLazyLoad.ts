import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetPlayerGroupDocument,
  GetPlayerGroupsDocument,
  PlayerGroupFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';
import type { SelectOption } from '@/src/components';

export interface UsePlayerGroupSelectLazyLoadParams {
  clubId?: string;
  organizationId?: string;
  enabled?: boolean;
  isDeleted?: boolean;
  limit?: number;
}

export function usePlayerGroupSelectLazyLoad(params: UsePlayerGroupSelectLazyLoadParams = {}) {
  const apolloClient = useApolloClient();
  const { organizationId: organizationIdFromContext } = useCurrentOrganization();

  const enabled = params.enabled ?? true;
  const organizationId = params.organizationId ?? organizationIdFromContext;
  const LIMIT = params.limit ?? 100;

  const loadPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      if (!enabled || !organizationId) return { items: [], hasMore: false };

      const { data } = await apolloClient.query({
        query: GetPlayerGroupsDocument,
        variables: {
          filters: {
            organizationId,
            clubId: params.clubId,
            isDeleted: params.isDeleted,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.playerGroups?.items ?? [];
      const totalCount = data?.playerGroups?.totalCount ?? 0;
      const mapped: SelectOption[] = items
        .map((g) => getFragmentData(PlayerGroupFieldsFragmentDoc, g))
        .map((g) => ({ value: g.id, label: g.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, enabled, organizationId, params.clubId, params.isDeleted, LIMIT]
  );

  const loadOne = useCallback(
    async (id: string): Promise<SelectOption | null> => {
      const { data } = await apolloClient.query({
        query: GetPlayerGroupDocument,
        variables: { id },
      });

      const group = data?.playerGroup
        ? getFragmentData(PlayerGroupFieldsFragmentDoc, data.playerGroup)
        : null;

      return group ? { value: group.id, label: group.name } : { value: id, label: id };
    },
    [apolloClient]
  );

  return {
    loadPage,
    loadOne,
  };
}
