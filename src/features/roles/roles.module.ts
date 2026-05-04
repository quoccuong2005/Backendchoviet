import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from './entities/role.entity';
import { Permission } from '@/features/permissions/entities/permission.entity';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';
import { RolesController } from './roles.controller';
import { PermissionsModule } from '@/features/permissions/permissions.module';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Role, Permission]), PermissionsModule],
  controllers: [RolesController],
  providers: [
    RolesService,
    { provide: 'RolesRepositoryInterface', useClass: RolesRepository },
    SessionAuthGuard,
  ],
  exports: [RolesService],
})
export class RolesModule {}
