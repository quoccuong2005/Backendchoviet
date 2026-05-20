import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { OrdersModule } from '@/features/orders/orders.module';
import { EmailModule } from '@/shared/email/email.module';
import { QUEUE_NAMES } from '@/shared/constants/queue.constant';
import { EMAIL_ORDER_QUEUE } from '@/shared/constants/order.constants';
import { VnpayService } from './vnpay.service';
import { PaymentsService } from './payments.service';
import { PaymentsController } from './payments.controller';

@Module({
  imports: [OrdersModule, EmailModule],
  controllers: [PaymentsController],
  providers: [
    VnpayService,
    PaymentsService,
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
  ],
  exports: [PaymentsService, VnpayService],
})
export class PaymentsModule {}
