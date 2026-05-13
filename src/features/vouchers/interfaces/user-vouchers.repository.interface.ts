import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { UserVoucher } from '../entities/user-voucher.entity';

export interface UserVouchersRepositoryInterface extends BaseRepositoryInterface<UserVoucher> {
  findByUserAndVoucher(
    userId: number,
    voucherId: number,
  ): Promise<UserVoucher | null>;
  findByUserWithVouchers(userId: number): Promise<UserVoucher[]>;
  findCollectedByUserWithVouchers(userId: number): Promise<UserVoucher[]>;
  refundByOrderId(orderId: number): Promise<void>;
  expireCollectedByVoucherIds(voucherIds: number[]): Promise<void>;
}
