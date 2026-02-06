import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { CreditCard, Receipt, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import type { MessageKey } from '@/src/generated/messages';
import {
  Button,
  DataTable,
  type DataTableColumn,
  FormattedEnum,
  formatEnumLabel,
} from '@/src/components';
import { Tag } from 'antd';
import type { Provider } from '../types';
import { CashboxAdapter, PaymentProviderCode } from '@graphql/generated/graphql';

export interface ProviderListViewProps {
  providers: Provider[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (provider: Provider) => void;
  onRowEdit: (provider: Provider) => void;
  onRowDelete: (provider: Provider) => void;
}
export function ProviderListView(props: ProviderListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const columns: DataTableColumn<Provider>[] = [
    {
      key: 'name',
      label: t('providers.table.columns.name'),
      width: '240px',
      render: (_value, row) => {
        const name =
          row.type === 'payment'
            ? row.data.name
            : `${formatEnumLabel(intl, CashboxAdapter, row.data.adapter)} - ${row.data.countryCode}`;
        const Icon = row.type === 'payment' ? CreditCard : Receipt;

        return (
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{name}</span>
          </div>
        );
      },
    },
    {
      key: 'type',
      label: t('providers.table.columns.type'),
      width: '160px',
      render: (_value, row) => {
        if (row.type === 'payment') {
          return (
            <Tag variant="outlined" className="text-xs">
              <FormattedEnum enum={PaymentProviderCode} value={row.data.providerCode} />
            </Tag>
          );
        }

        return (
          <Tag variant="outlined" className="text-xs">
            <FormattedEnum enum={CashboxAdapter} value={row.data.adapter} />
          </Tag>
        );
      },
    },
    {
      key: 'usage',
      label: t('providers.table.columns.usage'),
      width: '160px',
      render: (_value, row) => {
        if (row.type === 'payment') {
          const count = row.data.clubUsageCount ?? 0;

          return (
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm">
                {intl.formatMessage({ id: 'providers.table.usage.payments' }, { count })}
              </span>
            </div>
          );
        }

        const count = row.data.clubUsageCount ?? 0;

        return (
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">
              {intl.formatMessage({ id: 'providers.table.usage.cashbox' }, { count })}
            </span>
          </div>
        );
      },
    },
    {
      key: 'status',
      label: t('providers.table.columns.status'),
      width: '140px',
      render: (_value, row) => {
        if (row.type === 'payment') {
          const isConfigured = row.data.credentialsStatus?.isConfigured ?? false;

          return (
            <div className="flex items-center gap-2">
              {isConfigured ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-green-500" />
                  <span className="text-sm text-green-600 dark:text-green-400">
                    {t('providers.table.badges.active')}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 text-destructive" />
                  <span className="text-sm text-destructive">
                    {t('providers.table.badges.notConfigured')}
                  </span>
                </>
              )}
            </div>
          );
        }

        return (
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-500" />
            <span className="text-sm text-green-600 dark:text-green-400">
              {t('providers.table.badges.active')}
            </span>
          </div>
        );
      },
    },
    {
      key: 'updatedAt',
      label: t('providers.table.columns.updatedAt'),
      type: 'datetime',
      width: '220px',
      render: (_value, row) => {
        const date = row.type === 'payment' ? row.data.updatedAt : row.data.updatedAt;

        return <span className="text-sm">{date ? new Date(date).toLocaleString() : '—'}</span>;
      },
    },
    {
      key: 'actions',
      label: '',
      width: '60px',
      align: 'right',
      render: (_value, row) => {
        return (
          <div className="flex items-center gap-1 justify-end">
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                props.onRowDelete(row);
              }}
              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.providers}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('providers.table.emptyTitle')}
      emptyDescription={t('providers.table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
