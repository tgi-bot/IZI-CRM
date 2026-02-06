import React, { useCallback } from 'react';
import type { ReactNode } from 'react';
import type { SelectProps } from 'antd';
import { LazyLoadSelect } from '@/src/components';
import type { SelectOption } from '@/src/components';
import { useApolloClient } from '@apollo/client/react';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  GetTariffGroupDocument,
  GetTariffGroupsDocument,
  TariffGroupFieldsFragmentDoc,
} from '@graphql/generated/graphql';

export interface TariffGroupsSelectProps extends Omit<
  SelectProps,
  'options' | 'loading' | 'showSearch' | 'onPopupScroll'
> {
  clubId: string;
  isDeleted?: boolean;
  placeholder?: string;
  additionalOptions?: SelectOption[];
}
export function TariffGroupsSelect({
  clubId,
  isDeleted = false,
  placeholder,
  value,
  additionalOptions = [],
  ...selectProps
}: TariffGroupsSelectProps): ReactNode {
  const apolloClient = useApolloClient();
  const LIMIT = 100;

  const loadPage = useCallback(
    async ({ offset, search }: { offset: number; search?: string }) => {
      const { data } = await apolloClient.query({
        query: GetTariffGroupsDocument,
        variables: {
          filters: {
            clubId,
            isDeleted,
            search: search && search.trim().length >= 2 ? search.trim() : undefined,
          },
          limit: LIMIT,
          offset,
        },
      });

      const items = data?.tariffGroups?.items ?? [];
      const totalCount = data?.tariffGroups?.totalCount ?? 0;
      const mapped = items.map((item) => {
        const group = getFragmentData(TariffGroupFieldsFragmentDoc, item);

        return { value: group.id, label: group.name };
      });

      return {
        items: mapped,
        hasMore: offset + mapped.length < totalCount,
      };
    },
    [apolloClient, clubId, isDeleted]
  );

  const loadOne = useCallback(
    async (id: string): Promise<SelectOption | null> => {
      const { data } = await apolloClient.query({
        query: GetTariffGroupDocument,
        variables: { id },
      });

      const group = data?.tariffGroup
        ? getFragmentData(TariffGroupFieldsFragmentDoc, data.tariffGroup)
        : null;

      if (!group) return { value: id, label: id };

      return { value: group.id, label: group.name };
    },
    [apolloClient]
  );

  return (
    <LazyLoadSelect
      {...selectProps}
      value={value}
      placeholder={placeholder}
      options={additionalOptions}
      loadPage={loadPage}
      loadOne={loadOne}
    />
  );
}
