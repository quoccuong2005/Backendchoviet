import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Product } from '../entities/product.entity';

/**
 * @interface ProductsRepositoryInterface
 * @description
 * Interface định nghĩa các phương thức CRUD tùy chỉnh cho entity Product (SKU)
 * Kế thừa từ BaseRepositoryInterface để tái sử dụng các phương thức cơ bản
 *
 * @extends BaseRepositoryInterface<Product>
 */
export interface ProductsRepositoryInterface extends BaseRepositoryInterface<Product> {
  /**
   * Tìm Product theo SKU code
   */
  findBySku(sku: string): Promise<Product | null>;

  /**
   * Tìm tất cả Product thuộc một ProductLine
   */
  findByProductLineId(productLineId: number): Promise<Product[]>;

  /**
   * Tìm nhiều Product theo danh sách ID (dùng cho GET /cart)
   */
  findByIds(ids: number[]): Promise<Product[]>;
}
