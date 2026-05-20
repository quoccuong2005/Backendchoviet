export const NOTIFICATION_AUDIENCE = {
  USER: 'USER',
  BROADCAST: 'BROADCAST',
} as const;

export type NotificationAudience =
  (typeof NOTIFICATION_AUDIENCE)[keyof typeof NOTIFICATION_AUDIENCE];
