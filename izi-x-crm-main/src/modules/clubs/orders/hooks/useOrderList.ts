import { useState, useCallback, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetOrdersDocument,
  OrderFieldsFragmentDoc,
  OrderStatus,
  OrderPaymentStatus,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useDebounce, useListController } from '@/src/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const DEFAULT_LIMIT = 50;

export interface UseOrderListParams {
  clubId: string;
}
export function useOrderList({ clubId }: UseOrderListParams) {
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<OrderPaymentStatus | null>(null);
  const [dateFrom, setDateFrom] = useState<string | null>(null);
  const [dateTo, setDateTo] = useState<string | null>(null);

  const debouncedDateFrom = useDebounce(dateFrom, 300);
  const debouncedDateTo = useDebounce(dateTo, 300);

  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () =>
      JSON.stringify({
        clubId,
        playerId,
        status,
        paymentStatus,
        debouncedDateFrom,
        debouncedDateTo,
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
    status?: OrderStatus;
    paymentStatus?: OrderPaymentStatus;
    dateRange?: { from: string; to: string };
  } = {
    clubId,
    players: playerFilter,
    ...(status && { status }),
    ...(paymentStatus && { paymentStatus }),
    ...(debouncedDateFrom &&
      debouncedDateTo && {
        dateRange: { from: debouncedDateFrom, to: debouncedDateTo },
      }),
  };

  const { data, loading } = useQuery(GetOrdersDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const orders = data?.orders?.items?.map((x) => getFragmentData(OrderFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.orders?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  const createFilterHandler = useCallback(<T>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value);
    };
  }, []);

  const handlePlayerIdChange = useCallback(createFilterHandler(setPlayerId), [createFilterHandler]);
  const handleStatusChange = useCallback(createFilterHandler(setStatus), [createFilterHandler]);
  const handlePaymentStatusChange = useCallback(createFilterHandler(setPaymentStatus), [
    createFilterHandler,
  ]);
  const handleDateFromChange = useCallback(createFilterHandler(setDateFrom), [createFilterHandler]);
  const handleDateToChange = useCallback(createFilterHandler(setDateTo), [createFilterHandler]);

  const handleResetFilters = useCallback(() => {
    setPlayerId(null);
    setStatus(null);
    setPaymentStatus(null);
    setDateFrom(null);
    setDateTo(null);
  }, []);

  return {
    orders,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    filters: {
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      status: {
        value: status,
        onChange: handleStatusChange,
      },
      paymentStatus: {
        value: paymentStatus,
        onChange: handlePaymentStatusChange,
      },
      dateFrom: {
        value: dateFrom,
        onChange: handleDateFromChange,
      },
      dateTo: {
        value: dateTo,
        onChange: handleDateToChange,
      },
      onReset: handleResetFilters,
    },
  };
}
