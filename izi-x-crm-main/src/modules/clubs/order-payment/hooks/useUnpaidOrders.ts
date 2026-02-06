import {
  GetOrdersDocument,
  OrderFieldsFragmentDoc,
  OrderPaymentStatus,
} from '@graphql/generated/graphql';
import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

interface UseUnpaidOrdersProps {
  clubId: string;
}

export const useUnpaidOrders = ({ clubId }: UseUnpaidOrdersProps) => {
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () => JSON.stringify({ clubId }),
  });

  const { data, loading } = useQuery(GetOrdersDocument, {
    variables: {
      filters: {
        clubId,
        paymentStatus: OrderPaymentStatus.Unpaid,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const orders = data?.orders?.items?.map((x) => getFragmentData(OrderFieldsFragmentDoc, x)) ?? [];
  const totalCount = data?.orders?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    orders,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
};
