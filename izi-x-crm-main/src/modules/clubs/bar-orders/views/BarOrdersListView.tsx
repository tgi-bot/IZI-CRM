import React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { User, Package } from 'lucide-react';
import type { PlayerProductOrderFieldsFragment } from '@graphql/generated/graphql';
import {
  BarOrderPlayerFieldsFragmentDoc,
  PlayerProductOrderStatus,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  DataTable,
  type DataTableColumn,
  FormattedDateTime,
  FormattedEnum,
  FormattedPhone,
  FormattedPlayerName,
  FormattedPreparationTime,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

export interface BarOrdersListViewProps {
  orders: PlayerProductOrderFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (order: PlayerProductOrderFieldsFragment) => void;
  hasActiveFilters?: boolean;
}
export function BarOrdersListView(props: BarOrdersListViewProps): ReactNode {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const columns: DataTableColumn<PlayerProductOrderFieldsFragment>[] = [
    {
      key: 'createdAt',
      label: t('barOrders.table.columns.createdAt'),
      type: 'datetime',
      width: '180px',
      render: (_value, row) => {
        return (
          <span className="text-sm">
            <FormattedDateTime value={row.createdAt} />
          </span>
        );
      },
    },
    {
      key: 'status',
      label: t('barOrders.table.columns.status'),
      width: '150px',
      render: (_value, row) => {
        return <FormattedEnum enum={PlayerProductOrderStatus} value={row.status} />;
      },
    },
    {
      key: 'player',
      label: t('barOrders.table.columns.client'),
      width: '200px',
      render: (_value, row) => {
        if (!row.player) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const playerData = getFragmentData(BarOrderPlayerFieldsFragmentDoc, row.player);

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
      key: 'products',
      label: t('barOrders.table.columns.products'),
      width: '150px',
      render: (_value, row) => {
        const products = row.playerProducts || [];

        if (products.length === 0) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <div className="flex items-center gap-1.5">
            <Package size={14} className="text-muted-foreground" />
            <span className="text-sm">
              {intl.formatMessage(
                { id: 'barOrders.table.columns.productsCount' },
                { count: products.length }
              )}
            </span>
          </div>
        );
      },
    },
    {
      key: 'totalAmount',
      label: t('barOrders.table.columns.totalAmount'),
      width: '150px',
      align: 'right',
      render: (_value, row) => {
        return <span className="text-sm font-medium">{formatAmount(row.totalAmount)}</span>;
      },
    },
    {
      key: 'takenToWorkAt',
      label: t('barOrders.table.columns.takenToWorkAt'),
      width: '220px',
      render: (_value, row) => {
        if (!row.takenToWorkAt) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <span className="text-sm">
            <FormattedDateTime value={row.takenToWorkAt} />
          </span>
        );
      },
    },
    {
      key: 'waitingTime',
      label: t('barOrders.table.columns.waitingTime'),
      width: '200px',
      render: (_value, row) => {
        if (
          row.status === PlayerProductOrderStatus.Delivered &&
          row.takenToWorkAt &&
          row.createdAt
        ) {
          const waitingTime =
            new Date(row.takenToWorkAt).getTime() - new Date(row.createdAt).getTime();

          return (
            <span className="text-sm">
              <FormattedPreparationTime value={waitingTime} />
            </span>
          );
        }

        return <span className="text-sm text-muted-foreground">—</span>;
      },
    },
    {
      key: 'preparationTime',
      label: t('barOrders.table.columns.preparationTime'),
      width: '200px',
      render: (_value, row) => {
        if (
          row.status === PlayerProductOrderStatus.Delivered &&
          row.takenToWorkAt &&
          row.deliveredAt
        ) {
          const preparationTime =
            new Date(row.deliveredAt).getTime() - new Date(row.takenToWorkAt).getTime();

          return (
            <span className="text-sm">
              <FormattedPreparationTime value={preparationTime} />
            </span>
          );
        }

        return <span className="text-sm text-muted-foreground">—</span>;
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.orders}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={props.hasActiveFilters ? undefined : t('barOrders.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('barOrders.table.emptyDescriptionWithFilters')
          : t('barOrders.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
