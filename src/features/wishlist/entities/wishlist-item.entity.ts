import { Column, Entity, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { Wishlist } from './wishlist.entity';
import { Product } from '@/features/products/entities/product.entity';

@Unique(['wishlist_id', 'product_id'])
@Entity('WishlistItem')
export class WishlistItem extends BaseEntity {
  @Column()
  wishlist_id: number;

  @ManyToOne(() => Wishlist, (w) => w.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'wishlist_id' })
  wishlist?: Wishlist;

  @Column()
  product_id: number;

  @ManyToOne(() => Product, { onDelete: 'CASCADE', eager: false })
  @JoinColumn({ name: 'product_id' })
  product?: Product;

  /** Ghi chú cá nhân của user cho item này */
  @Column({ type: 'text', nullable: true, default: null })
  note: string | null;

  /** 1 = đang theo dõi giảm giá */
  @Column({ type: 'tinyint', default: 0 })
  price_alert: number;

  /** 1 = đang theo dõi có hàng lại */
  @Column({ type: 'tinyint', default: 0 })
  stock_alert: number;
}
