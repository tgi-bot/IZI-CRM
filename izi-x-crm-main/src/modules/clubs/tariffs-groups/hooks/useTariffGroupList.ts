import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { GetTariffGroupsDocument, TariffGroupFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useTariffGroupList(params: { clubId: string; isDeleted?: boolean }) {
  const [search, setSearch] = useState('');

  const ctrl = useListController({
    defaultPageSize: 100,
    makeKey: () =>
      JSON.stringify({
        clubId: params.clubId,
        isDeleted: params.isDeleted ?? false,
        search: search.trim(),
      }),
  });

  const { data, loading } = useQuery(GetTariffGroupsDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        isDeleted: params.isDeleted ?? false,
        search: search.trim().length >= 2 ? search.trim() : undefined,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const groups =
    data?.tariffGroups?.items?.map((x) => getFragmentData(TariffGroupFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.tariffGroups?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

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
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    loading,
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
