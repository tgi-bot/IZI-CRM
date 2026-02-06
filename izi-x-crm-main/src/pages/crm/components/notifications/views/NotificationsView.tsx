import React from 'react';
import type { FC } from 'react';
import { Bell } from 'lucide-react';
import { type Notification } from '../notifications.types';
import { NotificationPopoverContentView } from './NotificationPopoverContentView';
import { Button } from '@/src/components';
import { Popover } from 'antd';

export interface NotificationsViewProps {
  notificationCount: number;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  notifications: Notification[];
  onNotificationClick: (notification: Notification) => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
}
export const NotificationsView: FC<NotificationsViewProps> = ({
  notificationCount,
  isOpen,
  onOpenChange,
  notifications,
  onNotificationClick,
  onMarkAsRead,
  onMarkAllAsRead,
}) => {
  return (
    <Popover
      content={
        <div className="w-96 p-0 overflow-hidden">
          <NotificationPopoverContentView
            notifications={notifications}
            onNotificationClick={onNotificationClick}
            onMarkAsRead={onMarkAsRead}
            onMarkAllAsRead={onMarkAllAsRead}
            onClose={() => onOpenChange(false)}
          />
        </div>
      }
      open={isOpen}
      onOpenChange={onOpenChange}
      trigger="click"
      placement="bottomRight"
      styles={{ root: { padding: 0 } }}
    >
      <Button size="icon" variant="ghost" aria-label="Уведомления" className="relative">
        <Bell size={20} />
        {notificationCount > 0 && (
          <span className="absolute top-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
            {notificationCount > 9 ? '9+' : notificationCount}
          </span>
        )}
      </Button>
    </Popover>
  );
};
