import { Injectable } from '@nestjs/common';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';

/**
 * CartRedisService
 *
 * Đóng gói toàn bộ thao tác Redis liên quan đến giỏ hàng.
 * CartService chỉ gọi service này — không gọi CacheService trực tiếp.
 *
 * Cấu trúc Redis:
 *   Key   : cart:{userId}          (Redis HASH)
 *   Field : product_id (string)
 *   Value : quantity   (string)
 *
 * TTL: 30 ngày sliding — reset sau mỗi thao tác read/write.
 */
@Injectable()
export class CartRedisService {
  constructor(private readonly cacheService: CacheService) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // Internal helpers
  // ─────────────────────────────────────────────────────────────────────────────

  private key(userId: number): string {
    return REDIS_KEYS.CART(userId);
  }

  private async renewTtl(userId: number): Promise<void> {
    await this.cacheService.expire(this.key(userId), REDIS_TTL.CART);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Read
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Lấy số lượng hiện tại của một sản phẩm trong giỏ.
   * Trả về 0 nếu sản phẩm chưa có trong giỏ.
   */
  async getItemQuantity(userId: number, productId: number): Promise<number> {
    const value = await this.cacheService.hget(
      this.key(userId),
      String(productId),
    );
    return value ? parseInt(value, 10) : 0;
  }

  /**
   * Lấy toàn bộ giỏ hàng dưới dạng map { product_id → quantity }.
   * Gia hạn TTL sau khi đọc.
   * Trả về null nếu giỏ trống / chưa tồn tại.
   */
  async getAll(userId: number): Promise<Record<string, string> | null> {
    const data = await this.cacheService.hgetall(this.key(userId));

    if (!data || Object.keys(data).length === 0) return null;

    await this.renewTtl(userId);
    return data;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Write
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Ghi số lượng của một sản phẩm vào giỏ (HSET — ghi đè).
   * Gia hạn TTL sau khi ghi.
   */
  async setItem(
    userId: number,
    productId: number,
    quantity: number,
  ): Promise<void> {
    await this.cacheService.hset(
      this.key(userId),
      String(productId),
      String(quantity),
    );
    await this.renewTtl(userId);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Delete
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Xóa một hoặc nhiều sản phẩm khỏi giỏ (HDEL).
   * Gia hạn TTL sau khi xóa (nếu giỏ vẫn còn tồn tại).
   */
  async removeItems(userId: number, productIds: number[]): Promise<void> {
    if (productIds.length === 0) return;
    await this.cacheService.hdel(this.key(userId), ...productIds.map(String));
    await this.renewTtl(userId);
  }

  /**
   * Xóa toàn bộ giỏ hàng (DEL key).
   * Dùng sau khi checkout thành công hoặc user tự clear giỏ.
   */
  async clear(userId: number): Promise<void> {
    await this.cacheService.del(this.key(userId));
  }
}
