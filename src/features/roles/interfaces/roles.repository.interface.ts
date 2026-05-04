import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Role } from '../entities/role.entity';
import { Permission } from '@/features/permissions/entities/permission.entity';

export interface RolesRepositoryInterface extends BaseRepositoryInterface<Role> {
  findByIdWithPermissions(id: number): Promise<Role | null>;
  assignPermissions(role: Role, permissions: Permission[]): Promise<Role>;
}
