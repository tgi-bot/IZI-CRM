import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetTransactionTagsDocument,
  TransactionTagFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useTransactionTagList(params: { organizationId: string; isDeleted?: boolean }) {
  const [search, setSearch] = useState('');

  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () =>
      JSON.stringify({
        organizationId: params.organizationId,
        isDeleted: params.isDeleted,
        search: search.trim(),
      }),
  });

  const { data, loading } = useQuery(GetTransactionTagsDocument, {
    variables: {
      limit: ctrl.pageSize,
      offset: ctrl.offset,
      filters: {
        organizationId: params.organizationId,
        isDeleted: params.isDeleted,
        search: search.trim().length >= 2 ? search.trim() : undefined,
      },
    },
  });

  const tags =
    data?.transactionTags?.items?.map((x) => getFragmentData(TransactionTagFieldsFragmentDoc, x)) ??
    [];

  const totalCount = data?.transactionTags?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const handleSearchChange = useCallback((newSearch: string) => {
    setSearch(newSearch);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearch('');
  }, []);

  return {
    tags,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    filters: {
      search: {
        value: search,
        onChange: handleSearchChange,
      },
      onReset: handleResetFilters,
    },
  };
}
