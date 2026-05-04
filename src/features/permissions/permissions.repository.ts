import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsWhere, In, Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Permission } from './entities/permission.entity';
import { PermissionsRepositoryInterface } from './interfaces/permissions.repository.interface';

@Injectable()
export class PermissionsRepository
  extends BaseRepositoryAbstract<Permission>
  implements PermissionsRepositoryInterface
{
  constructor(
    @InjectRepository(Permission)
    private readonly permissionsRepository: Repository<Permission>,
  ) {
    super(permissionsRepository);
  }

  async findByIds(ids: number[]): Promise<Permission[]> {
    return this.permissionsRepository.find({
      where: { id: In(ids), is_deleted: 0 } as FindOptionsWhere<Permission>,
    });
  }
}
