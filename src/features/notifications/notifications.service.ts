import { Injectable } from '@nestjs/common';
import { NOTIFICATION_AUDIENCE } from '@/shared/constants';
import { NotificationsRepository } from './notifications.repository';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { Notification } from './entities/notification.entity';

@Injectable()
export class NotificationsService {
  constructor(private readonly notiRepo: NotificationsRepository) {}

  /** Tạo noti targeted gửi cho 1 user cụ thể (vd ORDER_PLACED). */
  async createForUser(
    dto: Omit<CreateNotificationDto, 'audience'> & { target_user_id: number },
  ): Promise<NotificationResponseDto> {
    const noti = await this.notiRepo.insert({
      ...dto,
      audience: NOTIFICATION_AUDIENCE.USER,
    });
    return this.toResponseDto(noti, true);
  }

  /** Tạo noti broadcast gửi cho tất cả user (vd VOUCHER_NEW). */
  async createBroadcast(
    dto: Omit<CreateNotificationDto, 'audience' | 'target_user_id'>,
  ): Promise<NotificationResponseDto> {
    const noti = await this.notiRepo.insert({
      ...dto,
      audience: NOTIFICATION_AUDIENCE.BROADCAST,
    });
    return this.toResponseDto(noti, true);
  }

  async getList(userId: number, limit = 20, offset = 0): Promise<NotificationResponseDto[]> {
    const rows = await this.notiRepo.findByUser(userId, limit, offset);
    return rows.map((n) => this.toResponseDto(n, n.isNew));
  }

  async countUnread(userId: number): Promise<number> {
    return this.notiRepo.countUnread(userId);
  }

  async markAllRead(userId: number): Promise<void> {
    await this.notiRepo.markAllRead(userId);
  }

  private toResponseDto(noti: Notification, isNew: boolean): NotificationResponseDto {
    return {
      id: Number(noti.id),
      type: noti.type,
      audience: noti.audience,
      title: noti.title,
      message: noti.message,
      data: noti.data ?? null,
      isNew,
      created_at: noti.created_at,
    };
  }
}
