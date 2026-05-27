import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Admin } from './entities/admin.entity';
import {
  AdminsRepositoryInterface,
  FindAdminsOptions,
} from './interfaces/admins.repository.interface';

@Injectable()
export class AdminsRepository
  extends BaseRepositoryAbstract<Admin>
  implements AdminsRepositoryInterface
{
  constructor(
    @InjectRepository(Admin)
    private readonly adminsRepository: Repository<Admin>,
  ) {
    super(adminsRepository);
  }

  async findByIdWithRole(id: number): Promise<Admin | null> {
    return this.adminsRepository.findOne({
      where: { id, is_deleted: 0 as unknown as number },
      relations: ['role', 'role.permissions'],
    });
  }

  async findAdminsWithFilter(
    options: FindAdminsOptions,
  ): Promise<{ items: Admin[]; count: number }> {
    const qb = this.adminsRepository
      .createQueryBuilder('admin')
      .leftJoinAndSelect('admin.role', 'role')
      .where('admin.is_deleted = :deleted', { deleted: 0 });

    if (options.role_id !== undefined) {
      qb.andWhere('admin.role_id = :rid', { rid: options.role_id });
    }

    if (options.q && options.q.trim()) {
      const term = `%${options.q.trim().toLowerCase()}%`;
      qb.andWhere(
        new Brackets((sub) => {
          sub
            .where('LOWER(admin.name) LIKE :term', { term })
            .orWhere('LOWER(admin.username) LIKE :term', { term })
            .orWhere('LOWER(admin.email) LIKE :term', { term });
        }),
      );
    }

    qb.orderBy('admin.id', 'DESC');

    if (options.skip !== undefined) qb.skip(options.skip);
    if (options.take !== undefined) qb.take(options.take);

    const [items, count] = await qb.getManyAndCount();
    return { items, count };
  }
}
