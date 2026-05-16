import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, FindOptionsWhere, In, Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { FindAllResponse } from '@/shared/base/base.interface.repository';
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

  async findWithFilters(filters: {
    search?: string;
    method?: string;
    module?: string;
    skip?: number;
    take?: number;
  }): Promise<FindAllResponse<Permission>> {
    const qb = this.permissionsRepository
      .createQueryBuilder('permission')
      .where('permission.is_deleted = :isDeleted', { isDeleted: 0 });

    if (filters.method) {
      qb.andWhere('permission.method = :method', { method: filters.method });
    }
    if (filters.module) {
      qb.andWhere('permission.module = :module', { module: filters.module });
    }
    if (filters.search) {
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('permission.name LIKE :search', {
              search: `%${filters.search}%`,
            })
            .orWhere('permission.api_path LIKE :search', {
              search: `%${filters.search}%`,
            });
        }),
      );
    }

    qb.skip(filters.skip).take(filters.take).orderBy('permission.id', 'DESC');

    const [items, count] = await qb.getManyAndCount();
    return { count, items };
  }
}
