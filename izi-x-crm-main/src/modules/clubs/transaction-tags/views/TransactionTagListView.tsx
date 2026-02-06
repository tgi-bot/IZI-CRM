import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Tag as TagIcon, Trash2 } from 'lucide-react';
import {
  AccountType,
  ChargeSubject,
  TransactionDirection,
  TransactionType,
  type TransactionTagFieldsFragment,
} from '@graphql/generated/graphql';
import { Button, DataTable, type DataTableColumn, formatEnumLabel } from '@/src/components';
import { MessageKey } from '@/src/generated/messages';

export interface TransactionTagListViewProps {
  tags: TransactionTagFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (tag: TransactionTagFieldsFragment) => void;
  onRowEdit: (tag: TransactionTagFieldsFragment) => void;
  onRowDelete: (tag: TransactionTagFieldsFragment) => void;
  hasActiveFilters?: boolean;
}
export function TransactionTagListView(props: TransactionTagListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const columns: DataTableColumn<TransactionTagFieldsFragment>[] = [
    {
      key: 'title',
      label: t('transactionTags.table.columns.title'),
      width: '240px',
      render: (_value, row) => {
        return (
          <div className="flex items-center gap-2">
            <TagIcon className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-medium">{row.title}</span>
          </div>
        );
      },
    },
    {
      key: 'applicableTypes',
      label: t('transactionTags.table.columns.applicableTypes'),
      width: '200px',
      render: (_value, row) => {
        if (!row.applicableTypes || row.applicableTypes.length === 0) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return (
          <span className="text-sm">
            {row.applicableTypes
              .map((type) => formatEnumLabel(intl, TransactionType, type))
              .join(', ')}
          </span>
        );
      },
    },
    {
      key: 'applicableSubjects',
      label: t('transactionTags.table.columns.applicableSubjects'),
      width: '180px',
      render: (_value, row) => {
        if (!row.applicableSubjects || row.applicableSubjects.length === 0) {
          return (
            <span className="text-sm text-muted-foreground">{t('transactionTags.table.all')}</span>
          );
        }

        return (
          <span className="text-sm">
            {row.applicableSubjects
              .map((subject) => formatEnumLabel(intl, ChargeSubject, subject))
              .join(', ')}
          </span>
        );
      },
    },
    {
      key: 'applicableAccountTypes',
      label: t('transactionTags.table.columns.applicableAccountTypes'),
      width: '180px',
      render: (_value, row) => {
        if (!row.applicableAccountTypes || row.applicableAccountTypes.length === 0) {
          return (
            <span className="text-sm text-muted-foreground">{t('transactionTags.table.all')}</span>
          );
        }

        return (
          <span className="text-sm">
            {row.applicableAccountTypes
              .map((type) => {
                if (type !== AccountType.Gaming && type !== AccountType.Bonus) {
                  throw new Error(`Unexpected AccountType for transaction tag: ${type}`);
                }

                return formatEnumLabel(intl, AccountType, type);
              })
              .join(', ')}
          </span>
        );
      },
    },
    {
      key: 'applicableDirections',
      label: t('transactionTags.table.columns.applicableDirections'),
      width: '180px',
      render: (_value, row) => {
        if (!row.applicableDirections || row.applicableDirections.length === 0) {
          return (
            <span className="text-sm text-muted-foreground">{t('transactionTags.table.all')}</span>
          );
        }

        return (
          <span className="text-sm">
            {row.applicableDirections
              .map((direction) => formatEnumLabel(intl, TransactionDirection, direction))
              .join(', ')}
          </span>
        );
      },
    },
    {
      key: 'updatedAt',
      label: t('transactionTags.table.columns.updatedAt'),
      type: 'datetime',
      width: '220px',
    },
    {
      key: 'actions',
      label: '',
      width: '60px',
      align: 'right',
      render: (_value, row) => {
        return (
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
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.tags}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('transactionTags.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('transactionTags.table.emptyDescriptionWithFilters')
          : t('transactionTags.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
