import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Role } from '../entities/role.entity';

export interface RolesRepositoryInterface extends BaseRepositoryInterface<Role> {
  findByIdWithPermissions(id: number): Promise<Role | null>;
}
