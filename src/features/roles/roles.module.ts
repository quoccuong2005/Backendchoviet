import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Role } from './entities/role.entity';
import { Permission } from '@/features/permissions/entities/permission.entity';
import { RolesRepository } from './roles.repository';
import { RolesService } from './roles.service';

@Module({
  imports: [TypeOrmModule.forFeature([Role, Permission])],
  providers: [
    RolesService,
    { provide: 'RolesRepositoryInterface', useClass: RolesRepository },
  ],
  exports: [RolesService],
})
export class RolesModule {}
