import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from './entities/role.entity';
import { Permission } from '@/features/permissions/entities/permission.entity';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { PermissionsModule } from '@/features/permissions/permissions.module';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { AdminsModule } from '@/features/admins/admins.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Role, Permission]),
    PermissionsModule,
    AdminsModule,
  ],
  controllers: [RolesController],
  providers: [
    RolesService,
    { provide: 'RolesRepositoryInterface', useClass: RolesRepository },
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [RolesService],
})
export class RolesModule {}
