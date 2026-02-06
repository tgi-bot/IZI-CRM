import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { GetPlayerGroupsDocument, PlayerGroupFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function usePlayerGroupList(params: { organizationId: string }) {
  const [search, setSearch] = useState('');

  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () =>
      JSON.stringify({
        organizationId: params.organizationId,
        search: search.trim(),
      }),
  });

  const { data, loading } = useQuery(GetPlayerGroupsDocument, {
    variables: {
      filters: {
        organizationId: params.organizationId,
        search: search.trim().length >= 2 ? search.trim() : undefined,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const groups =
    data?.playerGroups?.items?.map((x) => getFragmentData(PlayerGroupFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.playerGroups?.totalCount ?? 0;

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
    groups,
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
