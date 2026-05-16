import { Column, Entity, Index } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';

@Entity('permissions')
@Index('idx_permission_method_path', ['method', 'api_path'])
@Index('idx_permission_module', ['module'])
export class Permission extends BaseEntity {
  @Column({ length: 255 })
  name: string;

  @Column({ length: 255 })
  api_path: string;

  @Column({ length: 10, nullable: true })
  method?: string;

  @Column({ length: 100, nullable: true })
  module?: string;

  @Column({ type: 'text', nullable: true })
  description?: string;
}
