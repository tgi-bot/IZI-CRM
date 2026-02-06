import { GetSchedulesDocument, ScheduleFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useScheduleList(params: { clubId: string; isDeleted?: boolean }) {
  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () => JSON.stringify({ clubId: params.clubId, isDeleted: params.isDeleted }),
  });

  const { data, loading } = useQuery(GetSchedulesDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        isDeleted: params.isDeleted,
      },
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const schedules =
    data?.schedules?.items?.map((x) => getFragmentData(ScheduleFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.schedules?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    schedules,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
