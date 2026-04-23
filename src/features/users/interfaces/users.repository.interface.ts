import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { User } from '../entities/user.entity';

export interface UsersRepositoryInterface extends BaseRepositoryInterface<User> {
  findByEmail(email: string): Promise<User | null>;
  findByUsername(username: string): Promise<User | null>;
}
