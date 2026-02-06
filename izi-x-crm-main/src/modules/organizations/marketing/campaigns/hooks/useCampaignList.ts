import { CampaignFieldsFragmentDoc, GetCampaignsDocument } from '@graphql/generated/graphql';
import { useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import { useListController } from '@/src/hooks';
import { useCurrentOrganization } from '@/src/pages/crm/hooks';

export function useCampaignList() {
  const { organizationId } = useCurrentOrganization();

  const ctrl = useListController({
    defaultPageSize: 20,
    makeKey: () => JSON.stringify({ organizationId }),
  });

  const { data, loading } = useQuery(GetCampaignsDocument, {
    variables: {
      organizationId: organizationId || '',
      limit: ctrl.pageSize,
      offset: ctrl.offset,
    },
  });

  const campaigns =
    data?.campaigns?.items?.map((x) => getFragmentData(CampaignFieldsFragmentDoc, x)) ?? [];

  const totalCount = data?.campaigns?.totalCount ?? 0;

  useEffect(() => {
    ctrl.clampPageToTotal({ totalCount, loading });
  }, [totalCount, loading, ctrl.page, ctrl.offset]);

  return {
    campaigns,
    totalCount,
    loading,
    page: ctrl.page,
    pageSize: ctrl.pageSize,
    onPageChange: ctrl.setPage,
    onPageSizeChange: ctrl.setPageSize,
  };
}
