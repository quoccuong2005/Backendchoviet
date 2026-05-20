import { ApiProperty } from '@nestjs/swagger';
import type {
  NotificationAudience,
  NotificationType,
} from '@/shared/constants';

export class NotificationResponseDto {
  @ApiProperty({ example: 42 })
  id: number;

  @ApiProperty({ example: 'ORDER_PLACED' })
  type: NotificationType;

  @ApiProperty({ example: 'USER' })
  audience: NotificationAudience;

  @ApiProperty({ example: 'Đặt hàng thành công' })
  title: string;

  @ApiProperty({ example: 'Đơn #123 đã được tạo, tổng 450.000đ' })
  message: string;

  @ApiProperty({ example: { orderId: 123 }, required: false, nullable: true })
  data?: Record<string, unknown> | null;

  @ApiProperty({ example: true, description: 'Chưa đọc (id > user.last_seen_id)' })
  isNew: boolean;

  @ApiProperty({ example: '2026-05-19T10:00:00.000Z' })
  created_at: Date;
}
