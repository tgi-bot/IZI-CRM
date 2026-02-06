import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetProductDiscountRulesDocument,
  ProductDiscountRuleFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export function useProductDiscountRuleList(params: { clubId: string }) {
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () => JSON.stringify({ clubId: params.clubId }),
  });

  const { data, loading } = useQuery(GetProductDiscountRulesDocument, {
    variables: {
      filters: { clubId: params.clubId },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const rules =
    data?.productDiscountRules?.items?.map((x) =>
      getFragmentData(ProductDiscountRuleFieldsFragmentDoc, x)
    ) ?? [];

  const totalCount = data?.productDiscountRules?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    rules,
    loading,
    pagination: {
      page: ctrl.page,
      limit: ctrl.pageSize,
      totalPages,
      total: totalCount,
      hasMore: ctrl.page < totalPages,
    },
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
