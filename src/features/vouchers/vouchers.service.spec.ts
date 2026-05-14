import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import { VouchersService } from './vouchers.service';
import {
  VOUCHER_TYPE,
  VOUCHER_SCOPE,
  USER_VOUCHER_STATUS,
} from '@/shared/constants/app.constant';
import { Voucher } from './entities/voucher.entity';
import { UserVoucher } from './entities/user-voucher.entity';

const mockVouchersRepo = {
  findOneById: jest.fn(),
  findPublicActive: jest.fn(),
  create: jest.fn(),
  findAll: jest.fn(),
  update: jest.fn(),
};

const mockUserVouchersRepo = {
  findByUserAndVoucher: jest.fn(),
  findByUserWithVouchers: jest.fn(),
  findCollectedByUserWithVouchers: jest.fn(),
  refundByOrderId: jest.fn(),
  expireCollectedByVoucherIds: jest.fn(),
};

const mockCacheService = {
  get: jest.fn(),
  set: jest.fn(),
  del: jest.fn(),
};

const mockDataSource = {
  transaction: jest.fn(),
  createQueryBuilder: jest.fn(),
};

describe('VouchersService', () => {
  let service: VouchersService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VouchersService,
        { provide: 'VouchersRepositoryInterface', useValue: mockVouchersRepo },
        {
          provide: 'UserVouchersRepositoryInterface',
          useValue: mockUserVouchersRepo,
        },
        { provide: 'CacheService', useValue: mockCacheService },
        {
          provide: getDataSourceToken(),
          useValue: mockDataSource,
        },
      ],
    })
      .overrideProvider('CacheService')
      .useValue(mockCacheService)
      .compile();
    service = module.get<VouchersService>(VouchersService);
  });

  // ── calculateDiscount ────────────────────────────────────────────────────

  describe('calculateDiscount', () => {
    it('tính đúng percent không có trần', () => {
      const voucher = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
      } as any;
      expect(service.calculateDiscount(voucher, 200000)).toBe(20000);
    });

    it('tính percent bị giới hạn bởi max_discount_amount', () => {
      const voucher = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 50,
        max_discount_amount: 30000,
      } as any;
      expect(service.calculateDiscount(voucher, 200000)).toBe(30000);
    });

    it('tính fixed không vượt subtotal', () => {
      const voucher = {
        type: VOUCHER_TYPE.FIXED,
        discount_value: 50000,
      } as any;
      expect(service.calculateDiscount(voucher, 30000)).toBe(30000);
    });

    it('tính fixed bình thường', () => {
      const voucher = {
        type: VOUCHER_TYPE.FIXED,
        discount_value: 50000,
      } as any;
      expect(service.calculateDiscount(voucher, 200000)).toBe(50000);
    });
  });

  // ── validateVoucherForOrder ──────────────────────────────────────────────

  describe('validateVoucherForOrder', () => {
    const baseVoucher: Partial<Voucher> = {
      id: 1,
      is_active: 1,
      end_date: new Date(Date.now() + 86400000), // tomorrow
      min_order_amount: 50000,
      scope: VOUCHER_SCOPE.ALL,
    };
    const baseUserVoucher: Partial<UserVoucher> = {
      status: USER_VOUCHER_STATUS.COLLECTED,
    };

    it('throw nếu voucher không tồn tại', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(null);
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher không còn hiệu lực');
    });

    it('throw nếu voucher is_active = 0', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue({
        ...baseVoucher,
        is_active: 0,
      });
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher không còn hiệu lực');
    });

    it('throw nếu voucher hết hạn', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue({
        ...baseVoucher,
        end_date: new Date(Date.now() - 1000),
      });
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher đã hết hạn');
    });

    it('throw nếu user chưa collect', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(baseVoucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(null);
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Bạn chưa thu thập voucher này');
    });

    it('throw nếu status = used', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(baseVoucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue({
        status: USER_VOUCHER_STATUS.USED,
      });
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher đã được sử dụng');
    });

    it('throw nếu status = expired', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(baseVoucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue({
        status: USER_VOUCHER_STATUS.EXPIRED,
      });
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher đã hết hạn');
    });

    it('throw nếu subtotal < min_order_amount', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(baseVoucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(
        baseUserVoucher,
      );
      await expect(
        service.validateVoucherForOrder(1, 1, 40000, []),
      ).rejects.toThrow('Đơn hàng chưa đạt giá trị tối thiểu');
    });

    it('throw nếu scope=category và order không có item thuộc danh mục', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue({
        ...baseVoucher,
        scope: VOUCHER_SCOPE.CATEGORY,
        category_id: 5,
      });
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(
        baseUserVoucher,
      );
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, [1, 2, 3]),
      ).rejects.toThrow(
        'Voucher không áp dụng cho sản phẩm trong đơn hàng này',
      );
    });

    it('trả về voucher khi hợp lệ scope=all', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(baseVoucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(
        baseUserVoucher,
      );
      const result = await service.validateVoucherForOrder(1, 1, 100000, []);
      expect(result).toEqual(baseVoucher);
    });

    it('trả về voucher khi hợp lệ scope=category', async () => {
      const voucher = {
        ...baseVoucher,
        scope: VOUCHER_SCOPE.CATEGORY,
        category_id: 5,
      };
      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(
        baseUserVoucher,
      );
      const result = await service.validateVoucherForOrder(
        1,
        1,
        100000,
        [5, 6],
      );
      expect(result).toEqual(voucher);
    });
  });

  // ── collectVoucher ──────────────────────────────────────────────────────

  describe('collectVoucher', () => {
    it('throw nếu voucher không tồn tại', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(null);
      await expect(service.collectVoucher(1, 99)).rejects.toThrow(
        'Voucher không còn hiệu lực',
      );
    });

    it('throw nếu user đã collect rồi', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue({
        is_active: 1,
        start_date: new Date(Date.now() - 1000),
        end_date: new Date(Date.now() + 86400000),
      });
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue({ id: 1 });
      await expect(service.collectVoucher(1, 1)).rejects.toThrow(
        'Bạn đã thu thập voucher này rồi',
      );
    });
  });
});
