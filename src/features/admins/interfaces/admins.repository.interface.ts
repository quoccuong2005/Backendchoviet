import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Admin } from '../entities/admin.entity';

export interface AdminsRepositoryInterface
	extends BaseRepositoryInterface<Admin> {}
