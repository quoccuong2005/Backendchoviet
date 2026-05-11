import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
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

    // Kiểm tra SKU trùng lặp (toàn hệ thống, SKU là unique)
    const existingSku = await this.products_repository.findBySku(dto.sku);
    if (existingSku) {
      throw new ConflictException(`SKU "${dto.sku}" already exists`);
    }

    // Ghép product_line_id từ URL vào data trước khi lưu
    return this.products_repository.create({
      ...dto,
      product_line_id: productLineId,
    });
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

    // Kiểm tra SKU trùng với product khác (nếu thay đổi SKU)
    if (dto.sku && dto.sku !== product.sku) {
      const existingSku = await this.products_repository.findBySku(dto.sku);
      if (existingSku) {
        throw new ConflictException(`SKU "${dto.sku}" already exists`);
      }
    }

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
}
