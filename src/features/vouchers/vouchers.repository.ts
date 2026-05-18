import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Voucher } from './entities/voucher.entity';
import { VouchersRepositoryInterface } from './interfaces/vouchers.repository.interface';
import { FilterVoucherDto } from './dto/filter-voucher.dto';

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

  async findAllWithFilters(
    filters: FilterVoucherDto,
  ): Promise<{ data: Voucher[]; total: number }> {
    const query = this.vouchers_repo
      .createQueryBuilder('v')
      .where('(v.is_deleted = 0 OR v.is_deleted IS NULL)');

    if (filters.keyword) {
      const keyword = `%${filters.keyword.trim().toLowerCase()}%`;
      query.andWhere(
        '(LOWER(v.code) LIKE :keyword OR LOWER(v.name) LIKE :keyword)',
        { keyword },
      );
    }

    if (filters.type) {
      query.andWhere('v.type = :type', { type: filters.type });
    }

    if (filters.scope) {
      query.andWhere('v.scope = :scope', { scope: filters.scope });
    }

    if (filters.is_active !== undefined) {
      query.andWhere('v.is_active = :isActive', {
        isActive: filters.is_active ? 1 : 0,
      });
    }

    query.orderBy('v.id', 'DESC');

    query.skip(filters.skip).take(filters.limit);

    const [data, total] = await query.getManyAndCount();
    return { data, total };
  }
}
