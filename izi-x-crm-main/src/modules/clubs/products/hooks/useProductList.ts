import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetProductsDocument,
  ProductFieldsFragmentDoc,
  type ProductFieldsFragment,
  type PurchaseChannel,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export interface UseProductListParams {
  clubId: string;
}
export function useProductList({ clubId }: UseProductListParams) {
  const [search, setSearch] = useState('');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [channels, setChannels] = useState<PurchaseChannel[]>([]);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        search: search.trim(),
        categoryIds: categoryIds.sort().join(','),
        channels: channels.sort().join(','),
        showLowStockOnly,
        inventoryView,
      }),
  });

  const { data, loading } = useQuery(GetProductsDocument, {
    variables: {
      filters: {
        clubId,
        isDeleted: inventoryView === 'archive',
        search: search.trim().length >= 2 ? search.trim() : undefined,
        categoryIds: categoryIds.length > 0 ? categoryIds : undefined,
        channel: channels.length > 0 ? channels : undefined,
        showLowStockOnly: inventoryView === 'archive' ? undefined : showLowStockOnly,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const products: ProductFieldsFragment[] =
    data?.products?.items?.map((x) => getFragmentData(ProductFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.products?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const handleSearchChange = useCallback((newSearch: string) => {
    setSearch(newSearch);
  }, []);

  const handleCategoryIdsChange = useCallback((value: string[]) => {
    setCategoryIds(value);
  }, []);

  const handleChannelsChange = useCallback((value: PurchaseChannel[]) => {
    setChannels(value);
  }, []);

  const handleShowLowStockOnlyChange = useCallback((value: boolean) => {
    setShowLowStockOnly(value);
  }, []);

  const handleInventoryViewChange = useCallback((value: 'active' | 'archive') => {
    setInventoryView(value);
    if (value === 'archive') {
      setShowLowStockOnly(false);
    }
  }, []);

  const handleResetFilters = useCallback(() => {
    setCategoryIds([]);
    setChannels([]);
    setShowLowStockOnly(false);
    setSearch('');
  }, []);

  return {
    products,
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
      categoryIds: {
        value: categoryIds,
        onChange: handleCategoryIdsChange,
      },
      channels: {
        value: channels,
        onChange: handleChannelsChange,
      },
      showLowStockOnly: {
        value: showLowStockOnly,
        onChange: handleShowLowStockOnlyChange,
      },
      inventoryView: {
        value: inventoryView,
        onChange: handleInventoryViewChange,
      },
      onReset: handleResetFilters,
    },
  };
}
