import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { WishlistItem } from '../entities/wishlist-item.entity';

export interface WishlistItemsRepositoryInterface
  extends BaseRepositoryInterface<WishlistItem> {
  findByWishlistIdAndProductId(
    wishlistId: number,
    productId: number,
    withDeleted?: boolean,
  ): Promise<WishlistItem | null>;

  findItemsWithProducts(
    wishlistId: number,
    options?: { skip?: number; take?: number; order?: object },
  ): Promise<{ items: WishlistItem[]; count: number }>;
}
