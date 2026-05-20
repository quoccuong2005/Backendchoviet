import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { AdminsModule } from '@/features/admins/admins.module';
import { AddressesModule } from '@/features/addresses/addresses.module';
import { ProductsModule } from '@/features/products/products.module';
import { VouchersModule } from '@/features/vouchers/vouchers.module';
import { VnpayService } from '@/features/payments/vnpay.service';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { EmailModule } from '@/shared/email/email.module';
import { QUEUE_NAMES } from '@/shared/constants/queue.constant';
import { EMAIL_ORDER_QUEUE } from '@/shared/constants/order.constants';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { OrdersRepository } from './orders.repository';
import { OrderItemsRepository } from './order-items.repository';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { OrdersAdminController } from './orders.admin.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem]),
    AddressesModule,
    ProductsModule,
    VouchersModule,
    AdminsModule,
    EmailModule,
  ],
  controllers: [OrdersController, OrdersAdminController],
  providers: [
    OrdersService,
    VnpayService,
    { provide: 'OrdersRepositoryInterface', useClass: OrdersRepository },
    {
      provide: 'OrderItemsRepositoryInterface',
      useClass: OrderItemsRepository,
    },
    {
      provide: EMAIL_ORDER_QUEUE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Queue(QUEUE_NAMES.EMAIL_ORDER, {
          connection: {
            host: config.get<string>('redis.host'),
            port: config.get<number>('redis.port'),
            password: config.get<string>('redis.password'),
          },
        }),
    },
    SessionAuthGuard,
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
