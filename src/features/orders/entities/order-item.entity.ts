import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { Product } from '@/features/products/entities/product.entity';
import { Order } from './order.entity';

@Entity('OrderItem')
export class OrderItem extends BaseEntity {
  @Column()
  order_id: number;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'order_id' })
  order?: Order;

  @Column({ type: 'int', nullable: true, default: null })
  product_id: number | null;

  @ManyToOne(() => Product, {
    onDelete: 'SET NULL',
    nullable: true,
    eager: false,
  })
  @JoinColumn({ name: 'product_id' })
  product?: Product;

  // Snapshot tại thời điểm checkout
  @Column({ length: 255 })
  product_name: string;

  @Column({ length: 100 })
  sku: string;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  unit_price: number;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  subtotal: number;
}
