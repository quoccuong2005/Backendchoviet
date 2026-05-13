import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Wishlist } from '../entities/wishlist.entity';

export interface WishlistsRepositoryInterface
  extends BaseRepositoryInterface<Wishlist> {
  findDefaultByUserId(userId: number): Promise<Wishlist | null>;
  findAllByUserId(userId: number): Promise<Wishlist[]>;
  findByShareToken(token: string): Promise<Wishlist | null>;
}
