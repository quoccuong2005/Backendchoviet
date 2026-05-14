import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';
import type { WishlistsRepositoryInterface } from './interfaces/wishlists.repository.interface';
import type { WishlistItemsRepositoryInterface } from './interfaces/wishlist-items.repository.interface';
import type { ProductsRepositoryInterface } from '@/features/products/interfaces/products.repository.interface';
import { CartService } from '@/features/cart/cart.service';
import { Wishlist } from './entities/wishlist.entity';
import { WishlistItem } from './entities/wishlist-item.entity';
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { RenameWishlistDto } from './dto/rename-wishlist.dto';
import { ToggleWishlistItemDto } from './dto/toggle-wishlist-item.dto';
import { UpdateWishlistItemNoteDto } from './dto/update-wishlist-item-note.dto';
import { WishlistQueryDto, WishlistSortOption } from './dto/wishlist-query.dto';

// ─── Response shapes ──────────────────────────────────────────────────────────

export interface WishlistItemResponse {
  id: number;
  wishlist_id: number;
  product_id: number;
  note: string | null;
  price_alert: boolean;
  stock_alert: boolean;
  added_at: Date;
  product: {
    id: number;
    product_line_id: number;
    product_line_name: string;
    name: string;
    sku: string;
    price: number;
    image_url: string | null;
    stock: number;
    is_out_of_stock: boolean;
  };
}

export interface WishlistItemsResponse {
  items: WishlistItemResponse[];
  total: number;
  page: number;
  limit: number;
}

// ─── Sort helpers ─────────────────────────────────────────────────────────────

function resolveOrder(sort: WishlistSortOption): object {
  switch (sort) {
    case 'oldest':
      return { created_at: 'ASC' };
    case 'price_asc':
      return { product: { price: 'ASC' } };
    case 'price_desc':
      return { product: { price: 'DESC' } };
    case 'newest':
    default:
      return { created_at: 'DESC' };
  }
}

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable()
export class WishlistsService {
  constructor(
    @Inject('WishlistsRepositoryInterface')
    private readonly wishlistsRepo: WishlistsRepositoryInterface,

    @Inject('WishlistItemsRepositoryInterface')
    private readonly wishlistItemsRepo: WishlistItemsRepositoryInterface,

    @Inject('ProductsRepositoryInterface')
    private readonly productsRepo: ProductsRepositoryInterface,

    private readonly cacheService: CacheService,
    private readonly cartService: CartService,
  ) {}

  // ───────────────────────────────────────────────────────────────────────────
  // PRIVATE HELPERS
  // ───────────────────────────────────────────────────────────────────────────

  /**
   * Lấy default wishlist. Tạo mới nếu user chưa có.
   */
  private async getOrCreateDefault(userId: number): Promise<Wishlist> {
    let wishlist = await this.wishlistsRepo.findDefaultByUserId(userId);
    if (!wishlist) {
      wishlist = await this.wishlistsRepo.create({
        user_id: userId,
        name: 'Danh sách yêu thích',
        is_default: 1,
        share_token: null,
      });
    }
    return wishlist;
  }

  /**
   * Xác minh wishlist thuộc user.
   */
  private async verifyOwner(
    wishlistId: number,
    userId: number,
  ): Promise<Wishlist> {
    const wishlist = await this.wishlistsRepo.findOneById(wishlistId);
    if (!wishlist) throw new NotFoundException('Wishlist không tồn tại');
    if (wishlist.user_id !== userId)
      throw new ForbiddenException('Bạn không có quyền truy cập wishlist này');
    return wishlist;
  }

  /**
   * Xác minh wishlist-item thuộc user (qua wishlist).
   */
  private async verifyItemOwner(
    itemId: number,
    userId: number,
  ): Promise<WishlistItem> {
    const item = await this.wishlistItemsRepo.findOneById(itemId);
    if (!item) throw new NotFoundException('Item không tồn tại trong wishlist');
    await this.verifyOwner(item.wishlist_id, userId); // sẽ throw nếu không phải owner
    return item;
  }

