import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { ProductImage } from './entities/product-image.entity';
import type { ProductImagesRepositoryInterface } from './interfaces/product-images.repository.interface';
import type { ProductLinesRepositoryInterface } from './interfaces/product-lines.repository.interface';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';

@Injectable()
export class ProductImagesService extends BaseServiceAbstract<ProductImage> {
  // ─────────────────────────────────────────────────────────────
  // 5 method TỰ ĐỘNG CÓ từ BaseServiceAbstract (không viết lại):
  //   - this.create()        → gọi product_images_repository.create()
  //   - this.findAll()       → gọi product_images_repository.findAll()
  //   - this.findOne(id)     → gọi product_images_repository.findOneById(id)
  //   - this.update(id, dto) → gọi product_images_repository.update(id, dto)
  //   - this.remove(id)      → gọi product_images_repository.softDelete(id)
  // ─────────────────────────────────────────────────────────────

  constructor(
    @Inject('ProductImagesRepositoryInterface')
    private readonly product_images_repository: ProductImagesRepositoryInterface,

    // Inject product-lines repository để validate product_line_id tồn tại
    @Inject('ProductLinesRepositoryInterface')
    private readonly product_lines_repository: ProductLinesRepositoryInterface,
  ) {
    super(product_images_repository);
  }

  /**
   * Thêm ảnh mới cho ProductLine.
   * Validate: product_line_id phải tồn tại.
   */
  async createImage(dto: CreateProductImageDto): Promise<ProductImage> {
    const productLine = await this.product_lines_repository.findOneById(
      dto.product_line_id,
    );
    if (!productLine) {
      throw new NotFoundException(
        `Product line #${dto.product_line_id} not found`,
      );
    }
    return this.product_images_repository.create(dto);
  }

  /**
   * Lấy chi tiết một ProductImage theo id
   */
  async getImage(id: number): Promise<ProductImage> {
    const image = await this.product_images_repository.findOneById(id);
    if (!image) throw new NotFoundException(`Product image #${id} not found`);
    return image;
  }

  /**
   * Lấy tất cả ảnh thuộc một ProductLine, sắp xếp theo sort_order
   */
  async getImagesByProductLine(productLineId: number): Promise<ProductImage[]> {
    const productLine =
      await this.product_lines_repository.findOneById(productLineId);
    if (!productLine) {
      throw new NotFoundException(`Product line #${productLineId} not found`);
    }
    return this.product_images_repository.findByProductLineId(productLineId);
  }

  /**
   * Cập nhật thông tin ảnh (url hoặc sort_order)
   */
  async updateImage(
    id: number,
    dto: UpdateProductImageDto,
  ): Promise<ProductImage> {
    const image = await this.product_images_repository.findOneById(id);
    if (!image) throw new NotFoundException(`Product image #${id} not found`);
    return this.product_images_repository.update(id, dto);
  }

  /**
   * Xóa mềm ảnh theo id
   */
  async deleteImage(id: number): Promise<void> {
    const image = await this.product_images_repository.findOneById(id);
    if (!image) throw new NotFoundException(`Product image #${id} not found`);
    await this.product_images_repository.softDelete(id);
  }
}
