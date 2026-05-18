import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Voucher } from '../entities/voucher.entity';
import { FilterVoucherDto } from '../dto/filter-voucher.dto';

export interface VouchersRepositoryInterface extends BaseRepositoryInterface<Voucher> {
  findPublicActive(): Promise<Voucher[]>;
  findAllWithFilters(
    filters: FilterVoucherDto,
  ): Promise<{ data: Voucher[]; total: number }>;
}
