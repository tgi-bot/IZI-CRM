import * as React from 'react';
import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';
import { Clock, Copy, Archive, RotateCcw, Pencil, Loader2 } from 'lucide-react';
import { Tag } from 'antd';
import type { ScheduleFieldsFragment } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';
import { Button, DataTable, type DataTableColumn, FormattedDaysOfWeek } from '@/src/components';

export interface ScheduleListViewProps {
  schedules: ScheduleFieldsFragment[];
  totalCount: number | undefined;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRowClick?: (schedule: ScheduleFieldsFragment) => void;
  onRowEdit: (schedule: ScheduleFieldsFragment) => void;
  onRowClone: (schedule: ScheduleFieldsFragment) => void;
  onRowArchive: (schedule: ScheduleFieldsFragment) => void;
  inventoryView: 'active' | 'archive';
  archivingScheduleId: string | null;
}
export function ScheduleListView(props: ScheduleListViewProps): ReactNode {
  const intl = useIntl();
  const t = (id: MessageKey) => intl.formatMessage({ id });
  const formatTimeIntervals = (
    intervals: Array<{ startTime: string; endTime: string }>
  ): string => {
    if (intervals.length === 0) return t('schedules.list.allDay');

    return intervals.map((interval) => `${interval.startTime} - ${interval.endTime}`).join(', ');
  };

  const formatDates = (included: string[], excluded: string[]): string => {
    const total = included.length + excluded.length;

    if (total === 0) return '—';

    return intl.formatMessage({ id: 'schedules.list.datesCount' as MessageKey }, { count: total });
  };

  const columns: DataTableColumn<ScheduleFieldsFragment>[] = [
    {
      key: 'name',
      label: t('schedules.table.columns.name'),
      width: '240px',
      render: (_value, row) => {
        return (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{row.name}</span>
            {row.isSystem && (
              <Tag variant="outlined" className="text-xs">
                {t('schedules.table.badges.system')}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      key: 'daysOfWeek',
      label: t('schedules.table.columns.daysOfWeek'),
      width: '200px',
      render: (_value, row) => {
        return (
          <span className="text-sm">
            <FormattedDaysOfWeek value={row.daysOfWeek} short />
          </span>
        );
      },
    },
    {
      key: 'timeIntervals',
      label: t('schedules.table.columns.timeIntervals'),
      width: '200px',
      render: (_value, row) => {
        return <span className="text-sm">{formatTimeIntervals(row.timeIntervals)}</span>;
      },
    },
    {
      key: 'dates',
      label: t('schedules.table.columns.dates'),
      width: '140px',
      render: (_value, row) => {
        return <span className="text-sm">{formatDates(row.includedDates, row.excludedDates)}</span>;
      },
    },
    {
      key: 'actions',
      label: '',
      width: '120px',
      align: 'right',
      render: (_value, row) => {
        const isArchived = row.deletedAt !== null && row.deletedAt !== undefined;
        const isArchiving = props.archivingScheduleId === row.id;
        const isSystem = row.isSystem;

        return (
          <div className="flex items-center justify-end gap-1">
            {isSystem ? (
              <Button
                variant="ghost"
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onRowClone(row);
                }}
                className="h-8 w-8"
                title={t('schedules.table.actions.clone')}
              >
                <Copy className="h-4 w-4" />
              </Button>
            ) : (
              <>
                {props.inventoryView === 'active' && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      props.onRowEdit(row);
                    }}
                    className="h-8 w-8"
                    title={t('schedules.table.actions.edit')}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    props.onRowClone(row);
                  }}
                  className="h-8 w-8"
                  title={t('schedules.table.actions.clone')}
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={(e) => {
                    e.stopPropagation();
                    props.onRowArchive(row);
                  }}
                  disabled={isArchiving}
                  className="h-8 w-8"
                  title={
                    isArchived
                      ? t('schedules.table.actions.restore')
                      : t('schedules.table.actions.archive')
                  }
                >
                  {isArchiving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : isArchived ? (
                    <RotateCcw className="h-4 w-4" />
                  ) : (
                    <Archive className="h-4 w-4" />
                  )}
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.schedules}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      onRowClick={props.onRowClick}
      emptyTitle={
        props.inventoryView === 'archive'
          ? t('schedules.list.emptyArchive')
          : t('schedules.table.emptyTitle')
      }
      emptyDescription={t('schedules.table.emptyDescription')}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
    />
  );
}
