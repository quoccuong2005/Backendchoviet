import { Injectable } from '@nestjs/common';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';

export interface CartItemPayload {
  product_id: number;
  quantity: number;
  added_at: number; // Unix ms — dùng để sort theo thứ tự thêm vào
}

/**
 * CartRedisService
 *
 * Cấu trúc Redis:
 *
 *   cart:{userId}              → SET   — index danh sách productId trong giỏ
 *   cart:{userId}:{productId}  → HASH  — { product_id, quantity, added_at }
 *
 * Redis Insight hiển thị cart:{userId}:{productId}:
 *   Field: product_id  │ Value: 5
 *   Field: quantity    │ Value: 3
 *   Field: added_at    │ Value: 1715350123456
 *
 * Ordering: GET /cart sắp xếp theo added_at tăng dần (thứ tự thêm vào).
 * TTL: 30 ngày sliding — áp dụng cho SET index lẫn từng HASH item key.
 */
@Injectable()
export class CartRedisService {
  constructor(private readonly cacheService: CacheService) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // Internal helpers
  // ─────────────────────────────────────────────────────────────────────────────

  private indexKey(userId: number): string {
    return REDIS_KEYS.CART(userId);
  }

  private itemKey(userId: number, productId: number): string {
    return REDIS_KEYS.CART_ITEM(userId, productId);
  }

  private async renewTtl(userId: number, productId?: number): Promise<void> {
    const tasks: Promise<void>[] = [
      this.cacheService.expire(this.indexKey(userId), REDIS_TTL.CART),
    ];
    if (productId !== undefined) {
      tasks.push(
        this.cacheService.expire(
          this.itemKey(userId, productId),
          REDIS_TTL.CART,
        ),
      );
    }
    await Promise.all(tasks);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Read
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Lấy payload đầy đủ của một item trong giỏ.
   * Trả về null nếu chưa có.
   */
  async getItem(
    userId: number,
    productId: number,
  ): Promise<CartItemPayload | null> {
    const raw = await this.cacheService.hgetall(
      this.itemKey(userId, productId),
    );
    if (!raw || !raw['product_id']) return null;

    return {
      product_id: parseInt(raw['product_id'], 10),
      quantity: parseInt(raw['quantity'], 10),
      added_at: parseInt(raw['added_at'], 10),
    };
  }

  /**
   * Lấy số lượng hiện tại của một sản phẩm trong giỏ.
   * Trả về 0 nếu chưa có.
   */
  async getItemQuantity(userId: number, productId: number): Promise<number> {
    const raw = await this.cacheService.hget(
      this.itemKey(userId, productId),
      'quantity',
    );
    return raw ? parseInt(raw, 10) : 0;
  }

  /**
   * Lấy toàn bộ giỏ hàng, sắp xếp theo added_at tăng dần (thứ tự thêm vào).
   * Trả về null nếu giỏ trống.
   */
  async getAll(userId: number): Promise<CartItemPayload[] | null> {
    // 1. Lấy danh sách productId từ SET index
    const members = await this.cacheService.smembers(this.indexKey(userId));
    if (!members || members.length === 0) return null;

    const productIds = members.map(Number);

    // 2. Fetch tất cả item HASH song song
    const rawItems = await Promise.all(
      productIds.map((pid) =>
        this.cacheService.hgetall(this.itemKey(userId, pid)),
      ),
    );

    // 3. Gia hạn TTL
    await Promise.all([
      this.cacheService.expire(this.indexKey(userId), REDIS_TTL.CART),
      ...productIds.map((pid) =>
        this.cacheService.expire(this.itemKey(userId, pid), REDIS_TTL.CART),
      ),
    ]);

    // 4. Parse + lọc item lỗi
    const items: CartItemPayload[] = rawItems
      .filter((raw) => raw && raw['product_id'])
      .map((raw) => ({
        product_id: parseInt(raw['product_id'], 10),
        quantity: parseInt(raw['quantity'], 10),
        added_at: parseInt(raw['added_at'], 10),
      }));

    if (items.length === 0) return null;

    // 5. Sort theo added_at tăng dần → thứ tự thêm vào giỏ
    return items.sort((a, b) => a.added_at - b.added_at);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Write
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Ghi / ghi đè một item vào giỏ.
   *
   * added_at chỉ được set lần đầu tiên thêm vào.
   * Khi cập nhật quantity, added_at giữ nguyên → thứ tự không thay đổi.
   *
   * Redis:
   *   SADD  cart:{userId}              {productId}
   *   HGET  cart:{userId}:{productId}  added_at       ← kiểm tra đã có chưa
   *   HSET  cart:{userId}:{productId}  product_id, quantity, added_at
   */
  async setItem(
    userId: number,
    productId: number,
    quantity: number,
  ): Promise<void> {
    const key = this.itemKey(userId, productId);

    // Lấy added_at hiện tại — chỉ set mới nếu item chưa tồn tại
    const existingAddedAt = await this.cacheService.hget(key, 'added_at');
    const addedAt = existingAddedAt ?? String(Date.now());

    await Promise.all([
      this.cacheService.sadd(this.indexKey(userId), String(productId)),
      this.cacheService.hset(key, 'product_id', String(productId)),
      this.cacheService.hset(key, 'quantity', String(quantity)),
      this.cacheService.hset(key, 'added_at', addedAt),
    ]);

    await this.renewTtl(userId, productId);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // Delete
  // ─────────────────────────────────────────────────────────────────────────────

  async removeItems(userId: number, productIds: number[]): Promise<void> {
    if (productIds.length === 0) return;

    await Promise.all([
      ...productIds.map((pid) =>
        this.cacheService.del(this.itemKey(userId, pid)),
      ),
      ...productIds.map((pid) =>
        this.cacheService.srem(this.indexKey(userId), String(pid)),
      ),
    ]);

    await this.cacheService.expire(this.indexKey(userId), REDIS_TTL.CART);
  }

  async clear(userId: number): Promise<void> {
    const members = await this.cacheService.smembers(this.indexKey(userId));

    await Promise.all([
      ...members.map((pid) =>
        this.cacheService.del(this.itemKey(userId, parseInt(pid, 10))),
      ),
      this.cacheService.del(this.indexKey(userId)),
    ]);
  }
}
