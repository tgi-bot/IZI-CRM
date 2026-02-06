import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetProductsForWarehouseDocument,
  type ProductFilters,
  type WarehouseProductFieldsFragment,
} from '@graphql/generated/graphql';

const DEFAULT_LIMIT = 500;

export interface UseWarehouseProductsParams {
  clubId: string;
  hasFilters: boolean;
}
export function useWarehouseProducts({ clubId, hasFilters }: UseWarehouseProductsParams) {
  const [search, setSearch] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const pageSize = DEFAULT_LIMIT;
  const offset = (page - 1) * pageSize;
  const filters: ProductFilters = {
    clubId,
    isDeleted: false,
    search: hasFilters && search.trim().length >= 2 ? search.trim() : undefined,
    categoryIds: hasFilters && categoryIds.length > 0 ? categoryIds : undefined,
  };
  const { data, loading } = useQuery(GetProductsForWarehouseDocument, {
    variables: {
      filters,
      limit: pageSize,
      offset,
    },
  });
  const products: WarehouseProductFieldsFragment[] = (data?.products?.items ??
    []) as WarehouseProductFieldsFragment[];
  const totalCount = data?.products?.totalCount ?? 0;
  const totalPages = Math.ceil(totalCount / pageSize);
  const handleSearchChange = (newSearch: string) => {
    setSearch(newSearch);
    setPage(1);
  };

  const handleCategoryIdsChange = (value: string[]) => {
    setCategoryIds(value);
    setPage(1);
  };

  const handleResetFilters = () => {
    setCategoryIds([]);
    setSearch('');
    setPage(1);
  };

  return {
    products,
    pagination: {
      page,
      limit: pageSize,
      totalPages,
      total: totalCount,
      hasMore: page < totalPages,
    },
    loading,
    onPageChange: setPage,
    filters: {
      search: {
        value: search,
        onChange: handleSearchChange,
      },
      categoryIds: {
        value: categoryIds,
        onChange: handleCategoryIdsChange,
      },
      onReset: handleResetFilters,
    },
  };
}
