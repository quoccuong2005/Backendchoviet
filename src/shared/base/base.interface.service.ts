import { FindAllResponse } from './base.interface.repository';

/**
 * @interface BaseServiceInterface<T>
 * @description
 * Interface định nghĩa các phương thức CRUD cho entity T
 * T kế thừa từ BaseEntity
 * @template T - Type of entity (must extend BaseEntity)
 * @implements BaseServiceInterface<T>
 * @property {function(item: T | any): Promise<T>}
 *   - create: Tạo entity mới
 * @property {function(id: number, item: Partial<T>): Promise<T>}
 *   - update: Cập nhật entity
 * @property {function(id: number): Promise<boolean>}
 *   - remove: Xóa entity
 * @property {function(filter?: object, options?: object): Promise<FindAllResponse<T>>}
 *   - findAll: Tìm tất cả entity với filter và options
 * @property {function(id: number): Promise<T>}
 *   - findOne: Tìm entity theo id
 * @returns {void}
 */

export interface BaseServiceInterface<T> {
  create(item: T | any): Promise<T>;
  update(id: number, item: Partial<T>): Promise<T>;
  remove(id: number): Promise<boolean>;
  findAll(filter?: object, options?: object): Promise<FindAllResponse<T>>;
  findOne(id: number): Promise<T>;
}
