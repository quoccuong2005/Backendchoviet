import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Notification } from './entities/notification.entity';
import { UserNotificationState } from './entities/user-notification-state.entity';
import { CreateNotificationDto } from './dto/create-notification.dto';

/**
 * Note: KHÔNG extends BaseRepositoryAbstract<T> như các repo khác (wishlist,
 * products, orders, ...) vì:
 *   1. Notification entity không extends BaseEntity (không có cột is_deleted,
 *      không cần soft delete cho noti)
 *   2. Repo này có query đặc thù (CROSS JOIN state để compute isNew, atomic
 *      UPDATE last_seen_id) — BaseRepositoryAbstract không hỗ trợ
 *
 * Inject Repository<T> + DataSource trực tiếp, viết query thuần.
 */
@Injectable()
export class NotificationsRepository {
  constructor(
    @InjectRepository(Notification)
    private readonly notiRepo: Repository<Notification>,
    @InjectRepository(UserNotificationState)
    private readonly stateRepo: Repository<UserNotificationState>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Insert notification, trả về entity vừa tạo (kèm id auto-gen).
   * Listener gọi hàm này từ create-for-user / create-broadcast flow.
   */
  async insert(dto: CreateNotificationDto): Promise<Notification> {
    const entity = this.notiRepo.create({
      type: dto.type,
      audience: dto.audience,
      target_user_id: dto.target_user_id,
      title: dto.title,
      message: dto.message,
      data: dto.data,
    });
    return await this.notiRepo.save(entity);
  }

  /**
   * Lazy init state row nếu user đăng ký trước migration.
   * INSERT IGNORE đảm bảo idempotent.
   */
  async ensureState(userId: number): Promise<UserNotificationState> {
    await this.dataSource.query(
      'INSERT IGNORE INTO `user_notification_state` (`user_id`, `last_seen_id`) VALUES (?, 0)',
      [userId],
    );
    return (await this.stateRepo.findOne({ where: { user_id: userId } }))!;
  }

  /**
   * Lấy 20 noti gần nhất của user (broadcast + targeted), kèm cờ isNew.
   * Tránh OFFSET deep — BTL scale chấp nhận.
   */
  async findByUser(
    userId: number,
    limit: number,
    offset: number,
  ): Promise<Array<Notification & { isNew: boolean }>> {
    const state = await this.ensureState(userId);
    const lastSeenId = Number(state.last_seen_id);

    const rows = await this.notiRepo
      .createQueryBuilder('n')
      .where(
        "(n.audience = 'BROADCAST') OR (n.audience = 'USER' AND n.target_user_id = :uid)",
        { uid: userId },
      )
      .orderBy('n.created_at', 'DESC')
      .addOrderBy('n.id', 'DESC')
      .limit(limit)
      .offset(offset)
      .getMany();

    return rows.map((n) => ({ ...n, isNew: Number(n.id) > lastSeenId }));
  }

  /**
   * Đếm số noti chưa đọc (id > last_seen_id) của user.
   * Dùng raw query thay query builder vì TypeORM bind BIGINT parameter
   * không ổn định với so sánh `n.id > :lastSeen` → có lúc return wrong count.
   */
  async countUnread(userId: number): Promise<number> {
    const state = await this.ensureState(userId);
    const lastSeenId = Number(state.last_seen_id);

    const rows = await this.dataSource.query(
      `SELECT COUNT(*) AS cnt FROM \`notifications\` n
       WHERE n.id > ?
         AND (n.audience = 'BROADCAST' OR (n.audience = 'USER' AND n.target_user_id = ?))`,
      [lastSeenId, userId],
    );
    return Number(rows?.[0]?.cnt ?? 0);
  }

  /**
   * Set last_seen_id = MAX(id) hiện tại trong notifications.
   *
   * Atomic: SELECT MAX + UPDATE trong 1 SQL → tránh race condition khi
   * có noti mới insert giữa 2 lệnh (sẽ bị "mất" trong unread state).
   */
  async markAllRead(userId: number): Promise<void> {
    await this.ensureState(userId);
    await this.dataSource.query(
      'UPDATE `user_notification_state` SET `last_seen_id` = (SELECT COALESCE(MAX(`id`), 0) FROM `notifications`) WHERE `user_id` = ?',
      [userId],
    );
  }
}
