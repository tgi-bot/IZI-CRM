import { useState, useEffect, useCallback, useRef } from 'react';
import { useStorage } from '@/src/core';
import type { NotificationSetting, NotificationType } from '../types';

const NOTIFICATION_SETTINGS_KEY = 'notificationSettings';

const INITIAL_NOTIFICATION_SETTINGS: NotificationSetting[] = [
  {
    id: 'notif-1',
    channelId: 'telegram-1',
    clubs: ['City Gym & Fitness', 'Downtown Yoga Studio'],
    notificationTypes: ['payment_success', 'payment_failed', 'new_customer'],
    createdAt: new Date().toISOString(),
  },
];

export const useNotificationsConfigs = () => {
  const { get, set } = useStorage();
  const [notificationSettings, setNotificationSettings] = useState<NotificationSetting[]>([]);
  const hasRestoredData = useRef(false);

  useEffect(() => {
    if (hasRestoredData.current) return;

    const savedNotifs = get<NotificationSetting[] | null>(NOTIFICATION_SETTINGS_KEY, null);

    const timer = setTimeout(() => {
      if (savedNotifs) {
        setNotificationSettings(
          savedNotifs.length > 0 ? savedNotifs : INITIAL_NOTIFICATION_SETTINGS
        );
      } else {
        setNotificationSettings(INITIAL_NOTIFICATION_SETTINGS);
      }

      hasRestoredData.current = true;
    }, 0);

    return () => clearTimeout(timer);
  }, [get]);

  useEffect(() => {
    if (!hasRestoredData.current) return;
    set(NOTIFICATION_SETTINGS_KEY, notificationSettings);
  }, [notificationSettings, set]);

  const handleSaveNotificationEntry = useCallback(
    (data: { channelId: string; clubs: string[]; notificationTypes: NotificationType[] }) => {
      setNotificationSettings((prev) => {
        const existing = prev.find((n) => n.id === `notif-${data.channelId}`);

        if (existing) {
          return prev.map((n) =>
            n.id === existing.id
              ? {
                  ...n,
                  channelId: data.channelId,
                  clubs: data.clubs,
                  notificationTypes: data.notificationTypes,
                }
              : n
          );
        }

        const newItem: NotificationSetting = {
          id: `notif-${Date.now()}`,
          channelId: data.channelId,
          clubs: data.clubs,
          notificationTypes: data.notificationTypes,
          createdAt: new Date().toISOString(),
        };

        return [...prev, newItem];
      });
    },
    []
  );

  const deleteNotificationSetting = useCallback((id: string) => {
    setNotificationSettings((prev) => prev.filter((p) => p.id !== id));
  }, []);

  return {
    notificationSettings,
    handleSaveNotificationEntry,
    deleteNotificationSetting,
  };
};
