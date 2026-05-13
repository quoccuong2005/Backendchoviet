import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { WishlistItem } from './entities/wishlist-item.entity';
import { WishlistItemsRepositoryInterface } from './interfaces/wishlist-items.repository.interface';

@Injectable()
export class WishlistItemsRepository
  extends BaseRepositoryAbstract<WishlistItem>
  implements WishlistItemsRepositoryInterface
{
  constructor(
    @InjectRepository(WishlistItem)
    private readonly itemRepo: Repository<WishlistItem>,
  ) {
    super(itemRepo);
  }

  async findByWishlistIdAndProductId(
    wishlistId: number,
    productId: number,
    withDeleted: boolean = false,
  ): Promise<WishlistItem | null> {
    const where: any = { wishlist_id: wishlistId, product_id: productId };
    if (!withDeleted) {
      where.is_deleted = 0;
    }
    return this.itemRepo.findOne({
      where,
      withDeleted, // Bỏ qua filter DeleteDateColumn của TypeORM nếu có
    });
  }

  async findItemsWithProducts(
    wishlistId: number,
    options?: { skip?: number; take?: number; order?: object },
  ): Promise<{ items: WishlistItem[]; count: number }> {
    const [items, count] = await this.itemRepo.findAndCount({
      where: { wishlist_id: wishlistId, is_deleted: 0 },
      relations: ['product', 'product.product_line'],
      order: (options?.order as any) ?? { created_at: 'DESC' },
      skip: options?.skip,
      take: options?.take,
    });
    return { items, count };
  }
}
