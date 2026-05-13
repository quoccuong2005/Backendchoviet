import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Voucher } from '../entities/voucher.entity';

export interface VouchersRepositoryInterface extends BaseRepositoryInterface<Voucher> {
  findPublicActive(): Promise<Voucher[]>;
}
