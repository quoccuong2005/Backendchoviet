import {
  BaseRepositoryInterface,
  FindAllResponse,
} from '@/shared/base/base.interface.repository';
import { Permission } from '../entities/permission.entity';

export interface PermissionsRepositoryInterface
  extends BaseRepositoryInterface<Permission> {
  findByIds(ids: number[]): Promise<Permission[]>;
  findWithFilters(filters: {
    search?: string;
    method?: string;
    module?: string;
    skip?: number;
    take?: number;
  }): Promise<FindAllResponse<Permission>>;
}
