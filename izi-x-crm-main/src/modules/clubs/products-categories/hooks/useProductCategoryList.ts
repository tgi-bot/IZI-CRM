import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetProductCategoriesDocument,
  ProductCategoryFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useProductCategoryList(params: { clubId: string; isDeleted?: boolean }) {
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

  const { data, loading } = useQuery(GetProductCategoriesDocument, {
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

  const categories =
    data?.productCategories?.items?.map((x) =>
      getFragmentData(ProductCategoryFieldsFragmentDoc, x)
    ) ?? [];

  const totalCount = data?.productCategories?.totalCount ?? 0;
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
    categories,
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
