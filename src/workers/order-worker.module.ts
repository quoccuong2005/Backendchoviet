import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import mailConfig from '@/config/mail.config';
import redisConfig from '@/config/redis.config';
import { EmailModule } from '@/shared/email/email.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [mailConfig, redisConfig],
    }),
    EmailModule,
  ],
})
export class OrderWorkerModule {}
