export enum NotificationStatus {
  UNREAD = 'unread',
  READ = 'read',
  ARCHIVED = 'archived',
}
export enum NotificationType {
  CAMPAIGN = 'campaign',
  SYSTEM = 'system',
  ALERT = 'alert',
  INFO = 'info',
}
export interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  status: NotificationStatus;
  timestamp: Date;
  campaignId?: string;
  campaignName?: string;
  actionUrl?: string;
}
