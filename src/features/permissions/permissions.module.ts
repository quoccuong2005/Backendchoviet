import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Permission } from './entities/permission.entity';
import { PermissionsRepository } from './permissions.repository';
import { PermissionsService } from './permissions.service';
import { PermissionsController } from './permissions.controller';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { AdminsModule } from '@/features/admins/admins.module';

@Module({
  imports: [TypeOrmModule.forFeature([Permission]), AdminsModule],
  controllers: [PermissionsController],
  providers: [
    PermissionsService,
    {
      provide: 'PermissionsRepositoryInterface',
      useClass: PermissionsRepository,
    },
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [PermissionsService],
})
export class PermissionsModule {}
