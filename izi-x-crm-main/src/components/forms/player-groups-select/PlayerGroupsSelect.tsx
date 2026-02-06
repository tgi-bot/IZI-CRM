import React from 'react';
import type { ReactNode } from 'react';
import type { SelectProps } from 'antd';
import { LazyLoadSelect, type SelectOption } from '@/src/components';
import { usePlayerGroupSelectLazyLoad } from './hooks/usePlayerGroupSelectLazyLoad';

export interface PlayerGroupsSelectProps extends Omit<
  SelectProps,
  'options' | 'loading' | 'showSearch' | 'onPopupScroll'
> {
  clubId?: string;
  organizationId?: string;
  isDeleted?: boolean;
  enabled?: boolean;
  placeholder?: string;
  additionalOptions?: SelectOption[];
  limit?: number;
}

export function PlayerGroupsSelect({
  clubId,
  organizationId,
  isDeleted,
  enabled,
  placeholder,
  value,
  additionalOptions = [],
  limit,
  ...selectProps
}: PlayerGroupsSelectProps): ReactNode {
  const lazy = usePlayerGroupSelectLazyLoad({
    clubId,
    organizationId,
    isDeleted,
    enabled,
    limit,
  });

  return (
    <LazyLoadSelect
      {...selectProps}
      value={value}
      placeholder={placeholder}
      options={additionalOptions}
      loadPage={lazy.loadPage}
      loadOne={lazy.loadOne}
    />
  );
}
