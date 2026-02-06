import React, { useMemo, useState } from 'react';
import type { FC } from 'react';
import { NotificationStatus, type Notification } from './notifications.types';
import { NotificationsView } from './views/NotificationsView';

export const Notifications: FC = () => {
  const [notifications] = useState<Notification[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  const handleNotificationClick = (): void => {};

  const handleMarkAsRead = (): void => {};

  const handleMarkAllAsRead = (): void => {};

  const notificationCount = useMemo(
    () => notifications.filter((n) => n.status === NotificationStatus.UNREAD).length,
    [notifications]
  );

  return (
    <NotificationsView
      notificationCount={notificationCount}
      isOpen={isOpen}
      onOpenChange={setIsOpen}
      notifications={notifications}
      onNotificationClick={handleNotificationClick}
      onMarkAsRead={handleMarkAsRead}
      onMarkAllAsRead={handleMarkAllAsRead}
    />
  );
};
