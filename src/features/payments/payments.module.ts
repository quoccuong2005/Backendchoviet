import { Module } from '@nestjs/common';
import { OrdersModule } from '@/features/orders/orders.module';
import { VnpayService } from './vnpay.service';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';

@Module({
  imports: [OrdersModule],
  controllers: [PaymentsController],
  providers: [VnpayService, PaymentsService],
  exports: [PaymentsService, VnpayService],
})
export class PaymentsModule {}
