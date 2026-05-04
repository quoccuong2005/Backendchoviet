import { Inject, Injectable } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Permission } from './entities/permission.entity';
import * as permissionsRepositoryInterface from './interfaces/permissions.repository.interface';

@Injectable()
export class PermissionsService extends BaseServiceAbstract<Permission> {
  constructor(
    @Inject('PermissionsRepositoryInterface')
    private readonly permissionsRepository: permissionsRepositoryInterface.PermissionsRepositoryInterface,
  ) {
    super(permissionsRepository);
  }

  findByIds(ids: number[]): Promise<Permission[]> {
    return this.permissionsRepository.findByIds(ids);
  }
}
