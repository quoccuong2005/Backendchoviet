import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import type { VoucherScope } from '@/shared/constants/app.constant';
import { Category } from '@/features/products/entities/category.entity';

@Entity('vouchers')
export class Voucher extends BaseEntity {
  // Mã hiển thị cho user: VD "SALE10"
  @Column({ length: 50, unique: true })
  code: string;

  // Tên mô tả: "Giảm 10% đơn từ 50k"
  @Column({ length: 255 })
  name: string;

  // Loại giảm: percent hoặc fixed (dùng VOUCHER_TYPE constant)
  @Column({ length: 20 })
  type: string;

  // Phạm vi áp dụng: toàn đơn (all) hoặc theo danh mục (category)
  @Column({ length: 20 })
  scope: VoucherScope;

  // FK danh mục — NULL nếu scope = 'all'
  @Column({ nullable: true })
  category_id?: number;

  @ManyToOne(() => Category, { nullable: true, eager: false })
  @JoinColumn({ name: 'category_id' })
  category?: Category;

  // Giá trị giảm: 10 (%) hoặc 50000 (VND fixed)
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  discount_value: number;

  // Giá trị đơn hàng tối thiểu để áp dụng voucher
  @Column({ type: 'decimal', precision: 15, scale: 2 })
  min_order_amount: number;

  // Trần giảm tối đa — NULL = không giới hạn (chỉ dùng cho type=percent)
  @Column({ type: 'decimal', precision: 15, scale: 2, nullable: true })
  max_discount_amount?: number;

  // Tổng số lượt collect cho phép toàn hệ thống
  @Column()
  quantity: number;

  // Số lượt đã được thu thập — tăng mỗi khi user collect
  @Column({ default: 0 })
  collected_count: number;

  // Ngày bắt đầu hiển thị và có hiệu lực
  @Column({ type: 'datetime' })
  start_date: Date;

  // Ngày hết hạn — cron job dùng field này để expire user_vouchers
  @Column({ type: 'datetime' })
  end_date: Date;

  // Admin bật/tắt thủ công
  @Column({ type: 'tinyint', default: 1 })
  is_active: number;
}
