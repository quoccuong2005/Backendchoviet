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

  // ── collectVoucher ──────────────────────────────────────────────────────

  /**
   * Collect voucher với transaction và pessimistic lock.
   * Throw nếu voucher không tồn tại, hết hạn, đã full, hoặc user đã collect.
   */
  async collectVoucher(userId: number, voucherId: number): Promise<void> {
    const voucher = await this.vouchersRepository.findOneById(voucherId);
    if (!voucher || !voucher.is_active) {
      throw new BadRequestException('Voucher không còn hiệu lực');
    }

    const now = new Date();
    if (voucher.start_date > now || voucher.end_date < now) {
      throw new BadRequestException('Voucher không trong thời gian áp dụng');
    }

    const existing = await this.userVouchersRepository.findByUserAndVoucher(userId, voucherId);
    if (existing) {
      throw new BadRequestException('Bạn đã thu thập voucher này rồi');
    }

    await this.dataSource.transaction(async (manager) => {
      // Khoá row để tránh race condition khi nhiều user collect cùng lúc
      const locked = await manager
        .createQueryBuilder(Voucher, 'v')
        .setLock('pessimistic_write')
        .where('v.id = :id', { id: voucherId })
        .getOne();

      if (!locked || locked.collected_count >= locked.quantity) {
        throw new BadRequestException('Voucher đã hết lượt thu thập');
      }

      const newCount = locked.collected_count + 1;

      await manager.save(UserVoucher, {
        user_id: userId,
        voucher_id: voucherId,
        status: USER_VOUCHER_STATUS.COLLECTED,
        collected_at: new Date(),
      });

      await manager.update(Voucher, voucherId, { collected_count: newCount });

      // Cập nhật cache remaining ngay sau transaction
      const remaining = locked.quantity - newCount;
      await this.cacheService.set(
        REDIS_KEYS.VOUCHER_REMAINING(voucherId),
        String(remaining),
        REDIS_TTL.VOUCHER_REMAINING,
      );
    });
  }

  // ── getPublicVouchers ───────────────────────────────────────────────────

  /**
   * Danh sách voucher public cho trang collect.
   * Response kèm: remaining (slot còn lại), is_collected, is_full.
   */
  async getPublicVouchers(userId?: number): Promise<
    (Voucher & { remaining: number; is_collected: boolean; is_full: boolean })[]
  > {
    const vouchers = await this.vouchersRepository.findPublicActive();
    const now = new Date();
    const active = vouchers.filter(
      (v) => v.start_date <= now && v.end_date >= now,
    );

    // Lấy remaining từ Redis (cache-aside)
    const withRemaining = await Promise.all(
      active.map(async (v) => {
        let remaining: number;
        const cached = await this.cacheService.get(REDIS_KEYS.VOUCHER_REMAINING(v.id));
        if (cached !== null) {
          remaining = parseInt(cached, 10);
        } else {
          remaining = v.quantity - v.collected_count;
          await this.cacheService.set(
            REDIS_KEYS.VOUCHER_REMAINING(v.id),
            String(remaining),
            REDIS_TTL.VOUCHER_REMAINING,
          );
        }

        let is_collected = false;
        if (userId) {
          const uv = await this.userVouchersRepository.findByUserAndVoucher(userId, v.id);
          is_collected = !!uv;
        }

        return { ...v, remaining, is_collected, is_full: remaining <= 0 };
      }),
    );

    return withRemaining;
  }

  // ── getMyVouchers ──────────────────────────────────────────────────────

  /**
   * Kho voucher của user — tất cả status.
   * Response kèm: days_left, is_expired.
   */
  async getMyVouchers(userId: number): Promise<
    (UserVoucher & { days_left: number; is_expired: boolean })[]
  > {
    const userVouchers = await this.userVouchersRepository.findByUserWithVouchers(userId);
    const now = new Date();

    return userVouchers.map((uv) => {
      const end = uv.voucher?.end_date ?? now;
      const msLeft = end.getTime() - now.getTime();
      const days_left = Math.max(0, Math.ceil(msLeft / (1000 * 60 * 60 * 24)));
      const is_expired = end < now || uv.status === USER_VOUCHER_STATUS.EXPIRED;
      return { ...uv, days_left, is_expired };
    });
  }
}
