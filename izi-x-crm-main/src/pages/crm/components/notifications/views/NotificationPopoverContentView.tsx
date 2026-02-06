import React, { useMemo } from 'react';
import type { FC, ReactNode } from 'react';
import { Bell, AlertCircle, Info, X, Check } from 'lucide-react';
import { Notification, NotificationType, NotificationStatus } from '../notifications.types';
import { Button, EmptyState } from '@/src/components';
import { cn } from '@/src/components';

export interface NotificationPopoverContentViewProps {
  notifications: Notification[];
  onNotificationClick?: (notification: Notification) => void;
  onMarkAsRead?: (id: string) => void;
  onMarkAllAsRead?: () => void;
  onClose?: () => void;
}

const NOTIFICATION_ICONS: Record<NotificationType, ReactNode> = {
  [NotificationType.ALERT]: <AlertCircle size={18} className="text-rose-500" />,
  [NotificationType.INFO]: <Info size={18} className="text-blue-500" />,
  [NotificationType.CAMPAIGN]: <Bell size={18} className="text-indigo-500" />,
  [NotificationType.SYSTEM]: <Bell size={18} className="text-slate-500" />,
};

const NOTIFICATION_COLORS: Record<NotificationType, string> = {
  [NotificationType.ALERT]:
    'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800/50 text-rose-600 dark:text-rose-400',
  [NotificationType.INFO]:
    'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/50 text-blue-600 dark:text-blue-400',
  [NotificationType.CAMPAIGN]:
    'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/50 text-indigo-600 dark:text-indigo-400',
  [NotificationType.SYSTEM]: 'bg-muted border-border text-muted-foreground',
};

export const NotificationPopoverContentView: FC<NotificationPopoverContentViewProps> = ({
  notifications,
  onNotificationClick,
  onMarkAsRead,
  onMarkAllAsRead,
  onClose,
}) => {
  const unreadNotifications = useMemo(
    () => notifications.filter((n) => n.status === NotificationStatus.UNREAD),
    [notifications]
  );
  const unreadCount = unreadNotifications.length;

  const getNotificationIcon = (type: NotificationType) =>
    NOTIFICATION_ICONS[type] || NOTIFICATION_ICONS[NotificationType.SYSTEM];

  const getNotificationColor = (type: NotificationType) =>
    NOTIFICATION_COLORS[type] || NOTIFICATION_COLORS[NotificationType.SYSTEM];

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'только что';
    if (minutes < 60) return `${minutes} мин назад`;
    if (hours < 24) return `${hours} ч назад`;
    if (days < 7) return `${days} дн назад`;

    return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  };

  return (
    <>
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell size={18} className="text-muted-foreground" />
          <h3 className="text-sm font-bold text-foreground">Уведомления</h3>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && onMarkAllAsRead && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onMarkAllAsRead}
              className="text-xs h-auto px-2 py-1"
            >
              Прочитать все
            </Button>
          )}
          {onClose && (
            <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
              <X size={16} />
            </Button>
          )}
        </div>
      </div>

      <div className="max-h-[500px] overflow-y-auto">
        {unreadNotifications.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={Bell}
              title="Нет новых уведомлений"
              description="Когда появятся новые уведомления, они отобразятся здесь"
            />
          </div>
        ) : (
          <div className="divide-y divide-border">
            {unreadNotifications.map((notification) => (
              <button
                key={notification.id}
                onClick={() => {
                  onNotificationClick?.(notification);
                  if (notification.status === NotificationStatus.UNREAD) {
                    onMarkAsRead?.(notification.id);
                  }
                }}
                className="w-full text-left px-4 py-3 transition-colors hover:bg-accent cursor-pointer"
              >
                <div className="flex gap-3">
                  <div
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center border shrink-0',
                      getNotificationColor(notification.type)
                    )}
                  >
                    {getNotificationIcon(notification.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="text-sm font-bold text-foreground">{notification.title}</h4>
                      {notification.status === NotificationStatus.UNREAD && onMarkAsRead && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={(e) => {
                            e.stopPropagation();
                            onMarkAsRead(notification.id);
                          }}
                          className="h-6 w-6"
                          title="Отметить как прочитанное"
                        >
                          <Check size={14} />
                        </Button>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed mb-2 text-muted-foreground">
                      {notification.message}
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-muted-foreground">
                        {formatTime(notification.timestamp)}
                      </span>
                      {notification.campaignName && (
                        <>
                          <span className="text-[10px] text-muted-foreground">•</span>
                          <span className="text-[10px] font-medium text-primary">
                            {notification.campaignName}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {unreadNotifications.length > 0 && (
        <div className="px-4 py-3 border-t border-border">
          <Button variant="ghost" size="sm" onClick={onClose} className="w-full text-xs">
            Показать все уведомления
          </Button>
        </div>
      )}
    </>
  );
};
