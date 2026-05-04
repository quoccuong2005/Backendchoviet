export type FindAllResponse<T> = { count: number; items: T[] };

/**
 * @interface BaseRepositoryInterface<T>
 * @description
 * Interface định nghĩa các phương thức CRUD cơ bản cho TypeORM repository
 * Tái sử dụng cho tất cả các entity
 * nói "phải có những method nào". Không có cài đặt, chỉ có tên hàm + kiểu input/output.
 * => Sau đổi DB khác thì không ảnh hưởng đến các CRUD cơ bản
 * @template T - Loại entity
 * @property {function(dto: T | any): Promise<T>} create - Tạo entity mới
 * @property {function(id: number): Promise<T | null>} findOneById - Tìm entity theo ID
 * @property {function(condition: Partial<T>): Promise<T | null>} findOneByCondition - Tìm entity theo điều kiện
 * @property {function(condition?: Partial<T>, options?: object): Promise<FindAllResponse<T>>}
 *   - findAll: Tìm tất cả entity theo điều kiện với phân trang và sắp xếp
 * @property {function(id: number, dto: Partial<T>): Promise<T>} update - Cập nhật entity theo ID
 * @property {function(id: number): Promise<boolean>} softDelete - Soft delete entity
 * @property {function(id: number): Promise<boolean>} permanentlyDelete - Permanently delete entity
 * @returns {void}
 */
export interface BaseRepositoryInterface<T> {
  create(dto: T | any): Promise<T>;
  findOneById(id: number): Promise<T | null>;
  findOneByCondition(condition: Partial<T>): Promise<T | null>;
  findAll(
    condition?: Partial<T>,
    options?: object,
  ): Promise<FindAllResponse<T>>;
  update(id: number, dto: Partial<T>): Promise<T>;
  softDelete(id: number): Promise<boolean>;
  permanentlyDelete(id: number): Promise<boolean>;
}
