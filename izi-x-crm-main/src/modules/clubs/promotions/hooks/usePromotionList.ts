import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetPromotionsDocument,
  PromotionFieldsFragmentDoc,
  type PromotionFieldsFragment,
  type PurchaseChannel,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export interface UsePromotionListParams {
  clubId: string;
}
export function usePromotionList({ clubId }: UsePromotionListParams) {
  const [search, setSearch] = useState('');
  const [channels, setChannels] = useState<PurchaseChannel[]>([]);
  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        search: search.trim(),
        channels: channels.sort().join(','),
        inventoryView,
      }),
  });

  const { data, loading } = useQuery(GetPromotionsDocument, {
    variables: {
      filters: {
        clubId,
        isDeleted: inventoryView === 'archive',
        search: search.trim().length >= 2 ? search.trim() : undefined,
        channel: channels.length > 0 ? channels : undefined,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const promotions: PromotionFieldsFragment[] =
    data?.promotions?.items?.map((x) => getFragmentData(PromotionFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.promotions?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const handleSearchChange = useCallback((newSearch: string) => {
    setSearch(newSearch);
  }, []);

  const handleChannelsChange = useCallback((value: PurchaseChannel[]) => {
    setChannels(value);
  }, []);

  const handleInventoryViewChange = useCallback((value: 'active' | 'archive') => {
    setInventoryView(value);
  }, []);

  const handleResetFilters = useCallback(() => {
    setChannels([]);
    setSearch('');
  }, []);

  return {
    promotions,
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
      channels: {
        value: channels,
        onChange: handleChannelsChange,
      },
      inventoryView: {
        value: inventoryView,
        onChange: handleInventoryViewChange,
      },
      onReset: handleResetFilters,
    },
  };
}
