import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import type { UserVoucherStatus } from '@/shared/constants/app.constant';
import { User } from '@/features/users/entities/user.entity';
import { Voucher } from './voucher.entity';

@Entity('user_vouchers')
export class UserVoucher extends BaseEntity {
  // FK → User — xóa user thì xóa theo
  @Column()
  user_id: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  // FK → Voucher — xóa voucher thì xóa theo
  @Column()
  voucher_id: number;

  @ManyToOne(() => Voucher, { onDelete: 'CASCADE', eager: false })
  @JoinColumn({ name: 'voucher_id' })
  voucher?: Voucher;

  // Trạng thái: collected / used / expired
  @Column({ length: 20 })
  status: UserVoucherStatus;

  // Thời điểm user thu thập voucher
  @Column({ type: 'datetime' })
  collected_at: Date;

  // Thời điểm áp dụng vào đơn hàng — NULL khi chưa dùng
  @Column({ type: 'datetime', nullable: true })
  used_at?: Date;

  // Đơn hàng đã dùng voucher này — NULL khi chưa dùng
  @Column({ nullable: true })
  order_id?: number;
}