  /**
   * Map WishlistItem → WishlistItemResponse.
   */
  private mapItem(item: WishlistItem): WishlistItemResponse {
    const product = item.product!;
    return {
      id: item.id,
      wishlist_id: item.wishlist_id,
      product_id: item.product_id,
      note: item.note,
      price_alert: item.price_alert === 1,
      stock_alert: item.stock_alert === 1,
      added_at: item.created_at,
      product: {
        id: product.id,
        product_line_id: product.product_line_id,
        product_line_name: product.product_line?.name || 'Sản phẩm',
        name: product.name,
        sku: product.sku,
        price: Number(product.price),
        image_url: product.image_url ?? null,
        stock: product.stock,
        is_out_of_stock: product.stock === 0,
      },
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 1: Lấy tất cả wishlist của user
  // GET /wishlist
  // ───────────────────────────────────────────────────────────────────────────

  async getMyWishlists(userId: number): Promise<Wishlist[]> {
    return this.wishlistsRepo.findAllByUserId(userId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 2: Toggle tim (thêm/xóa item khỏi wishlist)
  // POST /wishlist/items/toggle
  // ───────────────────────────────────────────────────────────────────────────

  async toggleWishlistItem(
    userId: number,
    dto: ToggleWishlistItemDto,
  ): Promise<{ action: 'added' | 'removed'; item_id?: number }> {
    // Xác định wishlist target
    let wishlist: Wishlist;
    if (dto.wishlist_id) {
      wishlist = await this.verifyOwner(dto.wishlist_id, userId);
    } else {
      wishlist = await this.getOrCreateDefault(userId);
    }

    // Kiểm tra sản phẩm tồn tại
    const product = await this.productsRepo.findOneById(dto.product_id);
    if (!product) {
      throw new NotFoundException(`Product #${dto.product_id} không tồn tại`);
    }

    // Kiểm tra item đã có trong wishlist chưa (bao gồm cả bị soft-delete)
    const existing = await this.wishlistItemsRepo.findByWishlistIdAndProductId(
      wishlist.id,
      dto.product_id,
      true, // withDeleted = true
    );

    if (existing) {
      if (existing.is_deleted === 1) {
        // Đã có nhưng bị xóa → khôi phục (toggle on)
        await this.wishlistItemsRepo.update(existing.id, {
          is_deleted: 0,
          deleted_at: null,
        } as any);
        return { action: 'added', item_id: existing.id };
      } else {
        // Đã có và đang active → xóa (toggle off)
        await this.wishlistItemsRepo.softDelete(existing.id);
        return { action: 'removed' };
      }
    } else {
      // Chưa có → thêm mới (toggle on)
      const item = await this.wishlistItemsRepo.create({
        wishlist_id: wishlist.id,
        product_id: dto.product_id,
        note: null,
        price_alert: 0,
        stock_alert: 0,
      });
      return { action: 'added', item_id: item.id };
    }
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 3: Lấy items của một wishlist (có phân trang + sắp xếp)
  // GET /wishlist/:id/items
  // ───────────────────────────────────────────────────────────────────────────

  async getWishlistItems(
    userId: number,
    wishlistId: number,
    query: WishlistQueryDto,
  ): Promise<WishlistItemsResponse> {
    await this.verifyOwner(wishlistId, userId);

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const order = resolveOrder(query.sort ?? 'newest');

    const { items, count } = await this.wishlistItemsRepo.findItemsWithProducts(
      wishlistId,
      { skip, take: limit, order },
    );

    return {
      items: items.map((i) => this.mapItem(i)),
      total: count,
      page,
      limit,
    };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 4: Chuyển item sang giỏ hàng
  // POST /wishlist/items/:id/move-to-cart
  // ───────────────────────────────────────────────────────────────────────────

  async moveToCart(userId: number, itemId: number): Promise<void> {
    const item = await this.verifyItemOwner(itemId, userId);

    // Thêm vào cart (CartService tự check stock)
    await this.cartService.addToCart(userId, {
      product_id: item.product_id,
      quantity: 1,
    });

    // Xóa khỏi wishlist
    await this.wishlistItemsRepo.softDelete(itemId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 5: Tạo wishlist phụ
  // POST /wishlist
  // ───────────────────────────────────────────────────────────────────────────

  async createWishlist(
    userId: number,
    dto: CreateWishlistDto,
  ): Promise<Wishlist> {
    return this.wishlistsRepo.create({
      user_id: userId,
      name: dto.name,
      is_default: 0,
      share_token: null,
    });
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 6: Đổi tên wishlist
  // PATCH /wishlist/:id/name
  // ───────────────────────────────────────────────────────────────────────────

  async renameWishlist(
    userId: number,
    wishlistId: number,
    dto: RenameWishlistDto,
  ): Promise<Wishlist> {
    const wishlist = await this.verifyOwner(wishlistId, userId);
    return this.wishlistsRepo.update(wishlist.id, { name: dto.name } as any);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 7: Xóa wishlist
  // DELETE /wishlist/:id
  // ───────────────────────────────────────────────────────────────────────────

  async deleteWishlist(userId: number, wishlistId: number): Promise<void> {
    const wishlist = await this.verifyOwner(wishlistId, userId);

    if (wishlist.is_default === 1) {
      throw new ForbiddenException(
        'Không thể xóa danh sách yêu thích mặc định',
      );
    }

    await this.wishlistsRepo.softDelete(wishlistId);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 8: Cập nhật ghi chú item
  // PATCH /wishlist/items/:id/note
  // ───────────────────────────────────────────────────────────────────────────

  async updateItemNote(
    userId: number,
    itemId: number,
    dto: UpdateWishlistItemNoteDto,
  ): Promise<WishlistItem> {
    const item = await this.verifyItemOwner(itemId, userId);
    return this.wishlistItemsRepo.update(item.id, {
      note: dto.note ?? null,
    } as any);
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 9: Bật/tắt thông báo giảm giá
  // PATCH /wishlist/items/:id/price-alert
  // ───────────────────────────────────────────────────────────────────────────

  async togglePriceAlert(
    userId: number,
    itemId: number,
  ): Promise<{ price_alert: boolean }> {
    const item = await this.verifyItemOwner(itemId, userId);
    const newValue = item.price_alert === 1 ? 0 : 1;
    await this.wishlistItemsRepo.update(item.id, {
      price_alert: newValue,
    } as any);
    return { price_alert: newValue === 1 };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 10: Bật/tắt thông báo có hàng lại
  // PATCH /wishlist/items/:id/stock-alert
  // ───────────────────────────────────────────────────────────────────────────

  async toggleStockAlert(
    userId: number,
    itemId: number,
  ): Promise<{ stock_alert: boolean }> {
    const item = await this.verifyItemOwner(itemId, userId);
    const newValue = item.stock_alert === 1 ? 0 : 1;
    await this.wishlistItemsRepo.update(item.id, {
      stock_alert: newValue,
    } as any);
    return { stock_alert: newValue === 1 };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 11: Chia sẻ danh sách — tạo share link
  // POST /wishlist/:id/share
  // ───────────────────────────────────────────────────────────────────────────

  async generateShareLink(
    userId: number,
    wishlistId: number,
  ): Promise<{ token: string }> {
    const wishlist = await this.verifyOwner(wishlistId, userId);

    // Nếu đã có token → trả về token cũ (idempotent)
    if (wishlist.share_token) {
      return { token: wishlist.share_token };
    }

    const token = randomUUID().replace(/-/g, '');

    // Lưu token vào DB
    await this.wishlistsRepo.update(wishlistId, { share_token: token } as any);

    // Cache vào Redis để public view tra nhanh (30 ngày)
    await this.cacheService.set(
      REDIS_KEYS.WISHLIST_SHARE(token),
      String(wishlistId),
      REDIS_TTL.WISHLIST_SHARE,
    );

    return { token };
  }

  // ───────────────────────────────────────────────────────────────────────────
  // USE-CASE 12: Xem trang chia sẻ (public, không cần auth)
  // GET /wishlist/public/:token
  // ───────────────────────────────────────────────────────────────────────────

  async getPublicWishlist(
    token: string,
    query: WishlistQueryDto,
  ): Promise<{
    wishlist_name: string;
    items: WishlistItemResponse[];
    total: number;
    page: number;
    limit: number;
  }> {
    // Tra Redis cache trước
    const cachedId = await this.cacheService.get(
      REDIS_KEYS.WISHLIST_SHARE(token),
    );

    let wishlist: Wishlist | null = null;

    if (cachedId) {
      wishlist = await this.wishlistsRepo.findOneById(parseInt(cachedId, 10));
    } else {
      // Cache miss → fallback DB
      wishlist = await this.wishlistsRepo.findByShareToken(token);
      if (wishlist) {
        // Restore cache
        await this.cacheService.set(
          REDIS_KEYS.WISHLIST_SHARE(token),
          String(wishlist.id),
          REDIS_TTL.WISHLIST_SHARE,
        );
      }
    }

    if (!wishlist || wishlist.share_token !== token) {
      throw new NotFoundException('Link chia sẻ không hợp lệ hoặc đã hết hạn');
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;
    const order = resolveOrder(query.sort ?? 'newest');

    const { items, count } = await this.wishlistItemsRepo.findItemsWithProducts(
      wishlist.id,
      { skip, take: limit, order },
    );

    return {
      wishlist_name: wishlist.name,
      items: items.map((i) => this.mapItem(i)),
      total: count,
      page,
      limit,
    };
  }
}
