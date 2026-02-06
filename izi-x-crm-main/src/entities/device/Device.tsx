import React, { useMemo } from 'react';
import type { FC } from 'react';
import { useSuspenseQuery, skipToken } from '@apollo/client/react';
import { useCurrentEntity } from '@/src/core';
import { EntityType } from '../types';
import { DeviceView } from './views/DeviceView';
import {
  GetDeviceDocument,
  DeviceFieldsFragmentDoc,
  GetZoneDocument,
  ZoneFieldsFragmentDoc,
  type GetDeviceQuery,
  type GetDeviceQueryVariables,
  type GetZoneQuery,
  type GetZoneQueryVariables,
  type DeviceFieldsFragment,
  type ZoneFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export const Device: FC = () => {
  const deviceEntity = useCurrentEntity(EntityType.DEVICE);
  // Memoize variables to prevent unnecessary refetches
  const variables = useMemo<GetDeviceQueryVariables>(
    () => ({
      id: deviceEntity.id,
    }),
    [deviceEntity.id]
  );
  const { data } = useSuspenseQuery<GetDeviceQuery, GetDeviceQueryVariables>(GetDeviceDocument, {
    variables,
    fetchPolicy: 'cache-first',
  });
  const device = useMemo<DeviceFieldsFragment | null>(() => {
    if (!data?.device) return null;

    return getFragmentData(DeviceFieldsFragmentDoc, data.device);
  }, [data]);
  // Get zone directly by zoneId instead of loading all zones
  // Use useSuspenseQuery with skipToken to properly suspend when zone is loading
  // This ensures the Suspense boundary shows loader while zone is being fetched
  const { data: zoneData } = useSuspenseQuery<GetZoneQuery, GetZoneQueryVariables>(
    GetZoneDocument,
    device?.zoneId
      ? {
          variables: {
            id: device.zoneId,
          },
          fetchPolicy: 'cache-first',
        }
      : skipToken
  );
  const zone = useMemo<ZoneFieldsFragment | null>(() => {
    if (!zoneData?.zone) return null;

    return getFragmentData(ZoneFieldsFragmentDoc, zoneData.zone);
  }, [zoneData]);

  return <DeviceView device={device} zone={zone} />;
};
