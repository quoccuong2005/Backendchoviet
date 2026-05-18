import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Worker } from 'bullmq';
import { QUEUE_NAMES } from '@/shared/constants/queue.constant';
import { EmailService } from '@/shared/email/email.service';
import { EMAIL_OTP_JOB } from '@/shared/constants/auth.constants';
import { OtpWorkerModule } from './otp-worker.module';

async function bootstrap(): Promise<void> {
  const logger = new Logger('EmailOtpWorker');
  const app = await NestFactory.createApplicationContext(OtpWorkerModule, {
    logger: ['log', 'error', 'warn'],
  });

  const config = app.get(ConfigService);
  const emailService = app.get(EmailService);

  const worker = new Worker(
    QUEUE_NAMES.EMAIL_OTP,
    async (job) => {
      if (job.name !== EMAIL_OTP_JOB) {
        return;
      }

      const { email, otp, expiresInMinutes } = job.data as {
        email: string;
        otp: string;
        expiresInMinutes?: number;
      };
      await emailService.sendOtpEmail(email, otp, expiresInMinutes ?? 5);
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
    logger.log(`OTP email job completed: ${job.id}`);
  });

  worker.on('failed', (job, error) => {
    logger.error(`OTP email job failed: ${job?.id}`, error.stack);
  });
}

bootstrap().catch((error) => {
  const logger = new Logger('EmailOtpWorker');
  logger.error('Failed to start OTP worker', error.stack);
  process.exit(1);
});
