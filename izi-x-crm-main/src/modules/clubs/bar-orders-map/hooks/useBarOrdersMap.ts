import { useState, useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetPlayerProductOrdersDocument,
  PlayerProductOrderFieldsFragmentDoc,
  PlayerProductOrderStatus,
  type PlayerProductOrderFieldsFragment,
  type PlayerProductOrderFilters,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useCurrentClub } from '@/src/pages/crm/hooks';

const DEFAULT_LIMIT = 100;

function useBarOrdersByStatus(params: {
  clubId: string;
  status: PlayerProductOrderStatus;
  pageSize: number;
  offset: number;
}): {
  orders: PlayerProductOrderFieldsFragment[];
  totalCount: number;
  loading: boolean;
} {
  const { data, loading } = useQuery(GetPlayerProductOrdersDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        status: [params.status],
        players: undefined,
      } as PlayerProductOrderFilters,
      limit: params.pageSize,
      offset: params.offset,
    },
  });

  const orders = useMemo(
    () =>
      (data?.playerProductOrders?.items ?? []).map((item) =>
        getFragmentData(PlayerProductOrderFieldsFragmentDoc, item)
      ),
    [data]
  );

  return {
    orders,
    totalCount: data?.playerProductOrders?.totalCount ?? 0,
    loading,
  };
}

export const useBarOrdersMap = () => {
  const { clubId } = useCurrentClub();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_LIMIT);
  const offset = (page - 1) * pageSize;
  const pending = useBarOrdersByStatus({
    clubId,
    status: PlayerProductOrderStatus.Pending,
    pageSize,
    offset,
  });
  const preparing = useBarOrdersByStatus({
    clubId,
    status: PlayerProductOrderStatus.Preparing,
    pageSize,
    offset,
  });
  const prepared = useBarOrdersByStatus({
    clubId,
    status: PlayerProductOrderStatus.Prepared,
    pageSize,
    offset,
  });

  const totalCount = Math.max(pending.totalCount, preparing.totalCount, prepared.totalCount);
  const loading = pending.loading || preparing.loading || prepared.loading;

  return {
    pendingOrders: pending.orders,
    preparingOrders: preparing.orders,
    preparedOrders: prepared.orders,
    loading,
    totalCount,
    page,
    pageSize,
    onPageChange: setPage,
    onPageSizeChange: (newPageSize: number) => {
      setPageSize(newPageSize);
      setPage(1);
    },
  };
};
