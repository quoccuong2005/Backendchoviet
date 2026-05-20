import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID (user_xxx)',
  required: true,
})
@UseGuards(UserSessionAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notiService: NotificationsService) {}

  @ApiOperation({ summary: 'Lấy danh sách 20 noti gần nhất (có cờ isNew)' })
  @ResponseMessage('Notifications retrieved successfully')
  @Get()
  getList(
    @CurrentUser() user: { id: number },
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    const l = Math.min(Math.max(parseInt(limit ?? '20', 10) || 20, 1), 100);
    const o = Math.max(parseInt(offset ?? '0', 10) || 0, 0);
    return this.notiService.getList(user.id, l, o);
  }

  @ApiOperation({ summary: 'Đếm số noti chưa đọc của user hiện tại' })
  @ResponseMessage('Unread count retrieved successfully')
  @Get('unread-count')
  async getUnreadCount(@CurrentUser() user: { id: number }) {
    const count = await this.notiService.countUnread(user.id);
    return { count };
  }

  @ApiOperation({ summary: 'Đánh dấu tất cả noti đã đọc (cursor pattern)' })
  @ResponseMessage('All notifications marked as read')
  @Patch('mark-all-read')
  @HttpCode(HttpStatus.OK)
  async markAllRead(@CurrentUser() user: { id: number }) {
    await this.notiService.markAllRead(user.id);
    return { success: true };
  }
}
