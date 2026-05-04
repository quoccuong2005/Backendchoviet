import { Inject, Injectable } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Role } from './entities/role.entity';
import * as rolesRepositoryInterface from './interfaces/roles.repository.interface';

@Injectable()
export class RolesService extends BaseServiceAbstract<Role> {
  constructor(
    @Inject('RolesRepositoryInterface')
    private readonly rolesRepository: rolesRepositoryInterface.RolesRepositoryInterface,
  ) { // kế thừa logic của 7 PT chung nhất
    super(rolesRepository); // tiêm repo
  }

  findByIdWithPermissions(id: number): Promise<Role | null> {
    return this.rolesRepository.findByIdWithPermissions(id);
  }
}
