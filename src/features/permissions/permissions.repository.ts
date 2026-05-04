import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Permission } from './entities/permission.entity';
import { PermissionsRepositoryInterface } from './interfaces/permissions.repository.interface';

@Injectable()
export class PermissionsRepository
  extends BaseRepositoryAbstract<Permission> // kế thừa logic của 7 PT chung nhất
  implements PermissionsRepositoryInterface
{
  constructor(
    @InjectRepository(Permission) // tiêm repo
    private readonly permissionsRepository: Repository<Permission>,
  ) {
    super(permissionsRepository);
  }
}
