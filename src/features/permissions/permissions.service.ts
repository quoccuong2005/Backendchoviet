import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { FindAllResponse } from '@/shared/base/base.interface.repository';
import { Permission } from './entities/permission.entity';
import { CreatePermissionDto } from './dto/create-permission.dto';
import { UpdatePermissionDto } from './dto/update-permission.dto';
import * as permissionsRepositoryInterface from './interfaces/permissions.repository.interface';

@Injectable()
export class PermissionsService extends BaseServiceAbstract<Permission> {
  constructor(
    @Inject('PermissionsRepositoryInterface')
    private readonly permissionsRepository: permissionsRepositoryInterface.PermissionsRepositoryInterface,
  ) {
    super(permissionsRepository);
  }

  async create(dto: CreatePermissionDto): Promise<Permission> {
    if (dto.method && dto.api_path) {
      await this.ensureUniqueMethodPath(dto.method, dto.api_path);
    }
    return super.create(dto);
  }

  async update(id: number, dto: UpdatePermissionDto): Promise<Permission> {
    if (dto.method || dto.api_path) {
      const current = await this.findOne(id);
      const method = dto.method ?? current.method;
      const api_path = dto.api_path ?? current.api_path;
      if (method && api_path) {
        await this.ensureUniqueMethodPath(method, api_path, id);
      }
    }
    return super.update(id, dto);
  }

  async findOne(id: number): Promise<Permission> {
    const permission = await super.findOne(id);
    if (!permission) {
      throw new NotFoundException(`Permission #${id} not found`);
    }
    return permission;
  }

  findWithFilters(filters: {
    search?: string;
    method?: string;
    module?: string;
    skip?: number;
    take?: number;
  }): Promise<FindAllResponse<Permission>> {
    return this.permissionsRepository.findWithFilters(filters);
  }

  findByIds(ids: number[]): Promise<Permission[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return this.permissionsRepository.findByIds(ids);
  }

  private async ensureUniqueMethodPath(
    method: string,
    api_path: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.permissionsRepository.findOneByCondition({
      method,
      api_path,
    } as Partial<Permission>);
    if (existing && existing.id !== excludeId) {
      throw new ConflictException(
        `Permission with ${method} ${api_path} already exists`,
      );
    }
  }
}
