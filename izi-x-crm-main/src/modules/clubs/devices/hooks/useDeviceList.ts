import { useState, useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  GetDevicesDocument,
  DeviceFieldsFragmentDoc,
  type DeviceFieldsFragment,
  DeviceType,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export type DeviceWithAvailability = DeviceFieldsFragment;
export interface UseDeviceListParams {
  clubId: string;
  isDeleted?: boolean;
}
export function useDeviceList(params: UseDeviceListParams) {
  const [search, setSearch] = useState('');
  const [zoneIds, setZoneIds] = useState<string[]>([]);
  const [types, setTypes] = useState<DeviceType[]>([]);
  const { data, loading } = useQuery(GetDevicesDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        isDeleted: params.isDeleted ?? false,
        name: search.trim().length >= 2 ? search.trim() : undefined,
        zoneIds: zoneIds.length > 0 ? zoneIds : undefined,
        types: types.length > 0 ? types : undefined,
      },
    },
  });
  const devices = useMemo<DeviceWithAvailability[]>(() => {
    if (!data?.devices?.items) return [];

    return data.devices.items.map((item) => getFragmentData(DeviceFieldsFragmentDoc, item));
  }, [data]);

  return {
    devices,
    totalCount: data?.devices?.totalCount ?? 0,
    loading,
    filters: {
      search: { value: search, onChange: setSearch },
      zoneIds: { value: zoneIds, onChange: setZoneIds },
      types: { value: types, onChange: setTypes },
      onReset: () => {
        setSearch('');
        setZoneIds([]);
        setTypes([]);
      },
    },
  };
}
