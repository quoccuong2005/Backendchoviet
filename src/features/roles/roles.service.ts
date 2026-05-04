import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Role } from './entities/role.entity';
import * as rolesRepositoryInterface from './interfaces/roles.repository.interface';
import { PermissionsService } from '@/features/permissions/permissions.service';

@Injectable()
export class RolesService extends BaseServiceAbstract<Role> {
  constructor(
    @Inject('RolesRepositoryInterface')
    private readonly rolesRepository: rolesRepositoryInterface.RolesRepositoryInterface,
    private readonly permissionsService: PermissionsService,
  ) {
    super(rolesRepository);
  }

  findByIdWithPermissions(id: number): Promise<Role | null> {
    return this.rolesRepository.findByIdWithPermissions(id);
  }

  async assignPermissions(
    roleId: number,
    permissionIds: number[],
  ): Promise<Role> {
    const role = await this.rolesRepository.findByIdWithPermissions(roleId);
    if (!role) throw new NotFoundException(`Role #${roleId} not found`);
    const permissions = await this.permissionsService.findByIds(permissionIds);
    return this.rolesRepository.assignPermissions(role, permissions);
  }
}
