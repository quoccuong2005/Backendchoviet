import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Worker } from 'bullmq';
import { QUEUE_NAMES } from '@/shared/constants/queue.constant';
import { EMAIL_OTP_JOB } from '@/shared/constants/auth.constants';
import { ORDER_CONFIRMATION_JOB, PAYMENT_SUCCESS_JOB } from '@/shared/constants/order.constants';
import {
  EmailService,
  OrderConfirmationData,
  PaymentSuccessData,
} from '@/shared/email/email.service';
import { OtpWorkerModule } from './otp-worker.module';

async function bootstrap(): Promise<void> {
  const logger = new Logger('AllWorkers');
  const app = await NestFactory.createApplicationContext(OtpWorkerModule, {
    logger: ['log', 'error', 'warn'],
  });

  const config = app.get(ConfigService);
  const emailService = app.get(EmailService);

  const connection = {
    host: config.get<string>('redis.host'),
    port: config.get<number>('redis.port'),
    password: config.get<string>('redis.password'),
  };

  // Worker 1: OTP emails
  const otpWorker = new Worker(
    QUEUE_NAMES.EMAIL_OTP,
    async (job) => {
      if (job.name !== EMAIL_OTP_JOB) return;
      const { email, otp, expiresInMinutes } = job.data as {
        email: string;
        otp: string;
        expiresInMinutes?: number;
      };
      await emailService.sendOtpEmail(email, otp, expiresInMinutes ?? 5);
    },
    { connection },
  );

  // Worker 2: Order emails
  const orderWorker = new Worker(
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
    { connection },
  );

  otpWorker.on('completed', (job) => logger.log(`[OTP] Job completed: ${job.id}`));
  otpWorker.on('failed', (job, err) => logger.error(`[OTP] Job failed: ${job?.id}`, err.stack));

  orderWorker.on('completed', (job) => logger.log(`[Order] Job completed: ${job.id} (${job.name})`));
  orderWorker.on('failed', (job, err) => logger.error(`[Order] Job failed: ${job?.id} (${job?.name})`, err.stack));

  logger.log('All workers started: OTP + Order email');
}

bootstrap().catch((error) => {
  const logger = new Logger('AllWorkers');
  logger.error('Failed to start workers', error.stack);
  process.exit(1);
});
