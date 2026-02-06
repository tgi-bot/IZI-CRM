import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import {
  GetTariffDocument,
  GetTariffsForSelectDocument,
  TariffFieldsFragmentDoc,
  type GetTariffQuery,
  type GetTariffQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseTariffSelectLazyLoadParams {
  clubId: string;
  isDeleted?: boolean;
}
export function useTariffSelectLazyLoad({
  clubId,
  isDeleted = false,
}: UseTariffSelectLazyLoadParams) {
  const apolloClient = useApolloClient();
  const LIMIT = 100;

  const loadPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetTariffsForSelectDocument,
        variables: {
          filters: {
            clubId,
            isDeleted,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.tariffs?.items ?? [];
      const totalCount = data?.tariffs?.totalCount ?? 0;
      const mapped = items.map((t) => ({ value: t.id, label: t.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId, isDeleted]
  );

  const loadOne = useCallback(
    async (id: string): Promise<{ value: string; label: string } | null> => {
      const { data } = await apolloClient.query<GetTariffQuery, GetTariffQueryVariables>({
        query: GetTariffDocument,
        variables: { id },
      });

      const tariff = data?.tariff ? getFragmentData(TariffFieldsFragmentDoc, data.tariff) : null;

      if (!tariff) return { value: id, label: id };

      return { value: tariff.id, label: tariff.name };
    },
    [apolloClient]
  );

  return {
    loadPage,
    loadOne,
  };
}
