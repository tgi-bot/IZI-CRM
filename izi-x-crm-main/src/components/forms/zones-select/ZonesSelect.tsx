import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { SelectProps } from 'antd';
import { LazyLoadSelect, useSelectOptionRender, type SelectOption } from '@/src/components';
import { useApolloClient } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetZoneDocument,
  GetZonesDocument,
  ZoneFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { ZonesSelectOption } from './ZonesSelectOption';

type ZonesSelectOptionData = SelectOption & {
  deviceCount?: number | null;
};

export interface ZonesSelectProps extends Omit<
  SelectProps,
  'options' | 'loading' | 'showSearch' | 'onPopupScroll'
> {
  clubId: string;
  placeholder?: string;
  additionalOptions?: Array<{ label: string; value: string }>;
}
export function ZonesSelect({
  clubId,
  placeholder,
  value,
  additionalOptions = [],
  ...selectProps
}: ZonesSelectProps): ReactNode {
  const apolloClient = useApolloClient();
  const LIMIT = 100;

  const loadPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetZonesDocument,
        variables: {
          filters: {
            clubId,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.zones?.items ?? [];
      const totalCount = data?.zones?.totalCount ?? 0;

      const mapped = items.map((item) => {
        const zone = getFragmentData(ZoneFieldsFragmentDoc, item);

        return {
          value: zone.id,
          label: zone.name,
          deviceCount: zone.deviceCount,
        };
      });

      return {
        items: mapped,
        hasMore: offset + mapped.length < totalCount,
      };
    },
    [apolloClient, clubId]
  );

  const loadOne = useCallback(
    async (id: string): Promise<ZonesSelectOptionData | null> => {
      const { data } = await apolloClient.query({
        query: GetZoneDocument,
        variables: { id },
      });

      const zone = data?.zone ? getFragmentData(ZoneFieldsFragmentDoc, data.zone) : null;

      if (!zone) return { value: id, label: id };

      return {
        value: zone.id,
        label: zone.name,
        deviceCount: zone.deviceCount,
      };
    },
    [apolloClient]
  );

  const optionRender = useSelectOptionRender<ZonesSelectOptionData>(
    (data) => <ZonesSelectOption label={data.label} deviceCount={data.deviceCount} />,
    []
  );

  return (
    <LazyLoadSelect
      {...selectProps}
      value={value}
      placeholder={placeholder}
      options={additionalOptions}
      loadPage={loadPage}
      loadOne={loadOne}
      optionRender={optionRender}
    />
  );
}
