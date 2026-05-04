import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Role } from './entities/role.entity';
import { RolesRepositoryInterface } from './interfaces/roles.repository.interface';

@Injectable()
export class RolesRepository
  extends BaseRepositoryAbstract<Role>
  implements RolesRepositoryInterface
{
  constructor(
    @InjectRepository(Role)
    private readonly rolesRepository: Repository<Role>,
  ) {
    super(rolesRepository);
  }

  async findByIdWithPermissions(id: number): Promise<Role | null> {
    return this.rolesRepository
      .createQueryBuilder('role')
      .leftJoinAndSelect('role.permissions', 'permission')
      .where('role.id = :id', { id })
      .andWhere('role.is_deleted = :isDeleted', { isDeleted: 0 })
      .getOne();
  }
}
