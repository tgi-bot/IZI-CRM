import { GetRolesDocument, RoleFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';

export function useRoleList(params: { organizationId: string }) {
  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () => JSON.stringify({ organizationId: params.organizationId }),
  });

  const { data, loading } = useQuery(GetRolesDocument, {
    variables: {
      limit: ctrl.pageSize,
      offset: ctrl.offset,
      orgId: params.organizationId,
    },
  });

  const roles = data?.roles?.items?.map((x) => getFragmentData(RoleFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.roles?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    roles,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
