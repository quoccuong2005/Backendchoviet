import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Voucher } from './entities/voucher.entity';
import { VouchersRepositoryInterface } from './interfaces/vouchers.repository.interface';

@Injectable()
export class VouchersRepository
  extends BaseRepositoryAbstract<Voucher>
  implements VouchersRepositoryInterface
{
  constructor(
    @InjectRepository(Voucher)
    private readonly vouchers_repo: Repository<Voucher>,
  ) {
    super(vouchers_repo);
  }

  async findPublicActive(): Promise<Voucher[]> {
    return this.vouchers_repo.find({
      where: { is_active: 1, is_deleted: 0 },
      order: { end_date: 'ASC' },
    });
  }
}
