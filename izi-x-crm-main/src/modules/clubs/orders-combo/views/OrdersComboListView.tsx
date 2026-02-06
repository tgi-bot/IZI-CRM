import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { User, Package } from 'lucide-react';
import type { PlayerComboFieldsFragment } from '@graphql/generated/graphql';
import {
  PlayerComboPlayerFieldsFragmentDoc,
  PlayerComboComboFieldsFragmentDoc,
} from '@graphql/generated/graphql';
import { OrderStatus } from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  DataTable,
  type DataTableColumn,
  FormattedDateTime,
  FormattedEnum,
  FormattedPhone,
  FormattedPlayerName,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

export interface OrdersComboListViewProps {
  orderCombos: PlayerComboFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (orderCombo: PlayerComboFieldsFragment) => void;
  hasActiveFilters?: boolean;
}
export function OrdersComboListView(props: OrdersComboListViewProps): ReactNode {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const columns: DataTableColumn<PlayerComboFieldsFragment>[] = [
    {
      key: 'createdAt',
      label: t('playersCombos.table.columns.date'),
      type: 'datetime',
      width: '220px',
      render: (_value, row) => {
        return (
          <span className="text-sm">
            <FormattedDateTime value={row.createdAt} />
          </span>
        );
      },
    },
    {
      key: 'player',
      label: t('playersCombos.table.columns.client'),
      width: '200px',
      render: (_value, row) => {
        if (!row.player) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const playerData = getFragmentData(PlayerComboPlayerFieldsFragmentDoc, row.player);

        return (
          <div className="flex items-center gap-1.5">
            <User size={14} className="text-muted-foreground" />
            <span className="text-sm">
              <FormattedPlayerName
                name={playerData.name}
                surname={playerData.surname}
                fallback={
                  <FormattedPhone
                    value={playerData.phone ?? undefined}
                    fallback={playerData.email || playerData.id}
                  />
                }
              />
            </span>
          </div>
        );
      },
    },
    {
      key: 'combo',
      label: t('playersCombos.table.columns.combo'),
      width: '240px',
      render: (_value, row) => {
        if (!row.combo) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const comboData = getFragmentData(PlayerComboComboFieldsFragmentDoc, row.combo);

        return (
          <div className="flex items-center gap-1.5">
            <Package size={14} className="text-muted-foreground" />
            <span className="text-sm font-medium">{comboData.name || row.name}</span>
          </div>
        );
      },
    },
    {
      key: 'price',
      label: t('playersCombos.table.columns.price'),
      width: '150px',
      align: 'right',
      render: (_value, row) => {
        return <span className="text-sm font-semibold">{formatAmount(row.price)}</span>;
      },
    },
    {
      key: 'status',
      label: t('playersCombos.table.columns.status'),
      width: '150px',
      render: (_value, row) => {
        return <FormattedEnum enum={OrderStatus} value={row.status} />;
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.orderCombos}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('playersCombos.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('playersCombos.table.emptyDescriptionWithFilters')
          : t('playersCombos.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
