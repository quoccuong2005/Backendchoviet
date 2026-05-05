import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { ProductImage } from '../entities/product-image.entity';

/**
 * @interface ProductImagesRepositoryInterface
 * @description
 * Interface định nghĩa các phương thức CRUD tùy chỉnh cho entity ProductImage
 * Kế thừa từ BaseRepositoryInterface để tái sử dụng các phương thức cơ bản
 *
 * @extends BaseRepositoryInterface<ProductImage>
 */
export interface ProductImagesRepositoryInterface
  extends BaseRepositoryInterface<ProductImage> {
  /**
   * Tìm tất cả ảnh thuộc một ProductLine, sắp xếp theo sort_order
   */
  findByProductLineId(productLineId: number): Promise<ProductImage[]>;
}
