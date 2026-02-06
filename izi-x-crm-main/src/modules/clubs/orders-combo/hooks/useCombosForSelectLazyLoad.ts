import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import {
  ComboFieldsFragmentDoc,
  GetComboDocument,
  GetCombosForSelectDocument,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

type LoadCombosPageArgs = { offset: number; search?: string };
type LoadCombosPageResult = { items: Array<{ value: string; label: string }>; hasMore: boolean };

export function useCombosForSelectLazyLoad(params: { clubId: string }): {
  loadCombosPage: (args: LoadCombosPageArgs) => Promise<LoadCombosPageResult>;
  loadComboOne: (id: string) => Promise<{ value: string; label: string }>;
} {
  const apolloClient = useApolloClient();

  const loadCombosPage = useCallback(
    async ({ offset, search }: LoadCombosPageArgs): Promise<LoadCombosPageResult> => {
      const LIMIT = 100;
      const { data } = await apolloClient.query({
        query: GetCombosForSelectDocument,
        variables: {
          filters: {
            clubId: params.clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.combos?.items ?? [];
      const totalCount = data?.combos?.totalCount ?? 0;
      const mapped = items.map((c) => ({ value: c.id, label: c.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, params.clubId]
  );

  const loadComboOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetComboDocument,
        variables: { id },
      });

      const combo = data?.combo ? getFragmentData(ComboFieldsFragmentDoc, data.combo) : null;

      return combo ? { value: combo.id, label: combo.name } : { value: id, label: id };
    },
    [apolloClient]
  );

  return { loadCombosPage, loadComboOne };
}
