import React, { useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import type { SelectProps } from 'antd';
import { useIntl } from 'react-intl';
import { useQuery } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetDevicesDocument,
  GetZonesDocument,
  DeviceFieldsFragmentDoc,
  ZoneFieldsFragmentDoc,
  type GetDevicesQuery,
  type GetDevicesQueryVariables,
  type GetZonesQuery,
  type GetZonesQueryVariables,
  type SessionFieldsFragment,
  type DeviceHoldFieldsFragment,
} from '@graphql/generated/graphql';
import { groupBy, orderBy, sortBy } from 'lodash';
import {
  Select,
  useSelectOptionRender,
  type SelectOption,
  type SelectOptionGroup,
} from '@/src/components';
import { useCurrentClubSafe } from '@/src/pages/crm/hooks';
import { DeviceOptionContent } from './DeviceOptionContent';
import { getDeviceStatus } from './utils/deviceStatusUtils';

type Options = NonNullable<SelectProps['options']>;

export interface DeviceSelectProps extends Omit<SelectProps, 'options' | 'optionRender'> {
  clubId?: string;
  excludeDeviceIds?: string[];
  sessions?: SessionFieldsFragment[];
  holds?: DeviceHoldFieldsFragment[];
  currentTime?: Date;
}

export function DeviceSelect({
  clubId: clubIdProp,
  excludeDeviceIds = [],
  sessions,
  holds,
  currentTime,
  onOpenChange,
  value,
  mode,
  ...selectProps
}: DeviceSelectProps): ReactNode {
  const intl = useIntl();
  const clubCtx = useCurrentClubSafe();
  const clubId = clubIdProp ?? clubCtx?.clubId ?? '';

  const noZoneLabel = intl.formatMessage({ id: 'devices.list.zone.noZone' });

  const excludeSet = useMemo(() => new Set(excludeDeviceIds), [excludeDeviceIds]);

  const zonesState = useQuery<GetZonesQuery, GetZonesQueryVariables>(GetZonesDocument, {
    variables: { filters: { clubId }, limit: 100, offset: 0 },
    skip: !clubId,
    fetchPolicy: 'cache-and-network',
  });

  const devicesState = useQuery<GetDevicesQuery, GetDevicesQueryVariables>(GetDevicesDocument, {
    variables: { filters: { clubId, isDeleted: false } },
    skip: !clubId,
    fetchPolicy: 'cache-and-network',
  });

  const zones = useMemo(() => {
    const items = zonesState.data?.zones?.items ?? [];

    return items.map((raw) => getFragmentData(ZoneFieldsFragmentDoc, raw));
  }, [zonesState.data]);

  const devices = useMemo(() => {
    const items = devicesState.data?.devices?.items ?? [];

    return items
      .map((raw) => getFragmentData(DeviceFieldsFragmentDoc, raw))
      .filter((d) => !excludeSet.has(d.id));
  }, [devicesState.data, excludeSet]);

  const devicesById = useMemo(() => new Map(devices.map((d) => [d.id, d])), [devices]);

  // Calculate device statuses for all devices
  const deviceStatuses = useMemo(() => {
    const statusMap = new Map<string, ReturnType<typeof getDeviceStatus>>();

    devices.forEach((device) => {
      const status = getDeviceStatus(device.id, sessions, holds, currentTime);

      statusMap.set(device.id, status);
    });

    return statusMap;
  }, [devices, sessions, holds, currentTime]);

  const options: Options = useMemo(() => {
    const zonesSorted = orderBy(
      zones,
      [(z) => String(z.sortOrder ?? ''), (z) => String(z.name)],
      ['asc', 'asc']
    );
    const zoneNameById = new Map(zonesSorted.map((z) => [z.id, String(z.name)]));

    const byZoneId = groupBy(devices, (d) =>
      d.zoneId && zoneNameById.has(d.zoneId) ? d.zoneId : '__no_zone__'
    );

    const result: Array<SelectOptionGroup | SelectOption> = [];

    zonesSorted.forEach((z) => {
      const list = byZoneId[z.id] ?? [];

      if (list.length === 0) return;
      const zoneName = zoneNameById.get(z.id)!;

      result.push({
        label: zoneName,
        title: zoneName,
        options: sortBy(list, (d) => d.name).map((d) => {
          const status = deviceStatuses.get(d.id);
          const isDisabled = status?.type === 'occupied' || status?.type === 'hold';

          return {
            value: d.id,
            label: d.name,
            ...(isDisabled && { disabled: true }),
          } satisfies SelectOption;
        }),
      });
    });

    const noZone = byZoneId.__no_zone__ ?? [];

    if (noZone.length > 0) {
      result.push({
        label: noZoneLabel,
        title: noZoneLabel,
        options: sortBy(noZone, (d) => d.name).map((d) => {
          const status = deviceStatuses.get(d.id);
          const isDisabled = status?.type === 'occupied' || status?.type === 'hold';

          return {
            value: d.id,
            label: d.name,
            ...(isDisabled && { disabled: true }),
          } satisfies SelectOption;
        }),
      });
    }

    // Ensure unknown values are still visible (esp. multiple mode).
    if (value) {
      const vals = Array.isArray(value) ? value : [value];

      vals.forEach((v) => {
        const s = String(v);
        const exists = result.some((g) => {
          if ('options' in g) return g.options.some((o) => o.value === s);

          return g.value === s;
        });

        if (!exists) result.push({ value: s, label: s } satisfies SelectOption);
      });
    }

    return result;
  }, [zones, devices, noZoneLabel, value]);

  const optionRender = useSelectOptionRender<SelectOption>(
    (data) => {
      const device = devicesById.get(data.value) ?? null;

      if (!device) {
        return <span>{data.label ?? data.value}</span>;
      }

      const deviceStatus = deviceStatuses.get(device.id);

      return <DeviceOptionContent device={device} status={deviceStatus} />;
    },
    [devicesById, deviceStatuses]
  );

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      onOpenChange?.(nextOpen);
    },
    [onOpenChange]
  );

  const loading = devicesState.loading || zonesState.loading;

  return (
    <Select
      {...selectProps}
      mode={mode}
      value={value}
      loading={loading}
      options={options}
      optionRender={optionRender}
      onOpenChange={handleOpenChange}
      showSearch
      optionFilterProp="label"
      filterOption={true}
      notFoundContent={loading ? intl.formatMessage({ id: 'common.loading' }) : undefined}
    />
  );
}
