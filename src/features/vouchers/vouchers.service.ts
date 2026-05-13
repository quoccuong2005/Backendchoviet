import {
  BadRequestException,
  Inject,
  Injectable,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import {
  USER_VOUCHER_STATUS,
  VOUCHER_SCOPE,
  VOUCHER_TYPE,
} from '@/shared/constants/app.constant';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';
import { CacheService } from '@/core/cache/cache.service';
import { Voucher } from './entities/voucher.entity';
import { UserVoucher } from './entities/user-voucher.entity';
import type { VouchersRepositoryInterface } from './interfaces/vouchers.repository.interface';
import type { UserVouchersRepositoryInterface } from './interfaces/user-vouchers.repository.interface';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { UpdateVoucherDto } from './dto/update-voucher.dto';

@Injectable()
export class VouchersService extends BaseServiceAbstract<Voucher> {
  constructor(
    @Inject('VouchersRepositoryInterface')
    private readonly vouchersRepository: VouchersRepositoryInterface,
    @Inject('UserVouchersRepositoryInterface')
    private readonly userVouchersRepository: UserVouchersRepositoryInterface,
    @Inject('CacheService')
    private readonly cacheService: CacheService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    super(vouchersRepository);
  }

  // ── Pure helpers ────────────────────────────────────────────────────────

  /**
   * Tính số tiền giảm dựa trên loại voucher và subtotal.
   * Không ghi DB — dùng cho cả preview và createOrder.
   */
  calculateDiscount(voucher: Voucher, subtotal: number): number {
    if (voucher.type === VOUCHER_TYPE.PERCENT) {
      const raw = (Number(subtotal) * Number(voucher.discount_value)) / 100;
      return voucher.max_discount_amount
        ? Math.min(raw, Number(voucher.max_discount_amount))
        : raw;
    }
    // fixed: không giảm âm
    return Math.min(Number(voucher.discount_value), Number(subtotal));
  }

  /**
   * Validate voucher trước khi apply hoặc tạo đơn.
   * Throw BadRequestException với message cụ thể cho từng case lỗi.
   */
  async validateVoucherForOrder(
    voucherId: number,
    userId: number,
    subtotal: number,
    categoryIds: number[],
  ): Promise<Voucher> {
    const voucher = await this.vouchersRepository.findOneById(voucherId);
    if (!voucher || !voucher.is_active) {
      throw new BadRequestException('Voucher không còn hiệu lực');
    }

    if (voucher.end_date < new Date()) {
      throw new BadRequestException('Voucher đã hết hạn');
    }

    const userVoucher = await this.userVouchersRepository.findByUserAndVoucher(
      userId,
      voucherId,
    );
    if (!userVoucher) {
      throw new BadRequestException('Bạn chưa thu thập voucher này');
    }
    if (userVoucher.status === USER_VOUCHER_STATUS.USED) {
      throw new BadRequestException('Voucher đã được sử dụng');
    }
    if (userVoucher.status === USER_VOUCHER_STATUS.EXPIRED) {
      throw new BadRequestException('Voucher đã hết hạn');
    }

    if (Number(subtotal) < Number(voucher.min_order_amount)) {
      throw new BadRequestException(
        `Đơn hàng chưa đạt giá trị tối thiểu ${voucher.min_order_amount}đ để dùng voucher này`,
      );
    }

    if (
      voucher.scope === VOUCHER_SCOPE.CATEGORY &&
      !categoryIds.includes(voucher.category_id!)
    ) {
      throw new BadRequestException(
        'Voucher không áp dụng cho sản phẩm trong đơn hàng này',
      );
    }

    return voucher;
  }
}
