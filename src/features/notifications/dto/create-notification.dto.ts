import type {
  NotificationAudience,
  NotificationType,
} from '@/shared/constants';

/**
 * Internal DTO — listener gọi service với payload này.
 * Không expose qua REST API.
 */
export class CreateNotificationDto {
  type: NotificationType;
  audience: NotificationAudience;
  target_user_id?: number;
  title: string;
  message: string;
  data?: Record<string, unknown>;
}
