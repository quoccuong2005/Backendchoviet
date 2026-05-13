import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsModule } from '@/features/admins/admins.module';
import { AddressesModule } from '@/features/addresses/addresses.module';
import { ProductsModule } from '@/features/products/products.module';
import { VouchersModule } from '@/features/vouchers/vouchers.module';
import { VnpayService } from '@/features/payments/vnpay.service';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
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
    AddressesModule, // inject AddressesService
    ProductsModule, // inject ProductsService
    VouchersModule, // inject VouchersService
    AdminsModule, // inject AdminsService (cần cho AdminSessionAuthGuard)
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
    SessionAuthGuard,
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [OrdersService],
})
export class OrdersModule {}
