import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Role } from './entities/role.entity';
import { RolesRepositoryInterface } from './interfaces/roles.repository.interface';
import { Permission } from '@/features/permissions/entities/permission.entity';

@Injectable()
export class RolesRepository
  extends BaseRepositoryAbstract<Role>
  implements RolesRepositoryInterface
{
  constructor(
    @InjectRepository(Role)
    private readonly rolesRepository: Repository<Role>,
  ) {
    super(rolesRepository);
  }

  // Tìm Role theo ID kèm toàn bộ Permissions của nó (soft delete safe)
  async findByIdWithPermissions(id: number): Promise<Role | null> {
    return (
      this.rolesRepository
        .createQueryBuilder('role')
        // JOIN với bảng permissions và SELECT cả permission data
        .leftJoinAndSelect('role.permissions', 'permission')
        // Lọc theo role ID
        .where('role.id = :id', { id })
        // Chỉ lấy những role chưa bị xóa (soft delete: is_deleted = 0)
        .andWhere('role.is_deleted = :isDeleted', { isDeleted: 0 })
        // Lấy 1 kết quả hoặc null nếu không tìm thấy
        .getOne()
    );

    //

    // {
    // "id": 123,
    // "name": "Admin",
    // "is_deleted": 0,
    // "permissions": [
    //   { "id": 1, "name": "create_user" },
    //   { "id": 2, "name": "delete_user" }
    // ]
    // }
  }

  async assignPermissions(
    role: Role,
    permissions: Permission[],
  ): Promise<Role> {
    role.permissions = permissions;
    return this.rolesRepository.save(role);
  }
}
