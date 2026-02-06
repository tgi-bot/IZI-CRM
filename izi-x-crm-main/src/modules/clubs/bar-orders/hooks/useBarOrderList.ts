import { useState, useCallback, useMemo, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetPlayerProductOrdersDocument,
  PlayerProductOrderFieldsFragmentDoc,
  PlayerProductOrderStatus,
  type PlayerProductOrderFilters,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const DEFAULT_LIMIT = 100;

export interface UseBarOrderListParams {
  clubId: string;
}
export function useBarOrderList({ clubId }: UseBarOrderListParams) {
  const [status, setStatus] = useState<PlayerProductOrderStatus[]>([]);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        status: status.sort().join(','),
        playerId,
        dateFrom,
        dateTo,
        search: search.trim(),
      }),
  });

  const playerFilter =
    playerId === UNKNOWN_GUEST_VALUE
      ? { hasPhone: false }
      : playerId
        ? { playerIds: [playerId] }
        : undefined;

  const filters: PlayerProductOrderFilters = {
    clubId,
    ...(status.length > 0 && { status }),
    ...(playerFilter && { players: playerFilter }),
    ...(dateFrom && dateTo && { dateRange: { from: dateFrom, to: dateTo } }),
    ...(search.trim().length >= 2 && { search: search.trim() }),
  };

  const { data, loading } = useQuery(GetPlayerProductOrdersDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const orders =
    data?.playerProductOrders?.items?.map((x) =>
      getFragmentData(PlayerProductOrderFieldsFragmentDoc, x)
    ) ?? [];

  const totalCount = data?.playerProductOrders?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const createFilterHandler = useCallback(<T>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value);
    };
  }, []);

  const handleStatusChange = useCallback((value: PlayerProductOrderStatus[]) => {
    setStatus(value);
  }, []);
  const handlePlayerIdChange = useCallback(createFilterHandler(setPlayerId), [createFilterHandler]);
  const handleDateFromChange = useCallback(createFilterHandler(setDateFrom), [createFilterHandler]);
  const handleDateToChange = useCallback(createFilterHandler(setDateTo), [createFilterHandler]);
  const handleSearchChange = useCallback((value: string) => setSearch(value), []);

  const handleResetFilters = useCallback(() => {
    setStatus([]);
    setPlayerId(null);
    setDateFrom(null);
    setDateTo(null);
    setSearch('');
  }, []);

  const hasActiveFilters = useMemo(() => {
    return (
      status.length > 0 ||
      playerId !== null ||
      dateFrom !== null ||
      dateTo !== null ||
      search.trim().length >= 2
    );
  }, [status, playerId, dateFrom, dateTo, search]);

  return {
    orders,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    filters: {
      status: {
        value: status,
        onChange: handleStatusChange,
      },
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      dateFrom: {
        value: dateFrom,
        onChange: handleDateFromChange,
      },
      dateTo: {
        value: dateTo,
        onChange: handleDateToChange,
      },
      search: {
        value: search,
        onChange: handleSearchChange,
      },
      onReset: handleResetFilters,
    },
    hasActiveFilters,
  };
}
