import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Admin } from './entities/admin.entity';
import { AdminsRepositoryInterface } from './interfaces/admins.repository.interface';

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
}
