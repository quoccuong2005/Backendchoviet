import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Role } from './entities/role.entity';
import * as rolesRepositoryInterface from './interfaces/roles.repository.interface';
import { PermissionsService } from '@/features/permissions/permissions.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';

@Injectable()
export class RolesService extends BaseServiceAbstract<Role> {
  constructor(
    @Inject('RolesRepositoryInterface')
    private readonly rolesRepository: rolesRepositoryInterface.RolesRepositoryInterface,
    private readonly permissionsService: PermissionsService,
  ) {
    super(rolesRepository);
  }

  async create(dto: CreateRoleDto): Promise<Role> {
    const existing = await this.rolesRepository.findOneByCondition({
      name: dto.name,
    });
    if (existing) {
      throw new ConflictException(`Role name "${dto.name}" already exists`);
    }
    return super.create(dto);
  }

  async update(id: number, dto: UpdateRoleDto): Promise<Role> {
    if (dto.name) {
      const existing = await this.rolesRepository.findOneByCondition({
        name: dto.name,
      });
      if (existing && existing.id !== id) {
        throw new ConflictException(`Role name "${dto.name}" already exists`);
      }
    }
    return super.update(id, dto);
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

    if (permissionIds.length === 0) {
      return this.rolesRepository.assignPermissions(role, []);
    }

    const permissions = await this.permissionsService.findByIds(permissionIds);
    if (permissions.length !== permissionIds.length) {
      const found = new Set(permissions.map((p) => p.id));
      const missing = permissionIds.filter((id) => !found.has(id));
      throw new BadRequestException(
        `Permissions not found: ${missing.join(', ')}`,
      );
    }

    return this.rolesRepository.assignPermissions(role, permissions);
  }
}
