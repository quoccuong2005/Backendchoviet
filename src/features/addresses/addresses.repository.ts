import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Address } from './entities/address.entity';
import { AddressesRepositoryInterface } from './interfaces/addresses.repository.interface';

@Injectable()
export class AddressesRepository
  extends BaseRepositoryAbstract<Address>
  implements AddressesRepositoryInterface
{
  constructor(
    @InjectRepository(Address)
    private readonly addresses_repo: Repository<Address>,
  ) {
    super(addresses_repo);
  }

  async findByUser(userId: number): Promise<Address[]> {
    return this.addresses_repo.find({
      where: { user_id: userId, is_deleted: 0 },
      order: { is_default: 'DESC', created_at: 'ASC' },
    });
  }

  async findDefaultByUser(userId: number): Promise<Address | null> {
    return this.addresses_repo.findOne({
      where: { user_id: userId, is_default: 1, is_deleted: 0 },
    });
  }

  async unsetDefaultForUser(userId: number): Promise<void> {
    await this.addresses_repo.update(
      { user_id: userId, is_default: 1, is_deleted: 0 },
      { is_default: 0 },
    );
  }
}
