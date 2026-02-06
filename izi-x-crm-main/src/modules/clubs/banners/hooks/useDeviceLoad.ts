import { useMemo } from 'react';
import { useQuery, skipToken } from '@apollo/client/react';
import {
  GetDevicesDocument,
  DeviceFieldsFragmentDoc,
  type GetDevicesQuery,
  type GetDevicesQueryVariables,
  type DeviceFieldsFragment,
  DeviceType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseDeviceLoadParams {
  clubId: string;
  isDeleted?: boolean;
}
export function useDeviceLoad(params: UseDeviceLoadParams) {
  const { data, loading } = useQuery<GetDevicesQuery, GetDevicesQueryVariables>(
    GetDevicesDocument,
    !params.clubId
      ? skipToken
      : {
          variables: {
            filters: {
              clubId: params.clubId,
              isDeleted: params.isDeleted,
              types: [DeviceType.Pc],
            },
          },
          fetchPolicy: 'cache-and-network',
        }
  );
  const devices = useMemo(() => {
    if (!data?.devices?.items) return [];

    return data.devices.items.map((item) => getFragmentData(DeviceFieldsFragmentDoc, item));
  }, [data]);
  const zones = useMemo(() => {
    const zoneMap = new Map<string, DeviceFieldsFragment[]>();

    devices.forEach((device) => {
      if (device.zoneId) {
        const existing = zoneMap.get(device.zoneId) || [];

        zoneMap.set(device.zoneId, [...existing, device]);
      }
    });

    return Array.from(zoneMap.entries()).map(([zoneId, zoneDevices]) => ({
      zoneId,
      devices: zoneDevices,
    }));
  }, [devices]);

  return {
    devices,
    zones,
    loading,
  };
}
