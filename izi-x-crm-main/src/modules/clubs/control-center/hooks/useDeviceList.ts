import { skipToken, useSuspenseQuery } from '@apollo/client/react';
import {
  GetDevicesDocument,
  DeviceFieldsFragmentDoc,
  type GetDevicesQuery,
  type GetDevicesQueryVariables,
  type DeviceFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export type DeviceWithAvailability = DeviceFieldsFragment;
export interface UseDeviceListParams {
  clubId: string;
  zoneIds?: string[];
}
export function useDeviceList(params: UseDeviceListParams) {
  const { data } = useSuspenseQuery<GetDevicesQuery, GetDevicesQueryVariables>(
    GetDevicesDocument,
    params.clubId
      ? {
          variables: {
            filters: {
              clubId: params.clubId,
              isDeleted: false,
              zoneIds: params.zoneIds && params.zoneIds.length > 0 ? params.zoneIds : undefined,
            },
          },
          fetchPolicy: 'cache-and-network',
        }
      : skipToken
  );
  const devices: DeviceWithAvailability[] =
    data?.devices?.items?.map((item) => getFragmentData(DeviceFieldsFragmentDoc, item)) ?? [];

  return {
    devices,
    totalCount: data?.devices?.totalCount ?? 0,
    loading: false,
  };
}
