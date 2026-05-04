import { Column, Entity, JoinTable, ManyToMany } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { Permission } from '@/features/permissions/entities/permission.entity';

@Entity('roles')
export class Role extends BaseEntity {
  @Column({ length: 100, unique: true })
  name: string;

  @Column({ length: 255 })
  description: string;

  @Column({ type: 'tinyint', default: 1 })
  is_active: number;

  @ManyToMany(() => Permission, { eager: false })
  @JoinTable({
    name: 'role_permissions',
    joinColumn: { name: 'role_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'permission_id', referencedColumnName: 'id' },
  })
  permissions: Permission[];
}
