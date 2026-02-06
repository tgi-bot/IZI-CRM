import { useState, useCallback, useEffect } from 'react';
import { useApolloClient, useQuery } from '@apollo/client/react';
import {
  GetPlayerProductsDocument,
  PlayerProductFieldsFragmentDoc,
  PlayerProductStatus,
  GetProductDocument,
  GetProductsForSelectDocument,
  type GetProductQuery,
  type GetProductQueryVariables,
  ProductFieldsFragmentDoc,
  type PlayerFilter,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useDebounce, useListController } from '@/src/hooks';
import { UNKNOWN_GUEST_VALUE } from '@/src/components';

const DEFAULT_LIMIT = 100;

export interface UseOrderProductListParams {
  clubId: string;
}
export function useOrderProductList({ clubId }: UseOrderProductListParams) {
  const apolloClient = useApolloClient();
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [productId, setProductId] = useState<string | null>(null);
  const [status, setStatus] = useState<PlayerProductStatus | null>(null);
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
        productId,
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
    productId?: string;
    status?: PlayerProductStatus;
    dateRange?: { from: string; to: string };
    priceRange?: { from?: number; to?: number };
  } = {
    clubId,
    players: playerFilter,
    ...(productId && { productId }),
    ...(status && { status }),
    ...(dateFrom && dateTo && { dateRange: { from: dateFrom, to: dateTo } }),
    ...((debouncedPriceFrom !== null || debouncedPriceTo !== null) && {
      priceRange: {
        ...(debouncedPriceFrom !== null && { from: debouncedPriceFrom }),
        ...(debouncedPriceTo !== null && { to: debouncedPriceTo }),
      },
    }),
  };

  const { data, loading } = useQuery(GetPlayerProductsDocument, {
    variables: {
      filters,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const orderProducts =
    data?.playerProducts?.items?.map((x) => getFragmentData(PlayerProductFieldsFragmentDoc, x)) ??
    [];

  const totalCount = data?.playerProducts?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);
  const loadProductsPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const LIMIT = 100;
      const { data } = await apolloClient.query({
        query: GetProductsForSelectDocument,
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

      const items = data?.products?.items ?? [];
      const totalCount = data?.products?.totalCount ?? 0;
      const mapped = items.map((p) => ({ value: p.id, label: p.name }));

      return { items: mapped, hasMore: offset + mapped.length < totalCount };
    },
    [apolloClient, clubId]
  );

  const loadProductOne = useCallback(
    async (id: string) => {
      const { data } = await apolloClient.query<GetProductQuery, GetProductQueryVariables>({
        query: GetProductDocument,
        variables: { id },
      });

      const product = data?.product
        ? getFragmentData(ProductFieldsFragmentDoc, data.product)
        : null;

      return product ? { value: product.id, label: product.name } : { value: id, label: id };
    },
    [apolloClient]
  );
  const createFilterHandler = useCallback(<T>(setter: (value: T) => void) => {
    return (value: T) => {
      setter(value);
    };
  }, []);
  const handlePlayerIdChange = useCallback(createFilterHandler(setPlayerId), [createFilterHandler]);
  const handleProductIdChange = useCallback(createFilterHandler(setProductId), [
    createFilterHandler,
  ]);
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
    setProductId(null);
    setStatus(null);
    setDateFrom(null);
    setDateTo(null);
    setPriceFrom(null);
    setPriceTo(null);
  }, []);

  return {
    orderProducts,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
    loadProductsPage,
    loadProductOne,
    filters: {
      playerId: {
        value: playerId,
        onChange: handlePlayerIdChange,
      },
      productId: {
        value: productId,
        onChange: handleProductIdChange,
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
