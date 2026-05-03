import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { User } from '../entities/user.entity';

/**
 * @interface UsersRepositoryInterface
 * @description
 * Interface định nghĩa các phương thức CRUD tùy chỉnh cho entity User
 * Kế thừa từ BaseRepositoryInterface để tái sử dụng các phương thức cơ bản
 * 
 * @extends BaseRepositoryInterface<User>
 * @property {function(email: string): Promise<User | null>}
 *   - findByEmail: Tìm user theo email
 * @property {function(username: string): Promise<User | null>}
 *   - findByUsername: Tìm user theo username
 * @returns {void}
 */
export interface UsersRepositoryInterface extends BaseRepositoryInterface<User> {
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
}
