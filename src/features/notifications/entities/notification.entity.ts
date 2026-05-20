import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '@/features/users/entities/user.entity';
import type {
  NotificationAudience,
  NotificationType,
} from '@/shared/constants';

@Entity('notifications')
@Index('idx_audience_target', ['audience', 'target_user_id'])
@Index('idx_created', ['created_at'])
export class Notification {
  @PrimaryGeneratedColumn({ type: 'bigint' })
  id: number;

  @Column({
    type: 'enum',
    // Order khớp với migration SQL — value mới append ở cuối (instant ALTER)
    enum: ['ORDER_PLACED', 'VOUCHER_NEW', 'PRODUCT_NEW', 'ORDER_STATUS_CHANGED'],
  })
  type: NotificationType;

  @Column({
    type: 'enum',
    enum: ['USER', 'BROADCAST'],
  })
  audience: NotificationAudience;

  @Column({ type: 'int', nullable: true })
  target_user_id?: number;

  @ManyToOne(() => User, { nullable: true, eager: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'target_user_id' })
  target_user?: User;

  @Column({ length: 255 })
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'json', nullable: true })
  data?: Record<string, unknown>;

  @CreateDateColumn()
  created_at: Date;
}
