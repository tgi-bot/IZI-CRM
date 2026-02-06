import { useClubList } from '@/src/modules/organizations/club-list/hooks/useClubList';

export function useClubPaymentMethodConfigList(params: { organizationId: string }) {
  const clubList = useClubList({ organizationId: params.organizationId });

  return {
    clubs: clubList.clubs,
    totalCount: clubList.totalCount ?? 0,
    loading: clubList.loading,
    page: clubList.page,
    pageSize: clubList.pageSize,
    onPageChange: clubList.onPageChange,
    onPageSizeChange: clubList.onPageSizeChange,
  };
}
