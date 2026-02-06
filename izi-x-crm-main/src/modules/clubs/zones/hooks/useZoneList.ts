import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetZonesDocument,
  ZoneFieldsFragmentDoc,
  type ZoneFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useZoneList(params: { clubId: string }) {
  const [search, setSearch] = useState('');

  const ctrl = useListController({
    defaultPageSize: 50,
    makeKey: () =>
      JSON.stringify({
        clubId: params.clubId,
        search: search.trim(),
      }),
  });

  const { data, loading } = useQuery(GetZonesDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        search: search.trim().length >= 2 ? search.trim() : undefined,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const zones: ZoneFieldsFragment[] =
    data?.zones?.items?.map((x) => getFragmentData(ZoneFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.zones?.totalCount ?? 0;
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
    zones,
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
