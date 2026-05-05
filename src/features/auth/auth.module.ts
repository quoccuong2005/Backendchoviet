import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AdminsModule } from '../admins/admins.module';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';

@Module({
  imports: [UsersModule, AdminsModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionAuthGuard,
    UserSessionAuthGuard,
    AdminSessionAuthGuard,
  ],
})
export class AuthModule {}
