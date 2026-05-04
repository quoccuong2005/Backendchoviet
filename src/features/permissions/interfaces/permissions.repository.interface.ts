import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Permission } from '../entities/permission.entity';

export interface PermissionsRepositoryInterface extends BaseRepositoryInterface<Permission> {
  findByIds(ids: number[]): Promise<Permission[]>;
}
