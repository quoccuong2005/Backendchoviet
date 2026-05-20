import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '@/features/users/entities/user.entity';

@Entity('user_notification_state')
export class UserNotificationState {
  @PrimaryColumn({ type: 'int' })
  user_id: number;

  @OneToOne(() => User, { eager: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'bigint', default: 0 })
  last_seen_id: number;

  @UpdateDateColumn()
  updated_at: Date;
}
