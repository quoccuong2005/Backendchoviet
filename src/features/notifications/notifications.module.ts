import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reflector } from '@nestjs/core';

import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';

import { Notification } from './entities/notification.entity';
import { UserNotificationState } from './entities/user-notification-state.entity';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';
import { NotificationsGateway } from './notifications.gateway';
import { NotificationsController } from './notifications.controller';
import { NotificationsSseController } from './notifications.sse.controller';
import { NotificationsListener } from './notifications.listener';

/**
 * NotificationsModule
 *
 * Dependencies:
 *   - TypeOrmModule → Notification, UserNotificationState entities
 *   - RedisModule (@Global) → SessionAuthGuard cần để verify session
 *
 * Exports: NotificationsService + NotificationsGateway
 *   - Phase 3: NotificationsListener (cùng module này) inject 2 cái này
 *     để xử lý event từ OrderService/VoucherService/ProductService
 */
@Module({
  imports: [TypeOrmModule.forFeature([Notification, UserNotificationState])],
  controllers: [NotificationsController, NotificationsSseController],
  providers: [
    Reflector,
    UserSessionAuthGuard,
    NotificationsRepository,
    NotificationsService,
    NotificationsGateway,
    NotificationsListener,
  ],
  exports: [NotificationsService, NotificationsGateway],
})
export class NotificationsModule {}
