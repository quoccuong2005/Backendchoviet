import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsService } from './notifications.service';
import { NotificationsRepository } from './notifications.repository';
import {
  NOTIFICATION_AUDIENCE,
  NOTIFICATION_TYPE,
} from '@/shared/constants';
import type { Notification } from './entities/notification.entity';

const mockRepo = {
  insert: jest.fn(),
  ensureState: jest.fn(),
  findByUser: jest.fn(),
  countUnread: jest.fn(),
  markAllRead: jest.fn(),
};

const baseNoti = (over: Partial<Notification> = {}): Notification =>
  ({
    id: 1,
    type: NOTIFICATION_TYPE.ORDER_PLACED,
    audience: NOTIFICATION_AUDIENCE.USER,
    target_user_id: 42,
    title: 'Đặt hàng thành công',
    message: 'Đơn #123',
    data: { orderId: 123 },
    created_at: new Date('2026-05-19T10:00:00Z'),
    ...over,
  }) as Notification;

describe('NotificationsService', () => {
  let service: NotificationsService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: NotificationsRepository, useValue: mockRepo },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  describe('createForUser', () => {
    it('insert noti với audience=USER và target_user_id từ payload', async () => {
      const inserted = baseNoti({ id: 99 });
      mockRepo.insert.mockResolvedValue(inserted);

      const result = await service.createForUser({
        type: NOTIFICATION_TYPE.ORDER_PLACED,
        target_user_id: 42,
        title: 'Đặt hàng thành công',
        message: 'Đơn #123',
        data: { orderId: 123 },
      });

      expect(mockRepo.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          audience: NOTIFICATION_AUDIENCE.USER,
          target_user_id: 42,
          type: NOTIFICATION_TYPE.ORDER_PLACED,
        }),
      );
      expect(result.id).toBe(99);
      expect(result.audience).toBe(NOTIFICATION_AUDIENCE.USER);
      expect(result.isNew).toBe(true); // noti vừa tạo luôn isNew=true
    });
  });

  describe('createBroadcast', () => {
    it('insert noti với audience=BROADCAST, không có target_user_id', async () => {
      const inserted = baseNoti({
        id: 100,
        audience: NOTIFICATION_AUDIENCE.BROADCAST,
        target_user_id: undefined,
        type: NOTIFICATION_TYPE.VOUCHER_NEW,
      });
      mockRepo.insert.mockResolvedValue(inserted);

      const result = await service.createBroadcast({
        type: NOTIFICATION_TYPE.VOUCHER_NEW,
        title: 'Voucher mới',
        message: 'GIAM50K',
        data: { voucherCode: 'GIAM50K' },
      });

      expect(mockRepo.insert).toHaveBeenCalledWith(
        expect.objectContaining({
          audience: NOTIFICATION_AUDIENCE.BROADCAST,
          type: NOTIFICATION_TYPE.VOUCHER_NEW,
        }),
      );
      // Service không truyền target_user_id cho broadcast
      expect(mockRepo.insert).toHaveBeenCalledWith(
        expect.not.objectContaining({ target_user_id: expect.any(Number) }),
      );
      expect(result.isNew).toBe(true);
    });
  });

  describe('getList', () => {
    it('map repo response sang DTO, preserve isNew flag', async () => {
      mockRepo.findByUser.mockResolvedValue([
        { ...baseNoti({ id: 10 }), isNew: true },
        { ...baseNoti({ id: 9 }), isNew: false },
      ]);

      const result = await service.getList(42, 20, 0);

      expect(mockRepo.findByUser).toHaveBeenCalledWith(42, 20, 0);
      expect(result).toHaveLength(2);
      expect(result[0].isNew).toBe(true);
      expect(result[1].isNew).toBe(false);
    });

    it('default limit=20, offset=0 khi không truyền', async () => {
      mockRepo.findByUser.mockResolvedValue([]);
      await service.getList(42);
      expect(mockRepo.findByUser).toHaveBeenCalledWith(42, 20, 0);
    });
  });

  describe('countUnread', () => {
    it('delegate sang repo', async () => {
      mockRepo.countUnread.mockResolvedValue(5);
      const result = await service.countUnread(42);
      expect(mockRepo.countUnread).toHaveBeenCalledWith(42);
      expect(result).toBe(5);
    });
  });

  describe('markAllRead', () => {
    it('delegate sang repo', async () => {
      mockRepo.markAllRead.mockResolvedValue(undefined);
      await service.markAllRead(42);
      expect(mockRepo.markAllRead).toHaveBeenCalledWith(42);
    });
  });

  describe('DTO mapping (toResponseDto)', () => {
    it('chuyển id từ string/number sang number (TypeORM BIGINT)', async () => {
      const inserted = baseNoti({ id: '99' as unknown as number });
      mockRepo.insert.mockResolvedValue(inserted);

      const result = await service.createForUser({
        type: NOTIFICATION_TYPE.ORDER_PLACED,
        target_user_id: 42,
        title: 't',
        message: 'm',
      });

      expect(typeof result.id).toBe('number');
      expect(result.id).toBe(99);
    });

    it('data null/undefined → trả về null trong DTO', async () => {
      const inserted = baseNoti({ data: undefined });
      mockRepo.insert.mockResolvedValue(inserted);

      const result = await service.createForUser({
        type: NOTIFICATION_TYPE.ORDER_PLACED,
        target_user_id: 42,
        title: 't',
        message: 'm',
      });

      expect(result.data).toBeNull();
    });
  });
});
