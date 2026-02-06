import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetTariffsDocument,
  TariffFieldsFragmentDoc,
  type PurchaseChannel,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export interface UseTariffListParams {
  clubId: string;
}
export function useTariffList({ clubId }: UseTariffListParams) {
  const [search, setSearch] = useState('');
  const [tariffGroupIds, setTariffGroupIds] = useState<string[]>([]);
  const [channels, setChannels] = useState<PurchaseChannel[]>([]);
  const [inventoryView, setInventoryView] = useState<'active' | 'archive'>('active');

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        search: search.trim(),
        tariffGroupIds: tariffGroupIds.sort().join(','),
        channels: channels.sort().join(','),
        inventoryView,
      }),
  });

  const { data, loading } = useQuery(GetTariffsDocument, {
    variables: {
      filters: {
        clubId,
        isDeleted: inventoryView === 'archive',
        search: search.trim().length >= 2 ? search.trim() : undefined,
        tariffGroupIds: tariffGroupIds.length > 0 ? tariffGroupIds : undefined,
        channel: channels.length > 0 ? channels : undefined,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const tariffs =
    data?.tariffs?.items?.map((x) => getFragmentData(TariffFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.tariffs?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const handleSearchChange = useCallback((newSearch: string) => {
    setSearch(newSearch);
  }, []);

  const handleTariffGroupIdsChange = useCallback((value: string[]) => {
    setTariffGroupIds(value);
  }, []);

  const handleChannelsChange = useCallback((value: PurchaseChannel[]) => {
    setChannels(value);
  }, []);

  const handleInventoryViewChange = useCallback((value: 'active' | 'archive') => {
    setInventoryView(value);
  }, []);

  const handleResetFilters = useCallback(() => {
    setTariffGroupIds([]);
    setChannels([]);
    setSearch('');
  }, []);

  return {
    tariffs,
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
      tariffGroupIds: {
        value: tariffGroupIds,
        onChange: handleTariffGroupIdsChange,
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
