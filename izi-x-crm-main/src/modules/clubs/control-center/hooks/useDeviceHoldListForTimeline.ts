import { useQuery } from '@apollo/client/react';
import {
  GetDeviceHoldsDocument,
  DeviceHoldFieldsFragmentDoc,
  type DeviceHoldFieldsFragment,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';

export interface UseDeviceHoldListForTimelineParams {
  clubId: string;
  dateTimeRange: {
    from: Date;
    to: Date;
  };
  deviceIds?: string[];
}
export function useDeviceHoldListForTimeline(params: UseDeviceHoldListForTimelineParams) {
  const { data, loading } = useQuery(GetDeviceHoldsDocument, {
    variables: {
      filters: {
        clubId: params.clubId,
        deviceId:
          params.deviceIds && params.deviceIds.length === 1 ? params.deviceIds[0] : undefined,
        dateTimeRange: {
          from: params.dateTimeRange.from.toISOString(),
          to: params.dateTimeRange.to.toISOString(),
        },
      },
      limit: 100,
      offset: 0,
    },
  });
  const holds: DeviceHoldFieldsFragment[] =
    data?.deviceHolds?.items?.map((item) => getFragmentData(DeviceHoldFieldsFragmentDoc, item)) ??
    [];

  return {
    holds,
    totalCount: data?.deviceHolds?.totalCount ?? 0,
    loading,
  };
}
