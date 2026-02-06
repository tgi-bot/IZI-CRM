import { GetOrganizationUsersDocument, UserFieldsFragmentDoc } from '@graphql/generated/graphql';
import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';

export function useUserList() {
  const { organizationId } = useCurrentOrganization();

  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () => JSON.stringify({ organizationId }),
  });

  const { data, loading } = useQuery(GetOrganizationUsersDocument, {
    variables: {
      organizationId,
      limit: ctrl.pageSize,
      offset: ctrl.offset,
      filters: undefined,
    },
  });

  const users =
    data?.organizationUsers?.items?.map((x) => getFragmentData(UserFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.organizationUsers?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    users,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
