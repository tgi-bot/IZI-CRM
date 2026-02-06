import { useQuery } from '@apollo/client/react';
import {
  GetWarehouseOperationsDocument,
  WarehouseOperationFieldsFragmentDoc,
  type WarehouseOperationFilters,
  type WarehouseOperationType,
  type DateRangeInput,
  type WarehouseOperationFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseWarehouseOperationsParams {
  clubId: string;
  filters?: {
    type?: WarehouseOperationType;
    dateRange?: {
      from: string;
      to: string;
    };
  };
  pagination: {
    page: number;
    limit: number;
  };
}
export function useWarehouseOperations(params: UseWarehouseOperationsParams) {
  const { clubId, filters, pagination } = params;
  const offset = (pagination.page - 1) * pagination.limit;
  const graphqlFilters: WarehouseOperationFilters = {
    clubId,
    ...(filters?.type && { type: filters.type }),
    ...(filters?.dateRange && {
      dateRange: {
        from: filters.dateRange.from,
        to: filters.dateRange.to,
      } as DateRangeInput,
    }),
  };
  const { data, loading } = useQuery(GetWarehouseOperationsDocument, {
    variables: {
      filters: graphqlFilters,
      limit: pagination.limit,
      offset,
    },
  });
  const items = data?.warehouseOperations.items ?? [];
  const operations: WarehouseOperationFieldsFragment[] = items.map((item) =>
    getFragmentData(WarehouseOperationFieldsFragmentDoc, item)
  );
  const totalCount = data?.warehouseOperations.totalCount ?? 0;

  return {
    operations,
    pagination: {
      page: pagination.page,
      limit: pagination.limit,
      totalPages: Math.ceil(totalCount / pagination.limit),
      total: totalCount,
    },
    loading,
  };
}
