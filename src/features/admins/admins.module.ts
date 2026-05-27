import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Admin } from './entities/admin.entity';
import { Role } from '@/features/roles/entities/role.entity';
import { Permission } from '@/features/permissions/entities/permission.entity';
import { AdminsRepository } from './admins.repository';
import { AdminsService } from './admins.service';
import { AdminsController } from './admins.controller';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Admin, Role, Permission])],
  controllers: [AdminsController],
  providers: [
    AdminsService,
    { provide: 'AdminsRepositoryInterface', useClass: AdminsRepository },
    SessionAuthGuard,
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [AdminsService],
})
export class AdminsModule {}
