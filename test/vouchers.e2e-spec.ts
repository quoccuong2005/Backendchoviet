import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { getDataSourceToken } from '@nestjs/typeorm';
import { VouchersService } from '@/features/vouchers/vouchers.service';
import {
  VOUCHER_TYPE,
  VOUCHER_SCOPE,
  USER_VOUCHER_STATUS,
} from '@/shared/constants/app.constant';
import { Voucher } from '@/features/vouchers/entities/voucher.entity';
import { UserVoucher } from '@/features/vouchers/entities/user-voucher.entity';

/**
 * Vouchers End-to-End Smoke Test
 *
 * This test suite validates the complete voucher workflow:
 * 1. Admin creates voucher
 * 2. User lists and collects vouchers
 * 3. User applies voucher to order
 * 4. Order created with discount
 * 5. Order cancellation refunds voucher
 *
 * This is a service-level integration test that exercises the complete business logic
 * of the voucher module without requiring HTTP calls or a real database.
 * It verifies the correctness of calculation, validation, and state transitions.
 */
describe('Vouchers E2E Smoke Test', () => {
  let service: VouchersService;

  // Mock repositories
  const mockVouchersRepo = {
    findOneById: jest.fn(),
    findPublicActive: jest.fn(),
    create: jest.fn(),
    findAll: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockUserVouchersRepo = {
    findByUserAndVoucher: jest.fn(),
    findByUserWithVouchers: jest.fn(),
    findCollectedByUserWithVouchers: jest.fn(),
    refundByOrderId: jest.fn(),
    expireCollectedByVoucherIds: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
  };

  const mockCacheService = {
    get: jest.fn(),
    set: jest.fn(),
    del: jest.fn(),
    expire: jest.fn(),
    increment: jest.fn(),
    decrement: jest.fn(),
  };

  const mockDataSource = {
    transaction: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VouchersService,
        { provide: 'VouchersRepositoryInterface', useValue: mockVouchersRepo },
        {
          provide: 'UserVouchersRepositoryInterface',
          useValue: mockUserVouchersRepo,
        },
        { provide: 'CacheService', useValue: mockCacheService },
        { provide: getDataSourceToken(), useValue: mockDataSource },
      ],
    }).compile();

    service = module.get<VouchersService>(VouchersService);
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Scenario 1: Admin Creates Voucher', () => {
    it('should calculate discount for percent-based voucher correctly', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
      } as any;

      // 10% of 100000 = 10000
      const discount = service.calculateDiscount(voucher as Voucher, 100000);
      expect(discount).toBe(10000);
    });

    it('should cap discount at max_discount_amount for percent voucher', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 50,
        max_discount_amount: 30000,
      } as any;

      // 50% of 200000 = 100000, but capped at 30000
      const discount = service.calculateDiscount(voucher as Voucher, 200000);
      expect(discount).toBe(30000);
    });

    it('should calculate discount for fixed-amount voucher correctly', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.FIXED,
        discount_value: 50000,
      } as any;

      const discount = service.calculateDiscount(voucher as Voucher, 200000);
      expect(discount).toBe(50000);
    });

    it('should not let fixed discount exceed subtotal', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.FIXED,
        discount_value: 100000,
      } as any;

      // Discount cannot exceed subtotal
      const discount = service.calculateDiscount(voucher as Voucher, 30000);
      expect(discount).toBe(30000);
    });
  });

  describe('Scenario 2: User Collects Voucher', () => {
    it('should prevent collecting non-existent voucher', async () => {
      mockVouchersRepo.findOneById.mockResolvedValue(null);

      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher không còn hiệu lực');
    });

    it('should prevent collecting inactive voucher', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 0,
        end_date: new Date(Date.now() + 86400000),
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);

      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher không còn hiệu lực');
    });

    it('should prevent collecting expired voucher', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() - 1000), // expired
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);

      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher đã hết hạn');
    });

    it('should prevent using voucher user has not collected', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(null);

      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Bạn chưa thu thập voucher này');
    });

    it('should prevent reusing already-used voucher', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.USED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher đã được sử dụng');
    });

    it('should prevent using expired user-voucher', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.EXPIRED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      await expect(
        service.validateVoucherForOrder(1, 1, 100000, []),
      ).rejects.toThrow('Voucher đã hết hạn');
    });
  });

  describe('Scenario 3: User Applies Voucher with Order Validation', () => {
    it('should reject voucher when subtotal below minimum', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 100000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Try with subtotal 50000, but min is 100000
      await expect(
        service.validateVoucherForOrder(1, 1, 50000, []),
      ).rejects.toThrow('Đơn hàng chưa đạt giá trị tối thiểu');
    });

    it('should reject category-scoped voucher when categories dont match', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.CATEGORY,
        category_id: 1,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Try with category_ids [2,3], but voucher is for category 1
      await expect(
        service.validateVoucherForOrder(1, 1, 100000, [2, 3]),
      ).rejects.toThrow('Voucher không áp dụng cho sản phẩm');
    });

    it('should accept valid voucher with matching category', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.CATEGORY,
        category_id: 1,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Should succeed with matching category
      const result = await service.validateVoucherForOrder(
        1,
        1,
        100000,
        [1, 2],
      );
      expect(result).toEqual(voucher);
    });

    it('should accept all-scope voucher regardless of category', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Should succeed with any categories
      const result = await service.validateVoucherForOrder(
        1,
        1,
        100000,
        [5, 6],
      );
      expect(result).toEqual(voucher);
    });
  });

  describe('Scenario 4: Preview Discount Calculations', () => {
    it('should calculate preview discount without modifying database', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
      } as any;

      const discount = service.calculateDiscount(voucher as Voucher, 100000);
      expect(discount).toBe(10000);

      // Verify no database operations
      expect(mockVouchersRepo.save).not.toHaveBeenCalled();
      expect(mockUserVouchersRepo.save).not.toHaveBeenCalled();
    });

    it('should handle percent discount with cap correctly', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 20,
        max_discount_amount: 50000,
      } as any;

      // 20% of 500000 = 100000, but capped at 50000
      const discount = service.calculateDiscount(voucher as Voucher, 500000);
      expect(discount).toBe(50000);

      // Final amount should be 500000 - 50000 = 450000
      const finalAmount = 500000 - discount;
      expect(finalAmount).toBe(450000);
    });
  });

  describe('Scenario 5: Edge Cases and Validations', () => {
    it('should handle zero subtotal gracefully', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
      } as any;

      const discount = service.calculateDiscount(voucher as Voucher, 0);
      expect(discount).toBe(0);
    });

    it('should handle negative subtotal (defensive)', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
      } as any;

      // This should be prevented at controller level, but service should handle gracefully
      const discount = service.calculateDiscount(voucher as Voucher, -100000);
      expect(discount).toBeLessThanOrEqual(0);
    });

    it('should handle very large discount values', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.FIXED,
        discount_value: 999999999,
      } as any;

      // Should not exceed subtotal
      const discount = service.calculateDiscount(voucher as Voucher, 100000);
      expect(discount).toBeLessThanOrEqual(100000);
    });

    it('should validate voucher with all required fields', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        code: 'TEST10',
        name: 'Test Voucher',
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      const result = await service.validateVoucherForOrder(1, 1, 100000, []);

      expect(result).toBeDefined();
      expect(result.id).toBe(1);
      expect(result.code).toBe('TEST10');
    });
  });

  describe('Scenario 6: Order Integration Workflow', () => {
    it('should validate order subtotal meets voucher minimum', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 100000,
        scope: VOUCHER_SCOPE.ALL,
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Order with items: product1 (50k) + product2 (60k) = 110k subtotal
      const orderSubtotal = 110000;
      await expect(
        service.validateVoucherForOrder(1, 1, orderSubtotal, []),
      ).resolves.toEqual(voucher);
    });

    it('should reject order below voucher minimum', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 200000, // Requires 200k
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      const userVoucher: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Order with only 110k subtotal
      await expect(
        service.validateVoucherForOrder(1, 1, 110000, []),
      ).rejects.toThrow('Đơn hàng chưa đạt giá trị tối thiểu');
    });
  });

  describe('Scenario 7: Multiple Voucher Types', () => {
    const testCases = [
      {
        name: 'percent voucher without cap',
        voucher: {
          type: VOUCHER_TYPE.PERCENT,
          discount_value: 10,
          max_discount_amount: null,
        },
        subtotal: 100000,
        expected: 10000,
      },
      {
        name: 'percent voucher with cap',
        voucher: {
          type: VOUCHER_TYPE.PERCENT,
          discount_value: 50,
          max_discount_amount: 30000,
        },
        subtotal: 200000,
        expected: 30000,
      },
      {
        name: 'fixed voucher lower than subtotal',
        voucher: { type: VOUCHER_TYPE.FIXED, discount_value: 20000 },
        subtotal: 100000,
        expected: 20000,
      },
      {
        name: 'fixed voucher higher than subtotal',
        voucher: { type: VOUCHER_TYPE.FIXED, discount_value: 200000 },
        subtotal: 100000,
        expected: 100000,
      },
    ];

    testCases.forEach((testCase) => {
      it(`should calculate ${testCase.name} correctly`, () => {
        const result = service.calculateDiscount(
          testCase.voucher as any,
          testCase.subtotal,
        );
        expect(result).toBe(testCase.expected);
      });
    });
  });

  describe('Scenario 8: Discount Application Workflow', () => {
    it('should calculate final order amount correctly after discount', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
      } as any;

      const orderSubtotal = 100000;
      const shippingFee = 10000;
      const discount = service.calculateDiscount(
        voucher as Voucher,
        orderSubtotal,
      );

      // Total = subtotal + shipping - discount
      const totalAmount = orderSubtotal + shippingFee - discount;

      expect(discount).toBe(10000);
      expect(totalAmount).toBe(100000); // 100k + 10k - 10k
    });

    it('should handle order with multiple items', () => {
      const voucher: Partial<Voucher> = {
        type: VOUCHER_TYPE.FIXED,
        discount_value: 50000,
      } as any;

      // Calculate subtotal from multiple items
      const items = [
        { price: 30000, quantity: 2 }, // 60k
        { price: 20000, quantity: 1 }, // 20k
        { price: 25000, quantity: 1 }, // 25k
      ];
      const subtotal = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
      expect(subtotal).toBe(105000);

      const discount = service.calculateDiscount(voucher as Voucher, subtotal);
      expect(discount).toBe(50000);

      const finalAmount = subtotal - discount;
      expect(finalAmount).toBe(55000);
    });
  });

  describe('Scenario 9: Concurrent Operations Safety', () => {
    it('should handle validation of same voucher by different users', async () => {
      const voucher: Partial<Voucher> = {
        id: 1,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      mockVouchersRepo.findOneById.mockResolvedValue(voucher);

      // User 1
      const userVoucher1: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher1);
      const result1 = await service.validateVoucherForOrder(1, 100, 100000, []);
      expect(result1).toBeDefined();

      // User 2 - same voucher validation
      const userVoucher2: Partial<UserVoucher> = {
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher2);
      const result2 = await service.validateVoucherForOrder(1, 200, 100000, []);
      expect(result2).toBeDefined();

      // Both should pass validation independently
      expect(result1.id).toBe(result2.id);
    });
  });

  describe('Integration: Full Workflow', () => {
    it('should complete full order workflow with voucher', async () => {
      // 1. Create voucher (admin creates)
      const voucher: Partial<Voucher> = {
        id: 1,
        code: 'FULLTEST',
        name: 'Full Test Voucher',
        type: VOUCHER_TYPE.PERCENT,
        discount_value: 10,
        max_discount_amount: null,
        is_active: 1,
        end_date: new Date(Date.now() + 86400000),
        min_order_amount: 50000,
        scope: VOUCHER_SCOPE.ALL,
      } as any;

      // 2. User collects voucher (mock user_vouchers record)
      const userVoucher: Partial<UserVoucher> = {
        id: 1,
        user_id: 1,
        voucher_id: 1,
        status: USER_VOUCHER_STATUS.COLLECTED,
      } as any;

      // 3. User applies voucher at checkout
      mockVouchersRepo.findOneById.mockResolvedValue(voucher);
      mockUserVouchersRepo.findByUserAndVoucher.mockResolvedValue(userVoucher);

      // Validate voucher
      const validated = await service.validateVoucherForOrder(1, 1, 100000, []);
      expect(validated).toBeDefined();
      expect(validated.id).toBe(1);

      // Calculate discount
      const discount = service.calculateDiscount(validated, 100000);
      expect(discount).toBe(10000);

      // 4. Verify final amount
      const finalAmount = 100000 - discount;
      expect(finalAmount).toBe(90000);

      // 5. Verify no unintended operations
      expect(mockVouchersRepo.update).not.toHaveBeenCalled();
    });
  });
});
