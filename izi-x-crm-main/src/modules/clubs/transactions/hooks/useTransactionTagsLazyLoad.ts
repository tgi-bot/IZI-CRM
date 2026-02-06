import { useCallback } from 'react';
import { useApolloClient } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetTransactionTagDocument,
  GetTransactionTagsDocument,
  TransactionTagFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';

type LoadTagsPageArgs = { offset: number; search?: string };
type LoadTagsPageResult = { items: Array<{ value: string; label: string }>; hasMore: boolean };

export function useTransactionTagsLazyLoad(): {
  loadTagsPage: (args: LoadTagsPageArgs) => Promise<LoadTagsPageResult>;
  loadTagOne: (id: string) => Promise<{ value: string; label: string }>;
} {
  const apolloClient = useApolloClient();
  const { organizationId } = useCurrentOrganization();

  const loadTagsPage = useCallback(
    async ({ offset, search }: LoadTagsPageArgs): Promise<LoadTagsPageResult> => {
      if (!organizationId) return { items: [], hasMore: false };

      const LIMIT = 100;
      const { data } = await apolloClient.query({
        query: GetTransactionTagsDocument,
        variables: {
          filters: {
            organizationId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.transactionTags?.items ?? [];
      const totalCount = data?.transactionTags?.totalCount ?? 0;

      const mapped = items.map((t) => {
        const tag = getFragmentData(TransactionTagFieldsFragmentDoc, t);

        return { value: tag.id, label: tag.title };
      });

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, organizationId]
  );

  const loadTagOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query({
        query: GetTransactionTagDocument,
        variables: { id },
      });

      const tag = data?.transactionTag
        ? getFragmentData(TransactionTagFieldsFragmentDoc, data.transactionTag)
        : null;

      return tag ? { value: tag.id, label: tag.title } : { value: id, label: id };
    },
    [apolloClient]
  );

  return { loadTagsPage, loadTagOne };
}
