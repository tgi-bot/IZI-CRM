import React from 'react';
import type { FC } from 'react';
import { useIntl } from 'react-intl';
import { User, Wallet } from 'lucide-react';
import type { OrderFieldsFragment } from '@graphql/generated/graphql';
import {
  OrderPlayerFieldsFragmentDoc,
  PlayerProductListItemFragmentDoc,
  PlayerTariffListItemFragmentDoc,
} from '@graphql/generated/graphql';
import { useFragment as getFragmentData } from '@graphql/generated/fragment-masking';
import {
  DataTable,
  type DataTableColumn,
  FormattedDateTime,
  FormattedPhone,
  FormattedPlayerName,
} from '@/src/components';
import type { MessageKey } from '@/src/generated/messages';
import { useCurrencyConverters } from '@/src/pages/crm/hooks';

export interface UnpaidOrdersListViewProps {
  orders: OrderFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onOrderSelect: (order: OrderFieldsFragment) => void;
}
export const UnpaidOrdersListView: FC<UnpaidOrdersListViewProps> = ({
  orders,
  totalCount,
  loading,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onOrderSelect,
}) => {
  const intl = useIntl();
  const { formatMinor, formatMajor } = useCurrencyConverters();
  const formatAmount = (value: Parameters<typeof formatMinor>[0] | number): string =>
    typeof value === 'number' ? formatMajor(value) : formatMinor(value);
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const getItemsCount = (order: OrderFieldsFragment) => {
    const combos = order.playerCombos?.length ?? 0;
    const products =
      order.playerProducts?.filter((pp) => {
        const productData = getFragmentData(PlayerProductListItemFragmentDoc, pp);

        return !productData.playerComboId;
      }).length ?? 0;
    const tariffs =
      order.playerTariffs?.filter((pt) => {
        const tariffData = getFragmentData(PlayerTariffListItemFragmentDoc, pt);

        return !tariffData.playerComboId;
      }).length ?? 0;

    return { combos, products, tariffs };
  };

  const columns: DataTableColumn<OrderFieldsFragment>[] = [
    {
      key: 'createdAt',
      label: t('orderPayment.table.columns.date'),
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
      label: t('orderPayment.table.columns.client'),
      width: '200px',
      render: (_value, row) => {
        if (!row.player) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        const playerData = getFragmentData(OrderPlayerFieldsFragmentDoc, row.player);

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
      key: 'items',
      label: t('orderPayment.table.columns.items'),
      width: '200px',
      render: (_value, row) => {
        const items = getItemsCount(row);

        return (
          <div className="flex flex-col gap-1">
            {items.combos > 0 && (
              <div className="text-xs text-muted-foreground">
                {t('orderPayment.table.itemsCount.combos')}: {items.combos}
              </div>
            )}
            {items.products > 0 && (
              <div className="text-xs text-muted-foreground">
                {t('orderPayment.table.itemsCount.products')}: {items.products}
              </div>
            )}
            {items.tariffs > 0 && (
              <div className="text-xs text-muted-foreground">
                {t('orderPayment.table.itemsCount.tariffs')}: {items.tariffs}
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: 'totalAmount',
      label: t('orderPayment.table.columns.totalAmount'),
      width: '150px',
      render: (_value, row) => {
        return (
          <div className="flex items-center gap-1 text-sm font-medium">
            <Wallet size={12} className="text-muted-foreground" />
            {formatAmount(row.totalAmount)}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={orders}
      loading={loading}
      totalCount={totalCount}
      page={page}
      pageSize={pageSize}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onRowClick={onOrderSelect}
      emptyTitle={t('orderPayment.table.emptyTitle')}
      emptyDescription={t('orderPayment.table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
};
