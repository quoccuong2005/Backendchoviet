import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { User } from '@/features/users/entities/user.entity';
import { Voucher } from '@/features/vouchers/entities/voucher.entity';
import type { OrderStatus } from '@/shared/constants/app.constant';
import { OrderItem } from './order-item.entity';

@Entity('Order')
export class Order extends BaseEntity {
  @Column()
  user_id: number;

  @ManyToOne(() => User, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ length: 30, default: 'pending_payment' })
  status: OrderStatus;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  shipping_fee: number;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  total_amount: number;

  // Address snapshot tại thời điểm checkout — không FK Address
  @Column({ length: 255 })
  recipient_name: string;

  @Column({ length: 20 })
  phone: string;

  @Column({ length: 100 })
  province: string;

  @Column({ length: 100 })
  district: string;

  @Column({ length: 100 })
  ward: string;

  @Column({ length: 255 })
  street: string;

  @Column({ length: 20, default: 'vnpay' })
  payment_method: string;

  // FK voucher đã áp dụng — NULL nếu không dùng voucher
  @Column({ nullable: true })
  voucher_id?: number;

  @ManyToOne(() => Voucher, { nullable: true, eager: false })
  @JoinColumn({ name: 'voucher_id' })
  voucher?: Voucher;

  // Số tiền giảm thực tế tại thời điểm đặt hàng (snapshot)
  // total_amount = subtotal + shipping_fee - discount_amount
  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  discount_amount: number;

  @Column({ length: 500, nullable: true })
  cancel_reason?: string;

  @Column({ length: 500, nullable: true })
  return_reason?: string;

  @Column({ type: 'datetime', nullable: true })
  paid_at?: Date;

  @Column({ type: 'datetime', nullable: true })
  delivered_at?: Date;

  @Column({ type: 'datetime', nullable: true })
  completed_at?: Date;

  @OneToMany(() => OrderItem, (item) => item.order, { cascade: true })
  items?: OrderItem[];
}
