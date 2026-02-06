import React from 'react';
import type { FC } from 'react';
import { Tag } from 'antd';
import { EmptyState } from '@/src/components';
import { DataTable, type DataTableAction, type DataTableColumn } from '@/src/components';
import { Bell, Trash2 } from 'lucide-react';
import type { NotificationSetting } from '../types';

interface NotificationsTableViewProps {
  notificationSettings: NotificationSetting[];
  integrations: Array<{ id: string; name: string }>;
  onEdit: (notification: NotificationSetting) => void;
  onDelete: (notification: NotificationSetting) => void;
}

const getNotificationTypeLabel = (type: string) => {
  const typeMap: Record<string, string> = {
    payment_success: 'Успешный платеж',
    payment_failed: 'Неудачный платеж',
    new_customer: 'Новый клиент',
    system_alert: 'Системное уведомление',
  };

  return typeMap[type] || type;
};

export const NotificationsTableView: FC<NotificationsTableViewProps> = ({
  notificationSettings,
  integrations,
  onEdit,
  onDelete,
}) => {
  if (notificationSettings.length === 0) {
    return (
      <EmptyState
        icon={Bell}
        title="Настройки уведомлений не найдены"
        description="Добавьте настройки уведомлений"
      />
    );
  }

  const columns: DataTableColumn<NotificationSetting>[] = [
    {
      key: 'channel',
      label: 'Канал',
      width: '220px',
      render: (_value, notification) => {
        const channel = integrations.find((i) => i.id === notification.channelId);

        return (
          <span className="text-sm font-semibold text-foreground">
            {channel?.name || 'Неизвестный канал'}
          </span>
        );
      },
    },
    {
      key: 'clubs',
      label: 'Клубы',
      width: '260px',
      render: (_value, notification) => {
        const clubs = notification.clubs || [];
        const showAllClubs = clubs.length === 0;

        return showAllClubs ? (
          <span className="text-sm text-muted-foreground">Все клубы</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {clubs.slice(0, 2).map((club) => (
              <Tag key={club} variant="outlined" className="text-xs">
                {club}
              </Tag>
            ))}
            {clubs.length > 2 && (
              <Tag variant="outlined" className="text-xs">
                +{clubs.length - 2}
              </Tag>
            )}
          </div>
        );
      },
    },
    {
      key: 'notificationTypes',
      label: 'Типы уведомлений',
      render: (_value, notification) => {
        const notificationTypes = notification.notificationTypes || [];
        const showAllTypes = notificationTypes.length === 0;

        return showAllTypes ? (
          <span className="text-sm text-muted-foreground">Все типы</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {notificationTypes.slice(0, 2).map((type) => (
              <Tag key={type} variant="outlined" className="text-xs">
                {getNotificationTypeLabel(type)}
              </Tag>
            ))}
            {notificationTypes.length > 2 && (
              <Tag variant="outlined" className="text-xs">
                +{notificationTypes.length - 2}
              </Tag>
            )}
          </div>
        );
      },
    },
  ];

  const actions: DataTableAction<NotificationSetting>[] = [
    {
      type: 'delete',
      icon: Trash2,
      label: 'Удалить',
      onClick: onDelete,
    },
  ];

  return (
    <DataTable<NotificationSetting>
      columns={columns}
      data={notificationSettings}
      loading={false}
      totalCount={notificationSettings.length}
      page={1}
      pageSize={notificationSettings.length || 20}
      onPageChange={() => {}}
      onPageSizeChange={() => {}}
      hidePagination
      onRowClick={onEdit}
      actions={actions}
      actionsMode="buttons"
      containerClassName="flex-1 min-h-0"
    />
  );
};
