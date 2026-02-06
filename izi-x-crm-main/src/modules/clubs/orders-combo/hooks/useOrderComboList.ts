import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetPlayerCombosDocument,
  PlayerComboFieldsFragmentDoc,
  OrderStatus,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useDebounce, useListController } from '@/src/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';
import { useCombosForSelectLazyLoad } from './useCombosForSelectLazyLoad';

const DEFAULT_LIMIT = 50;

export interface UseOrderComboListParams {
  clubId: string;
}
export function useOrderComboList({ clubId }: UseOrderComboListParams) {
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [comboId, setComboId] = useState<string | null>(null);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);
  const [priceFrom, setPriceFrom] = useState<number | null>(null);
  const [priceTo, setPriceTo] = useState<number | null>(null);
  const debouncedPriceFrom = useDebounce(priceFrom, 300);
  const debouncedPriceTo = useDebounce(priceTo, 300);
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        playerId,
        comboId,
        status,
        dateFrom,
        dateTo,
        debouncedPriceFrom,
        debouncedPriceTo,
      }),
  });

  const playerFilter =
    playerId === UNKNOWN_GUEST_VALUE
      ? { hasPhone: false }
      : playerId
        ? { playerIds: [playerId] }
        : undefined;

  const filters: {
    clubId: string;
    players: PlayerFilter;
    comboId?: string;
    status?: OrderStatus;
    dateRange?: { from: string; to: string };
    priceRange?: { from?: number; to?: number };
  } = {
    clubId,
    players: playerFilter,
    ...(comboId && { comboId }),
    ...(status && { status }),
    ...(dateFrom && dateTo && { dateRange: { from: dateFrom, to: dateTo } }),
    ...((debouncedPriceFrom !== null || debouncedPriceTo !== null) && {
      priceRange: {
        ...(debouncedPriceFrom !== null && { from: debouncedPriceFrom }),
        ...(debouncedPriceTo !== null && { to: debouncedPriceTo }),
      },
    }),
  };

  const { data, loading } = useQuery(GetPlayerCombosDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const orderCombos =
    data?.playerCombos?.items?.map((x) => getFragmentData(PlayerComboFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.playerCombos?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);
  const { loadCombosPage, loadComboOne } = useCombosForSelectLazyLoad({ clubId });
  const createFilterHandler = useCallback(<T>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value);
    };
  }, []);
  const handlePlayerIdChange = useCallback(createFilterHandler(setPlayerId), [createFilterHandler]);
  const handleComboIdChange = useCallback(createFilterHandler(setComboId), [createFilterHandler]);
  const handleStatusChange = useCallback(createFilterHandler(setStatus), [createFilterHandler]);
  const handleDateFromChange = useCallback(createFilterHandler(setDateFrom), [createFilterHandler]);
  const handleDateToChange = useCallback(createFilterHandler(setDateTo), [createFilterHandler]);
  const handlePriceFromChange = useCallback((value: number | undefined) => {
    setPriceFrom(value ?? null);
  }, []);
  const handlePriceToChange = useCallback((value: number | undefined) => {
    setPriceTo(value ?? null);
  }, []);
  const handleResetFilters = useCallback(() => {
    setPlayerId(null);
    setComboId(null);
    setStatus(null);
    setDateFrom(null);
    setDateTo(null);
    setPriceFrom(null);
    setPriceTo(null);
  }, []);

  return {
    orderCombos,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    loadCombosPage,
    loadComboOne,
    filters: {
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      comboId: {
        value: comboId,
        onChange: handleComboIdChange,
      },
      status: {
        value: status,
        onChange: handleStatusChange,
      },
      dateFrom: {
        value: dateFrom,
        onChange: handleDateFromChange,
      },
      dateTo: {
        value: dateTo,
        onChange: handleDateToChange,
      },
      priceFrom: {
        value: priceFrom,
        onChange: handlePriceFromChange,
      },
      priceTo: {
        value: priceTo,
        onChange: handlePriceToChange,
      },
      onReset: handleResetFilters,
    },
  };
}
