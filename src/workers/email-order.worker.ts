import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Worker } from 'bullmq';
import { QUEUE_NAMES } from '@/shared/constants/queue.constant';
import { ORDER_CONFIRMATION_JOB, PAYMENT_SUCCESS_JOB } from '@/shared/constants/order.constants';
import { EmailService, OrderConfirmationData, PaymentSuccessData } from '@/shared/email/email.service';
import { OrderWorkerModule } from './order-worker.module';

async function bootstrap(): Promise<void> {
  const logger = new Logger('EmailOrderWorker');
  const app = await NestFactory.createApplicationContext(OrderWorkerModule, {
    logger: ['log', 'error', 'warn'],
  });

  const config = app.get(ConfigService);
  const emailService = app.get(EmailService);

  const worker = new Worker(
    QUEUE_NAMES.EMAIL_ORDER,
    async (job) => {
      if (job.name === ORDER_CONFIRMATION_JOB) {
        await emailService.sendOrderConfirmationEmail(job.data as OrderConfirmationData);
        return;
      }

      if (job.name === PAYMENT_SUCCESS_JOB) {
        await emailService.sendPaymentSuccessEmail(job.data as PaymentSuccessData);
        return;
      }
    },
    {
      connection: {
        host: config.get<string>('redis.host'),
        port: config.get<number>('redis.port'),
        password: config.get<string>('redis.password'),
      },
    },
  );

  worker.on('completed', (job) => {
    logger.log(`Order email job completed: ${job.id} (${job.name})`);
  });

  worker.on('failed', (job, error) => {
    logger.error(`Order email job failed: ${job?.id} (${job?.name})`, error.stack);
  });
}

bootstrap().catch((error) => {
  const logger = new Logger('EmailOrderWorker');
  logger.error('Failed to start order email worker', error.stack);
  process.exit(1);
});
