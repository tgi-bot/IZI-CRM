import { useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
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
import { useZoneList } from '@/src/modules/clubs/zones/hooks/useZoneList';

export interface UseDeviceLoadParams {
  clubId: string;
  isDeleted?: boolean;
}
export function useDeviceLoad({ clubId, isDeleted = false }: UseDeviceLoadParams) {
  const intl = useIntl();
  const [search, setSearch] = useState('');
  const { zones } = useZoneList({ clubId });
  const { data, loading } = useQuery<GetDevicesQuery, GetDevicesQueryVariables>(
    GetDevicesDocument,
    !clubId
      ? skipToken
      : {
          variables: {
            filters: {
              clubId,
              isDeleted,
              types: [DeviceType.Pc],
            },
          },
          fetchPolicy: 'cache-and-network',
        }
  );
  const devices = useMemo<DeviceFieldsFragment[]>(() => {
    if (!data?.devices?.items) return [];

    return data.devices.items.map((item) => getFragmentData(DeviceFieldsFragmentDoc, item));
  }, [data]);
  const filteredDevices = useMemo(() => {
    if (!search.trim() || search.trim().length < 2) return devices;
    const searchLower = search.toLowerCase();

    return devices.filter((device) => device.name.toLowerCase().includes(searchLower));
  }, [devices, search]);
  const options = useMemo(() => {
    if (!filteredDevices.length) return [];
    const zoneMap = new Map(zones.map((zone) => [zone.id, zone]));
    const groupedByZone = new Map<string, DeviceFieldsFragment[]>();
    const ungrouped: DeviceFieldsFragment[] = [];

    filteredDevices.forEach((device) => {
      if (device.zoneId && zoneMap.has(device.zoneId)) {
        const zoneDevices = groupedByZone.get(device.zoneId) ?? [];

        zoneDevices.push(device);
        groupedByZone.set(device.zoneId, zoneDevices);
      } else {
        ungrouped.push(device);
      }
    });
    const result: Array<
      | {
          label: string;
          title: string;
          options: Array<{ value: string; label: string }>;
        }
      | { value: string; label: string }
    > = [];

    Array.from(groupedByZone.entries()).forEach(([zoneId, zoneDevices]) => {
      const zone = zoneMap.get(zoneId)!;

      result.push({
        label: zone.name,
        title: zone.name,
        options: zoneDevices.map((device) => ({
          value: device.id,
          label: device.name,
        })),
      });
    });
    if (ungrouped.length > 0) {
      result.push({
        label: intl.formatMessage({ id: 'devices.list.zone.noZone' }),
        title: intl.formatMessage({ id: 'devices.list.zone.noZone' }),
        options: ungrouped.map((device) => ({
          value: device.id,
          label: device.name,
        })),
      });
    }

    return result;
  }, [filteredDevices, zones, intl]);

  return {
    devices: filteredDevices,
    options,
    loading,
    onSearch: setSearch,
    searchValue: search,
    reset: () => setSearch(''),
  };
}
