import { ClubBasicFieldsFragmentDoc, GetCrmClubsDocument } from '@graphql/generated/graphql';
import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useClubList(params: { organizationId: string }) {
  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () => JSON.stringify({ organizationId: params.organizationId }),
  });

  const { data, loading } = useQuery(GetCrmClubsDocument, {
    variables: {
      limit: ctrl.pageSize,
      offset: ctrl.offset,
      organizationId: params.organizationId,
    },
  });

  const clubs =
    data?.crmClubs?.items?.map((x) => getFragmentData(ClubBasicFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.crmClubs?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    clubs,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
