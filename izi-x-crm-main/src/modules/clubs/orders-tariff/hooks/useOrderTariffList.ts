import { useState, useCallback, useEffect } from 'react';
import { useApolloClient, useQuery } from '@apollo/client/react';
import {
  GetPlayerTariffsDocument,
  PlayerTariffFieldsFragmentDoc,
  PlayerTariffStatus,
  GetTariffDocument,
  GetTariffsForSelectDocument,
  type GetTariffQuery,
  type GetTariffQueryVariables,
  TariffFieldsFragmentDoc,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useDebounce, useListController } from '@/src/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const DEFAULT_LIMIT = 50;

export interface UseOrderTariffListParams {
  clubId: string;
}
export function useOrderTariffList({ clubId }: UseOrderTariffListParams) {
  const apolloClient = useApolloClient();
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [tariffId, setTariffId] = useState<string | null>(null);
  const [status, setStatus] = useState<PlayerTariffStatus | null>(null);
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
        tariffId,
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
    tariffId?: string;
    status?: PlayerTariffStatus;
    dateRange?: { from: string; to: string };
    priceRange?: { from?: number; to?: number };
  } = {
    clubId,
    players: playerFilter,
    ...(tariffId && { tariffId }),
    ...(status && { status }),
    ...(dateFrom && dateTo && { dateRange: { from: dateFrom, to: dateTo } }),
    ...((debouncedPriceFrom !== null || debouncedPriceTo !== null) && {
      priceRange: {
        ...(debouncedPriceFrom !== null && { from: debouncedPriceFrom }),
        ...(debouncedPriceTo !== null && { to: debouncedPriceTo }),
      },
    }),
  };

  const { data, loading } = useQuery(GetPlayerTariffsDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const orderTariffs =
    data?.playerTariffs?.items?.map((x) => getFragmentData(PlayerTariffFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.playerTariffs?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);
  const loadTariffsPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const LIMIT = 100;
      const { data } = await apolloClient.query({
        query: GetTariffsForSelectDocument,
        variables: {
          filters: {
            clubId,
            isDeleted: false,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.tariffs?.items ?? [];
      const totalCount = data?.tariffs?.totalCount ?? 0;
      const mapped = items.map((t) => ({ value: t.id, label: t.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId]
  );

  const loadTariffOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query<GetTariffQuery, GetTariffQueryVariables>({
        query: GetTariffDocument,
        variables: { id },
      });

      const tariff = data?.tariff ? getFragmentData(TariffFieldsFragmentDoc, data.tariff) : null;

      return tariff ? { value: tariff.id, label: tariff.name } : { value: id, label: id };
    },
    [apolloClient]
  );
  const createFilterHandler = useCallback(<T>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value);
    };
  }, []);
  const handlePlayerIdChange = useCallback(createFilterHandler(setPlayerId), [createFilterHandler]);
  const handleTariffIdChange = useCallback(createFilterHandler(setTariffId), [createFilterHandler]);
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
    setTariffId(null);
    setStatus(null);
    setDateFrom(null);
    setDateTo(null);
    setPriceFrom(null);
    setPriceTo(null);
  }, []);

  return {
    orderTariffs,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    loadTariffsPage,
    loadTariffOne,
    filters: {
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      tariffId: {
        value: tariffId,
        onChange: handleTariffIdChange,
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
