import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { FiltersBar } from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';

export interface PlayerGroupFiltersBarViewProps {
  search: {
    value: string;
    onChange: (value: string) => void;
  };
  onReset: () => void;
}
export function PlayerGroupFiltersBarView(props: PlayerGroupFiltersBarViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  return (
    <FiltersBar
      search={{
        value: props.search.value,
        onChange: props.search.onChange,
        placeholder: t('playersGroups.filters.searchPlaceholder'),
      }}
      filters={[]}
      onReset={props.onReset}
    />
  );
}
