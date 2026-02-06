import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { UsersRound, Trash2 } from 'lucide-react';
import type { PlayerGroupFieldsFragment } from '@graphql/generated/graphql';
import { Button, DataTable, type DataTableColumn } from '@/src/components';
import { MessageKey } from '@/src/generated/messages';

export interface PlayerGroupListViewProps {
  groups: PlayerGroupFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (group: PlayerGroupFieldsFragment) => void;
  onRowEdit?: (group: PlayerGroupFieldsFragment) => void;
  onRowDelete?: (group: PlayerGroupFieldsFragment) => void;
  hasActiveFilters?: boolean;
}
export function PlayerGroupListView(props: PlayerGroupListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });

  const columns: DataTableColumn<PlayerGroupFieldsFragment>[] = [
    {
      key: 'name',
      label: t('playersGroups.table.columns.name'),
      width: '240px',
      render: (_value, row) => {
        return (
          <div className="flex items-center gap-2">
            <UsersRound className="h-4 w-4 text-muted-foreground shrink-0" />
            <span className="font-medium">{row.name}</span>
          </div>
        );
      },
    },
    {
      key: 'description',
      label: t('playersGroups.table.columns.description'),
      width: '300px',
      render: (_value, row) => {
        if (!row.description) {
          return <span className="text-sm text-muted-foreground">—</span>;
        }

        return <span className="text-sm">{row.description}</span>;
      },
    },
    {
      key: 'playersCount',
      label: t('playersGroups.table.columns.playersCount'),
      width: '120px',
      render: (_value, row) => {
        return <span className="text-sm">{row.playersCount ?? 0}</span>;
      },
    },
    {
      key: 'updatedAt',
      label: t('playersGroups.table.columns.updatedAt'),
      type: 'datetime',
      width: '220px',
    },
    ...(props.onRowDelete
      ? [
          {
            key: 'actions',
            label: '',
            width: '60px',
            align: 'right' as const,
            render: (_value: unknown, row: PlayerGroupFieldsFragment) => {
              return (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    props.onRowDelete?.(row);
                  }}
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              );
            },
          },
        ]
      : []),
  ];

  return (
    <DataTable
      columns={columns}
      data={props.groups}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={t('playersGroups.table.emptyTitle')}
      emptyDescription={
        props.hasActiveFilters
          ? t('playersGroups.table.emptyDescriptionWithFilters')
          : t('playersGroups.table.emptyDescription')
      }
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
