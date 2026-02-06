import * as React from 'react';
import type { ReactNode } from 'react';
import { Info } from 'lucide-react';
import type { CampaignFieldsFragment, CampaignStatus } from '@graphql/generated/graphql';
import { CampaignStatus as CampaignStatusEnum } from '@graphql/generated/graphql';
import { DataTable, type DataTableColumn } from '@/src/components';
import { Tag, Tooltip } from 'antd';

export interface CampaignsTableViewProps {
  campaigns: CampaignFieldsFragment[];
  totalCount: number;
  loading: boolean;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

const getStatusLabel = (status: CampaignStatus): string => {
  switch (status) {
    case CampaignStatusEnum.Pending:
      return 'Ожидает';
    case CampaignStatusEnum.InProgress:
      return 'В процессе';
    case CampaignStatusEnum.Completed:
      return 'Завершена';
    case CampaignStatusEnum.Failed:
      return 'Ошибка';
    default:
      return status;
  }
};

const getStatusColor = (status: CampaignStatus): string => {
  switch (status) {
    case CampaignStatusEnum.Pending:
      return 'default';
    case CampaignStatusEnum.InProgress:
      return 'processing';
    case CampaignStatusEnum.Completed:
      return 'success';
    case CampaignStatusEnum.Failed:
      return 'error';
    default:
      return 'default';
  }
};

export function CampaignsTableView(props: CampaignsTableViewProps): ReactNode {
  const columns: DataTableColumn<CampaignFieldsFragment>[] = [
    {
      key: 'createdAt',
      label: 'Дата создания',
      type: 'datetime',
      width: '180px',
    },
    {
      key: 'name',
      label: 'Название кампании',
      type: 'text',
      minWidth: '200px',
    },
    {
      key: 'status',
      label: 'Статус рассылки',
      width: '150px',
      render: (_value, row) => {
        return (
          <Tag color={getStatusColor(row.status)} className="text-xs">
            {getStatusLabel(row.status)}
          </Tag>
        );
      },
    },
    {
      key: 'reach',
      label: (
        <div className="flex items-center gap-1.5">
          <span>Охват</span>
          <Tooltip title="Отправлено / всего игроков в рассылке">
            <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
          </Tooltip>
        </div>
      ),
      width: '150px',
      align: 'right',
      render: (_value, row) => {
        const sent = row.successCountPlayers;
        const total = row.totalTargetPlayers;

        return `${sent}/${total}`;
      },
    },
    {
      key: 'openRate',
      label: (
        <div className="flex items-center gap-1.5">
          <span>Процент открытий</span>
          <Tooltip title="Игроков открыло уведомление / всего игроков в рассылке">
            <Info className="h-3.5 w-3.5 text-muted-foreground cursor-help" />
          </Tooltip>
        </div>
      ),
      width: '150px',
      align: 'right',
      render: (_value, row) => {
        const clicked = row.clickedCount;
        const sent = row.successCountPlayers;

        if (sent === 0) return '0%';
        const percentage = Math.round((clicked / sent) * 100);

        return `${percentage}%`;
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={props.campaigns}
      loading={props.loading}
      totalCount={props.totalCount}
      page={props.page}
      pageSize={props.pageSize}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      pageSizeOptions={[20, 50, 100]}
      containerClassName="flex-1 min-h-0"
      emptyTitle="Нет кампаний"
      emptyDescription="Создайте первую кампанию для начала работы"
    />
  );
}
