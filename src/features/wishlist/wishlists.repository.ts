import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Wishlist } from './entities/wishlist.entity';
import { WishlistsRepositoryInterface } from './interfaces/wishlists.repository.interface';

@Injectable()
export class WishlistsRepository
  extends BaseRepositoryAbstract<Wishlist>
  implements WishlistsRepositoryInterface
{
  constructor(
    @InjectRepository(Wishlist)
    private readonly wishlistRepo: Repository<Wishlist>,
  ) {
    super(wishlistRepo);
  }

  async findDefaultByUserId(userId: number): Promise<Wishlist | null> {
    return this.wishlistRepo.findOne({
      where: { user_id: userId, is_default: 1, is_deleted: 0 },
    });
  }

  async findAllByUserId(userId: number): Promise<Wishlist[]> {
    return this.wishlistRepo.find({
      where: { user_id: userId, is_deleted: 0 },
      order: { is_default: 'DESC', created_at: 'ASC' },
    });
  }

  async findByShareToken(token: string): Promise<Wishlist | null> {
    return this.wishlistRepo.findOne({
      where: { share_token: token, is_deleted: 0 },
    });
  }
}
