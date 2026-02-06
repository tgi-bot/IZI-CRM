import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { User, Clock } from 'lucide-react';
import type { PlayerTariffFieldsFragment } from '@graphql/generated/graphql';
import {
  PlayerTariffPlayerFieldsFragmentDoc,
  PlayerTariffTariffFieldsFragmentDoc,
  PlayerTariffStatus,
} from '@graphql/generated/graphql';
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

export interface OrdersTariffListViewProps {
  orderTariffs: PlayerTariffFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (orderTariff: PlayerTariffFieldsFragment) => void;
  hasActiveFilters?: boolean;
}
export function OrdersTariffListView(props: OrdersTariffListViewProps): ReactNode {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const columns: DataTableColumn<PlayerTariffFieldsFragment>[] = [
    {
      key: 'createdAt',
      label: t('playersTariffs.table.columns.purchaseDate'),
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
      label: t('playersTariffs.table.columns.client'),
      width: '200px',
      render: (_value, row) => {
        if (!row.player) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const playerData = getFragmentData(PlayerTariffPlayerFieldsFragmentDoc, row.player);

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
      key: 'tariff',
      label: t('playersTariffs.table.columns.tariff'),
      width: '240px',
      render: (_value, row) => {
        if (!row.tariff) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const tariffData = getFragmentData(PlayerTariffTariffFieldsFragmentDoc, row.tariff);

        return (
          <div className="flex items-center gap-1.5">
            <Clock size={14} className="text-muted-foreground" />
            <span className="text-sm font-medium">{tariffData.name || row.name}</span>
          </div>
        );
      },
    },
    {
      key: 'price',
      label: t('playersTariffs.table.columns.price'),
      width: '150px',
      align: 'right',
      render: (_value, row) => {
        return <span className="text-sm font-semibold">{formatAmount(row.price)}</span>;
      },
    },
    {
      key: 'status',
      label: t('playersTariffs.table.columns.status'),
      width: '150px',
      render: (_value, row) => {
        return <FormattedEnum enum={PlayerTariffStatus} value={row.status} />;
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.orderTariffs}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('playersTariffs.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('playersTariffs.table.emptyDescriptionWithFilters')
          : t('playersTariffs.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
