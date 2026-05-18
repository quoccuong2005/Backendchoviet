import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Queue } from 'bullmq';
import { UsersModule } from '../users/users.module';
import { AdminsModule } from '../admins/admins.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { QUEUE_NAMES } from '@/shared/constants/queue.constant';
import { EMAIL_OTP_QUEUE } from '../../shared/constants/auth.constants';

@Module({
  imports: [ConfigModule, UsersModule, AdminsModule],
  controllers: [AuthController],
  providers: [
    {
      provide: EMAIL_OTP_QUEUE,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new Queue(QUEUE_NAMES.EMAIL_OTP, {
          connection: {
            host: config.get<string>('redis.host'),
            port: config.get<number>('redis.port'),
            password: config.get<string>('redis.password'),
          },
        }),
    },
    AuthService,
    SessionAuthGuard,
    UserSessionAuthGuard,
    AdminSessionAuthGuard,
  ],
})
export class AuthModule {}
