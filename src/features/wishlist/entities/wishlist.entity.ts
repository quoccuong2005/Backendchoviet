import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { WishlistItem } from './wishlist-item.entity';

@Entity('Wishlist')
export class Wishlist extends BaseEntity {
  @Column()
  user_id: number;

  @Column({ length: 100, default: 'Danh sách yêu thích' })
  name: string;

  /** 1 = default wishlist, 0 = named sub-list */
  @Column({ type: 'tinyint', default: 0 })
  is_default: number;

  /** UUID token for share link. NULL = private */
  @Column({ type: 'varchar', length: 64, nullable: true, default: null })
  share_token: string | null;

  @OneToMany(() => WishlistItem, (item) => item.wishlist)
  items?: WishlistItem[];
}
