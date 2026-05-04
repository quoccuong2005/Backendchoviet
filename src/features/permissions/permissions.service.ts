import { Inject, Injectable } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Permission } from './entities/permission.entity';
import * as permissionsRepositoryInterface from './interfaces/permissions.repository.interface';

@Injectable()
export class PermissionsService extends BaseServiceAbstract<Permission> {
  constructor(
    @Inject('PermissionsRepositoryInterface')
    private readonly permissionsRepository: permissionsRepositoryInterface.PermissionsRepositoryInterface, 
  ) { // kế thừa logic của 7 PT chung nhất
    super(permissionsRepository); // tiêm repo
  }
}
