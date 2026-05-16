import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { ProductLine } from './entities/product-line.entity';
import type { ProductLinesRepositoryInterface } from './interfaces/product-lines.repository.interface';
import type { CategoriesRepositoryInterface } from './interfaces/categories.repository.interface';
import { CreateProductLineDto } from './dto/create-product-line.dto';
import { UpdateProductLineDto } from './dto/update-product-line.dto';
import { FilterProductLineDto } from './dto/filter-product-line.dto';

@Injectable()
export class ProductLinesService extends BaseServiceAbstract<ProductLine> {
  // ─────────────────────────────────────────────────────────────
  // 5 method TỰ ĐỘNG CÓ từ BaseServiceAbstract (không viết lại):
  //   - this.create()        → gọi product_lines_repository.create()
  //   - this.findAll()       → gọi product_lines_repository.findAll()
  //   - this.findOne(id)     → gọi product_lines_repository.findOneById(id)
  //   - this.update(id, dto) → gọi product_lines_repository.update(id, dto)
  //   - this.remove(id)      → gọi product_lines_repository.softDelete(id)
  // ─────────────────────────────────────────────────────────────

  constructor(
    @Inject('ProductLinesRepositoryInterface')
    private readonly product_lines_repository: ProductLinesRepositoryInterface,

    // Inject categories repository để validate category_id tồn tại
    @Inject('CategoriesRepositoryInterface')
    private readonly categories_repository: CategoriesRepositoryInterface,
  ) {
    super(product_lines_repository);
  }

  /**
   * Tạo ProductLine mới.
   * Validate: category_id phải tồn tại và name không trùng trong cùng category.
   */
  async createProductLine(dto: CreateProductLineDto): Promise<ProductLine> {
    // Kiểm tra category tồn tại
    const category = await this.categories_repository.findOneById(
      dto.category_id,
    );
    if (!category)
      throw new NotFoundException(`Category #${dto.category_id} not found`);

    // Kiểm tra tên trùng trong cùng category
    const siblings = await this.product_lines_repository.findByCategoryId(
      dto.category_id,
    );
    const nameTaken = siblings.some(
      (pl) => pl.name.toLowerCase() === dto.name.toLowerCase(),
    );
    if (nameTaken) {
      throw new ConflictException(
        `Product line "${dto.name}" already exists in this category`,
      );
    }

    return this.product_lines_repository.create(dto);
  }

  /**
   * Lấy danh sách ProductLine với bộ lọc nâng cao (category_id, keyword, sort)
   */
  async getListWithFilters(filters: FilterProductLineDto) {
    return this.product_lines_repository.findAllWithFilters(filters);
  }

  /**
   * Lấy chi tiết ProductLine theo id kèm relations (category, variants, images).
   * Dùng cho endpoint GET /products/:id
   */
  async getProductLineDetail(id: number): Promise<ProductLine> {
    const productLine =
      await this.product_lines_repository.findByIdWithRelations(id);
    if (!productLine)
      throw new NotFoundException(`Product line #${id} not found`);
    await this.product_lines_repository.incrementViewCount(id);

    return productLine;
  }

  /**
   * Cập nhật thông tin ProductLine.
   * Validate: tồn tại, category_id hợp lệ (nếu thay đổi).
   */
  async updateProductLine(
    id: number,
    dto: UpdateProductLineDto,
  ): Promise<ProductLine> {
    const productLine = await this.product_lines_repository.findOneById(id);
    if (!productLine)
      throw new NotFoundException(`Product line #${id} not found`);

    // Validate category_id mới nếu có thay đổi
    if (dto.category_id && dto.category_id !== productLine.category_id) {
      const category = await this.categories_repository.findOneById(
        dto.category_id,
      );
      if (!category)
        throw new NotFoundException(`Category #${dto.category_id} not found`);
    }

    return this.product_lines_repository.update(id, dto);
  }

  /**
   * Cộng dồn rating khi có feedback mới: rate_total += rate, rate_count += 1.
   */
  async incrementRating(id: number, rate: number): Promise<void> {
    await this.product_lines_repository.incrementRating(id, rate);
  }

  /**
   * Xóa mềm ProductLine theo id
   */
  async deleteProductLine(id: number): Promise<void> {
    const productLine = await this.product_lines_repository.findOneById(id);
    if (!productLine)
      throw new NotFoundException(`Product line #${id} not found`);
    await this.product_lines_repository.softDelete(id);
  }
}
