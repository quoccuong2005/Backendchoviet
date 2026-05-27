import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Admin } from '../entities/admin.entity';

export interface FindAdminsOptions {
  skip?: number;
  take?: number;
  role_id?: number;
  q?: string;
}

export interface AdminsRepositoryInterface extends BaseRepositoryInterface<Admin> {
  findByIdWithRole(id: number): Promise<Admin | null>;
  findAdminsWithFilter(
    options: FindAdminsOptions,
  ): Promise<{ items: Admin[]; count: number }>;
}
