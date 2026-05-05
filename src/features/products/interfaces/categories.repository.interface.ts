import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Category } from '../entities/category.entity';

/**
 * @interface CategoriesRepositoryInterface
 * @description
 * Interface định nghĩa các phương thức CRUD tùy chỉnh cho entity Category
 * Kế thừa từ BaseRepositoryInterface để tái sử dụng các phương thức cơ bản
 *
 * @extends BaseRepositoryInterface<Category>
 */
export interface CategoriesRepositoryInterface
  extends BaseRepositoryInterface<Category> {
  /**
   * Tìm Category theo tên (dùng để kiểm tra trùng lặp)
   */
  findByName(name: string): Promise<Category | null>;
}
