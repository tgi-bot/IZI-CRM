import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetTariffDiscountRulesDocument,
  TariffDiscountRuleFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export function useTariffDiscountRuleList(params: { clubId: string }) {
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () => JSON.stringify({ clubId: params.clubId }),
  });

  const { data, loading } = useQuery(GetTariffDiscountRulesDocument, {
    variables: {
      filters: { clubId: params.clubId },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const rules =
    data?.tariffDiscountRules?.items?.map((x) =>
      getFragmentData(TariffDiscountRuleFieldsFragmentDoc, x)
    ) ?? [];

  const totalCount = data?.tariffDiscountRules?.totalCount ?? 0;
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
