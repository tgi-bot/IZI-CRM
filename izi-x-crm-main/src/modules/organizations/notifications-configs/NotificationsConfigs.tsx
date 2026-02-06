import React, { useState } from 'react';
import type { FC } from 'react';
import { Plus } from 'lucide-react';
import { Button, DeleteModal } from '@/src/components';
import { PageContent } from '@/src/pages/crm/components/PageContent';
import { useNotificationsConfigs } from './hooks/useNotificationsConfigs';
import { NotificationsTableView } from './views/NotificationsTableView';
import { NotificationSettingModalView } from './views/NotificationSettingModalView';
import type { NotificationSetting, NotificationType } from './types';

const AVAILABLE_CLUBS = [
  'City Gym & Fitness',
  'Downtown Yoga Studio',
  'Wellness Center Alpha',
  'West Side Spa',
  'East Beach Swimming',
  'Skyline Tennis Club',
  'Mountain View Crossfit',
  'Riverside Pilates',
];

/**
 * NotificationsConfigs module
 * Displays and manages notification configurations for organizations.
 * Uses PageContent for page layout.
 */
export const NotificationsConfigs: FC = () => {
  const { notificationSettings, handleSaveNotificationEntry, deleteNotificationSetting } =
    useNotificationsConfigs();
  // TODO: Replace with real notification channels query
  const notificationChannels: Array<{ id: string; name: string }> = [];
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNotification, setEditingNotification] = useState<NotificationSetting | undefined>();
  const handleAdd = () => {
    setEditingNotification(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (notification: NotificationSetting) => {
    setEditingNotification(notification);
    setIsModalOpen(true);
  };

  const getDeleteDescription = (deletingNotification: NotificationSetting | null) => {
    if (!deletingNotification) {
      return 'Вы уверены, что хотите удалить эту настройку? Это действие нельзя отменить.';
    }

    const channel = notificationChannels.find((c) => c.id === deletingNotification.channelId);
    const channelName = channel?.name || 'Неизвестный канал';

    return `Вы уверены, что хотите удалить настройку уведомлений для канала "${channelName}"? Это действие нельзя отменить.`;
  };

  const handleSave = (data: {
    channelId: string;
    clubs: string[];
    notificationTypes: string[];
  }) => {
    handleSaveNotificationEntry({
      ...data,
      notificationTypes: data.notificationTypes as NotificationType[],
    });
    setIsModalOpen(false);
    setEditingNotification(undefined);
  };

  const actions = (
    <Button onClick={handleAdd} variant="default" size="sm">
      <Plus size={16} className="mr-2" />
      Добавить
    </Button>
  );

  return (
    <DeleteModal<NotificationSetting>
      onSubmit={async (notification) => {
        deleteNotificationSetting(notification.id);
      }}
      title="Удалить настройку уведомлений"
      description={(notification) => getDeleteDescription(notification)}
    >
      {({ open }) => (
        <PageContent actions={actions}>
          <NotificationsTableView
            notificationSettings={notificationSettings}
            integrations={notificationChannels}
            onEdit={handleEdit}
            onDelete={open}
          />
          <NotificationSettingModalView
            isOpen={isModalOpen}
            onClose={() => {
              setIsModalOpen(false);
              setEditingNotification(undefined);
            }}
            onSubmit={handleSave}
            channels={notificationChannels}
            clubs={AVAILABLE_CLUBS}
            initialData={editingNotification}
          />
        </PageContent>
      )}
    </DeleteModal>
  );
};
