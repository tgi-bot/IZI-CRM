import { useEffect, useMemo } from 'react';
import { useQuery, skipToken } from '@apollo/client/react';
import {
  GetClubPaymentMethodConfigsDocument,
  type GetClubPaymentMethodConfigsQuery,
  type GetClubPaymentMethodConfigsQueryVariables,
} from '@graphql/generated/graphql';

export function usePaymentMethodConfigsBatch(organizationId: string) {
  const { data, loading, fetchMore } = useQuery<
    GetClubPaymentMethodConfigsQuery,
    GetClubPaymentMethodConfigsQueryVariables
  >(
    GetClubPaymentMethodConfigsDocument,
    !organizationId
      ? skipToken
      : {
          variables: {
            limit: 100,
            offset: 0,
            filters: {
              organizationId,
            } as unknown as GetClubPaymentMethodConfigsQueryVariables['filters'],
          },
          fetchPolicy: 'cache-first',
        }
  );
  const allItems = useMemo(() => {
    return data?.clubPaymentMethodConfigs?.items ?? [];
  }, [data]);
  const totalCount = data?.clubPaymentMethodConfigs?.totalCount ?? 0;

  useEffect(() => {
    if (
      !loading &&
      allItems.length > 0 &&
      allItems.length < totalCount &&
      fetchMore &&
      organizationId
    ) {
      fetchMore({
        variables: {
          limit: 100,
          offset: allItems.length,
          filters: {
            organizationId,
          } as unknown as GetClubPaymentMethodConfigsQueryVariables['filters'],
        },
      });
    }
  }, [loading, allItems.length, totalCount, organizationId, fetchMore]);

  return {
    items: allItems,
    loading,
  };
}
