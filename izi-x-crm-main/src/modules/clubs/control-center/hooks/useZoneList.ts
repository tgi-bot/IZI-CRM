import {
  GetZonesDocument,
  ZoneFieldsFragmentDoc,
  type GetZonesQuery,
  type GetZonesQueryVariables,
  type ZoneFieldsFragment,
} from '@graphql/generated/graphql';
import { skipToken, useSuspenseQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseZoneListParams {
  clubId: string;
}
export function useZoneList(params: UseZoneListParams) {
  const { data } = useSuspenseQuery<GetZonesQuery, GetZonesQueryVariables>(
    GetZonesDocument,
    params.clubId
      ? {
          variables: {
            filters: {
              clubId: params.clubId,
            },
            limit: 100,
            offset: 0,
          },
          fetchPolicy: 'cache-and-network',
        }
      : skipToken
  );
  const zones: ZoneFieldsFragment[] =
    data?.zones?.items?.map((item) => getFragmentData(ZoneFieldsFragmentDoc, item)) ?? [];

  return {
    zones,
    loading: false,
  };
}
