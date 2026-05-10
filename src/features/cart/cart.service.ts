import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { ProductsRepositoryInterface } from '@/features/products/interfaces/products.repository.interface';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';
import { CartRedisService } from './cart-redis.service';

export interface CartItem {
  product_id: number;
  name: string;
  image_url: string | null;
  price: number;
  quantity: number;
  subtotal: number;
  is_available: boolean;
}

export interface CartResponse {
  items: CartItem[];
  total_price: number;
}

@Injectable()
export class CartService {
  constructor(
    private readonly cartRedis: CartRedisService,

    @Inject('ProductsRepositoryInterface')
    private readonly products_repository: ProductsRepositoryInterface,
  ) {}

  // ─────────────────────────────────────────────────────────────────────────────
  // POST /cart — Thêm / cộng dồn sản phẩm vào giỏ
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Thêm sản phẩm vào giỏ (cộng dồn số lượng).
   *
   * Luồng:
   * 1. Kiểm tra product_id tồn tại trong MySQL.
   * 2. Lấy qty hiện có trong giỏ → cộng dồn → kiểm tra stock.
   * 3. Ghi qty mới vào Redis và gia hạn TTL.
   */
  async addToCart(userId: number, dto: AddToCartDto): Promise<void> {
    // 1. Kiểm tra sản phẩm tồn tại
    const product = await this.products_repository.findOneById(dto.product_id);
    if (!product) {
      throw new NotFoundException(`Product #${dto.product_id} not found`);
    }

    // 2. Cộng dồn với qty hiện có trong giỏ
    const existingQty = await this.cartRedis.getItemQuantity(
      userId,
      dto.product_id,
    );
    const newQty = existingQty + dto.quantity;

    if (product.stock < newQty) {
      throw new BadRequestException(
        `Sản phẩm "${product.name}" chỉ còn ${product.stock} trong kho` +
          (existingQty > 0 ? ` (giỏ đang có ${existingQty})` : ''),
      );
    }

    // 3. Ghi vào Redis
    await this.cartRedis.setItem(userId, dto.product_id, newQty);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // GET /cart — Lấy giỏ hàng, hydrate thông tin sản phẩm từ MySQL
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Lấy toàn bộ nội dung giỏ hàng.
   * Thứ tự items = thứ tự thêm vào giỏ (sort by added_at).
   *
   * Edge cases:
   *  - Giỏ trống → { items: [], total_price: 0 }.
   *  - Sản phẩm bị xóa trong MySQL (orphaned) → tự xóa khỏi Redis.
   */
  async getCart(userId: number): Promise<CartResponse> {
    // 1. Lấy danh sách CartItemPayload từ Redis (đã sort theo added_at)
    const redisItems = await this.cartRedis.getAll(userId);
    if (!redisItems) return { items: [], total_price: 0 };

    // 2. Build map { product_id → payload } để tra nhanh
    const qtyMap = new Map<number, number>(
      redisItems.map((item) => [item.product_id, item.quantity]),
    );

    // 3. Query MySQL một lần duy nhất
    const productIds = [...qtyMap.keys()];
    const products = await this.products_repository.findByIds(productIds);

    // 4. Dọn dẹp sản phẩm mồ côi (có trong Redis nhưng không còn trong MySQL)
    const foundIds = new Set(products.map((p) => p.id));
    const orphanIds = productIds.filter((id) => !foundIds.has(id));
    if (orphanIds.length > 0) {
      await this.cartRedis.removeItems(userId, orphanIds);
    }

    // 5. Build response — duyệt theo redisItems để giữ thứ tự added_at
    const productMap = new Map(products.map((p) => [p.id, p]));
    const items: CartItem[] = redisItems
      .filter((redisItem) => productMap.has(redisItem.product_id))
      .map((redisItem) => {
        const product = productMap.get(redisItem.product_id)!;
        const price = Number(product.price);
        return {
          product_id: product.id,
          name: product.name,
          image_url: product.image_url ?? null,
          price,
          quantity: redisItem.quantity,
          subtotal: price * redisItem.quantity,
          is_available: product.stock > 0,
        };
      });

    const total_price = items.reduce((sum, item) => sum + item.subtotal, 0);

    return { items, total_price };
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // PATCH /cart — Ghi đè số lượng sản phẩm
  // ─────────────────────────────────────────────────────────────────────────────

  /**
   * Ghi đè số lượng tuyệt đối (không cộng dồn).
   */
  async updateCartItem(userId: number, dto: UpdateCartDto): Promise<void> {
    // Kiểm tra sản phẩm có trong giỏ không
    const existingQty = await this.cartRedis.getItemQuantity(
      userId,
      dto.product_id,
    );
    if (existingQty === 0) {
      throw new NotFoundException(
        `Product #${dto.product_id} is not in the cart`,
      );
    }

    // Kiểm tra tồn kho
    const product = await this.products_repository.findOneById(dto.product_id);
    if (!product) {
      throw new NotFoundException(`Product #${dto.product_id} not found`);
    }
    if (product.stock < dto.quantity) {
      throw new BadRequestException(
        `Sản phẩm "${product.name}" chỉ còn ${product.stock} trong kho`,
      );
    }

    await this.cartRedis.setItem(userId, dto.product_id, dto.quantity);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // DELETE /cart/:productId — Xóa 1 sản phẩm
  // ─────────────────────────────────────────────────────────────────────────────

  async removeItem(userId: number, productId: number): Promise<void> {
    await this.cartRedis.removeItems(userId, [productId]);
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // DELETE /cart — Xóa toàn bộ giỏ
  // Gọi nội bộ bởi OrdersService sau khi checkout thành công.
  // ─────────────────────────────────────────────────────────────────────────────

  async clearCart(userId: number): Promise<void> {
    await this.cartRedis.clear(userId);
  }
}
