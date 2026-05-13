import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { USER_VOUCHER_STATUS } from '@/shared/constants/app.constant';
import { UserVoucher } from '@/features/vouchers/entities/user-voucher.entity';
import { Voucher } from '@/features/vouchers/entities/voucher.entity';

@Injectable()
export class VoucherExpiryCron {
  private readonly logger = new Logger(VoucherExpiryCron.name);

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  // Chạy 00:00 mỗi ngày — đánh dấu expired cho user_vouchers hết hạn
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleVoucherExpiry(): Promise<void> {
    const now = new Date();
    this.logger.log(`[VoucherExpiry] Running at ${now.toISOString()}`);

    const result = await this.dataSource
      .createQueryBuilder()
      .update(UserVoucher)
      .set({ status: USER_VOUCHER_STATUS.EXPIRED })
      .where(
        `voucher_id IN (
          SELECT id FROM \`Voucher\`
          WHERE end_date < :now AND is_deleted = 0
        )`,
        { now },
      )
      .andWhere('status = :status', { status: USER_VOUCHER_STATUS.COLLECTED })
      .execute();

    this.logger.log(
      `[VoucherExpiry] Expired ${result.affected ?? 0} user_vouchers`,
    );
  }
}
