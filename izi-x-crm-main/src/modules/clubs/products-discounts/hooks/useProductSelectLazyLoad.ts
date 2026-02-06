import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import {
  GetProductDocument,
  GetProductsForSelectDocument,
  ProductFieldsFragmentDoc,
  type GetProductQuery,
  type GetProductQueryVariables,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseProductSelectLazyLoadParams {
  clubId: string;
  isDeleted?: boolean;
}
export function useProductSelectLazyLoad({
  clubId,
  isDeleted = false,
}: UseProductSelectLazyLoadParams) {
  const apolloClient = useApolloClient();
  const LIMIT = 100;

  const loadPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetProductsForSelectDocument,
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

      const items = data?.products?.items ?? [];
      const totalCount = data?.products?.totalCount ?? 0;

      const mapped = items.map((p) => ({ value: p.id, label: p.name }));

      return {
        items: mapped,
        hasMore: offset + mapped.length < totalCount,
      };
    },
    [apolloClient, clubId, isDeleted]
  );

  const loadOne = useCallback(
    async (id: string): Promise<{ value: string; label: string } | null> => {
      const { data } = await apolloClient.query<GetProductQuery, GetProductQueryVariables>({
        query: GetProductDocument,
        variables: { id },
      });

      const product = data?.product
        ? getFragmentData(ProductFieldsFragmentDoc, data.product)
        : null;

      if (!product) return { value: id, label: id };

      return { value: product.id, label: product.name };
    },
    [apolloClient]
  );

  return {
    loadPage,
    loadOne,
  };
}
