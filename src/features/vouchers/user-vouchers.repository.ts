import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { USER_VOUCHER_STATUS } from '@/shared/constants/app.constant';
import { UserVoucher } from './entities/user-voucher.entity';
import { UserVouchersRepositoryInterface } from './interfaces/user-vouchers.repository.interface';

@Injectable()
export class UserVouchersRepository
  extends BaseRepositoryAbstract<UserVoucher>
  implements UserVouchersRepositoryInterface
{
  constructor(
    @InjectRepository(UserVoucher)
    private readonly user_vouchers_repo: Repository<UserVoucher>,
  ) {
    super(user_vouchers_repo);
  }

  async findByUserAndVoucher(
    userId: number,
    voucherId: number,
  ): Promise<UserVoucher | null> {
    return this.user_vouchers_repo.findOne({
      where: { user_id: userId, voucher_id: voucherId, is_deleted: 0 },
    });
  }

  async findByUserWithVouchers(userId: number): Promise<UserVoucher[]> {
    return this.user_vouchers_repo.find({
      where: { user_id: userId, is_deleted: 0 },
      relations: ['voucher'],
      order: { collected_at: 'DESC' },
    });
  }

  async findCollectedByUserWithVouchers(
    userId: number,
  ): Promise<UserVoucher[]> {
    return this.user_vouchers_repo.find({
      where: {
        user_id: userId,
        status: USER_VOUCHER_STATUS.COLLECTED,
        is_deleted: 0,
      },
      relations: ['voucher'],
    });
  }

  async refundByOrderId(orderId: number): Promise<void> {
    await this.user_vouchers_repo.update({ order_id: orderId }, {
      status: USER_VOUCHER_STATUS.COLLECTED,
      used_at: undefined,
      order_id: undefined,
    } as any);
  }

  async expireCollectedByVoucherIds(voucherIds: number[]): Promise<void> {
    if (!voucherIds.length) return;
    await this.user_vouchers_repo
      .createQueryBuilder()
      .update()
      .set({ status: USER_VOUCHER_STATUS.EXPIRED })
      .where('voucher_id IN (:...ids)', { ids: voucherIds })
      .andWhere('status = :status', { status: USER_VOUCHER_STATUS.COLLECTED })
      .execute();
  }
}
