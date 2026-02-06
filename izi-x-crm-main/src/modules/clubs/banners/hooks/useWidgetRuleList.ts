import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { GetWidgetRulesDocument, WidgetRuleFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

const DEFAULT_LIMIT = 50;

export interface UseWidgetRuleListParams {
  clubId: string;
  isDeleted?: boolean;
}
export function useWidgetRuleList(params: UseWidgetRuleListParams) {
  const ctrl = useListController({
    defaultPageSize: DEFAULT_LIMIT,
    makeKey: () => JSON.stringify({ clubId: params.clubId, isDeleted: params.isDeleted }),
  });

  const { data, loading } = useQuery(GetWidgetRulesDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        isDeleted: params.isDeleted,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const rules =
    data?.widgetRules?.items?.map((x) => getFragmentData(WidgetRuleFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.widgetRules?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ctrl.pageSize));

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    rules,
    totalCount,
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
