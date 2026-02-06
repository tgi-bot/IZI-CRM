export type NotificationType =
  | 'payment_success'
  | 'payment_failed'
  | 'new_customer'
  | 'system_alert';

export interface NotificationSetting {
  id: string;
  channelId: string;
  clubs: string[];
  notificationTypes: NotificationType[];
  createdAt: string;
}
