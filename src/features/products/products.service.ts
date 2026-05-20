import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { EVENTS } from '@/shared/constants/events.constant';
import { Product } from './entities/product.entity';
import type { ProductsRepositoryInterface } from './interfaces/products.repository.interface';
import type { ProductLinesRepositoryInterface } from './interfaces/product-lines.repository.interface';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService extends BaseServiceAbstract<Product> {
  // ─────────────────────────────────────────────────────────────
  // 5 method TỰ ĐỘNG CÓ từ BaseServiceAbstract (không viết lại):
  //   - this.create()        → gọi products_repository.create()
  //   - this.findAll()       → gọi products_repository.findAll()
  //   - this.findOne(id)     → gọi products_repository.findOneById(id)
  //   - this.update(id, dto) → gọi products_repository.update(id, dto)
  //   - this.remove(id)      → gọi products_repository.softDelete(id)
  // ─────────────────────────────────────────────────────────────

  constructor(
    @Inject('ProductsRepositoryInterface')
    private readonly products_repository: ProductsRepositoryInterface,

    // Inject product-lines repository để validate product_line_id tồn tại
    @Inject('ProductLinesRepositoryInterface')
    private readonly product_lines_repository: ProductLinesRepositoryInterface,

    private readonly eventEmitter: EventEmitter2,
  ) {
    super(products_repository);
  }

  /**
   * Tạo Product (SKU) mới thuộc một ProductLine.
   * productLineId: lấy từ URL param (:productLineId), KHÔNG từ body.
   * Validate: product_line_id phải tồn tại, SKU không được trùng.
   */
  async createProduct(
    productLineId: number,
    dto: CreateProductDto,
  ): Promise<Product> {
    // Kiểm tra ProductLine tồn tại
    const productLine =
      await this.product_lines_repository.findOneById(productLineId);
    if (!productLine) {
      throw new NotFoundException(`Product line #${productLineId} not found`);
    }

    // BE tự động tạo SKU ngẫu nhiên và đảm bảo không trùng lặp
    let sku = '';
    let isUnique = false;
    while (!isUnique) {
      sku = this.generateRandomSku();
      const existing = await this.products_repository.findBySku(sku);
      if (!existing) isUnique = true;
    }

    // Ghép product_line_id từ URL và SKU tự tạo vào data trước khi lưu
    const product = await this.products_repository.create({
      ...dto,
      sku,
      product_line_id: productLineId,
    });

    // Emit broadcast event — listener xử lý noti + push SSE
    this.eventEmitter.emit(EVENTS.PRODUCT_CREATED, {
      productId: product.id,
      name: product.name,
    });

    return product;
  }

  /**
   * Lấy chi tiết Product (SKU) theo id, throw NotFoundException nếu không tồn tại
   */
  async getProduct(id: number): Promise<Product> {
    const product = await this.products_repository.findOneById(id);
    if (!product) throw new NotFoundException(`Product #${id} not found`);
    return product;
  }

  /**
   * Cập nhật thông tin Product (SKU / stock / price).
   * Validate: tồn tại, SKU không trùng với product khác (nếu thay đổi SKU).
   */
  async updateProduct(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.products_repository.findOneById(id);
    if (!product) throw new NotFoundException(`Product #${id} not found`);

    // Validate product_line_id mới nếu có thay đổi
    if (
      dto.product_line_id &&
      dto.product_line_id !== product.product_line_id
    ) {
      const productLine = await this.product_lines_repository.findOneById(
        dto.product_line_id,
      );
      if (!productLine) {
        throw new NotFoundException(
          `Product line #${dto.product_line_id} not found`,
        );
      }
    }

    // SKU là bất biến (không cho phép cập nhật thủ công qua API)
    return this.products_repository.update(id, dto);
  }

  /**
   * Lấy nhiều Product theo danh sách ID (dùng cho Orders checkout)
   */
  async findByIds(ids: number[]): Promise<Product[]> {
    return this.products_repository.findByIds(ids);
  }

  /**
   * Xóa mềm Product theo id
   */
  async deleteProduct(id: number): Promise<void> {
    const product = await this.products_repository.findOneById(id);
    if (!product) throw new NotFoundException(`Product #${id} not found`);
    await this.products_repository.softDelete(id);
  }

  /**
   * Tạo chuỗi SKU ngẫu nhiên (Ví dụ: SKU-XJ82K9L1)
   */
  private generateRandomSku(length = 8): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SKU-${result}`;
  }
}
