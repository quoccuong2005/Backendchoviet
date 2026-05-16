import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { ProductLine } from '../entities/product-line.entity';
import { FilterProductLineDto } from '../dto/filter-product-line.dto';

/**
 * @interface ProductLinesRepositoryInterface
 * @description
 * Interface định nghĩa các phương thức CRUD tùy chỉnh cho entity ProductLine
 * Kế thừa từ BaseRepositoryInterface để tái sử dụng các phương thức cơ bản
 *
 * @extends BaseRepositoryInterface<ProductLine>
 */
export interface ProductLinesRepositoryInterface extends BaseRepositoryInterface<ProductLine> {
  /**
   * Tìm ProductLine theo id kèm theo relations (category, products, images)
   */
  findByIdWithRelations(id: number): Promise<ProductLine | null>;

  /**
   * Tìm danh sách ProductLine theo category_id
   */
  findByCategoryId(categoryId: number): Promise<ProductLine[]>;

  /**
   * Lọc và tìm kiếm danh sách ProductLine
   */
  findAllWithFilters(
    filters: FilterProductLineDto,
  ): Promise<{ data: ProductLine[]; total: number }>;

  incrementViewCount(id: number): Promise<void>;

  /**
   * Cộng dồn rate khi user feedback mới: rate_total += rate, rate_count += 1
   */
  incrementRating(id: number, rate: number): Promise<void>;
}
