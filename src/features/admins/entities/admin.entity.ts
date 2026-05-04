import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '@/shared/base/base.entity';
import { Role } from '@/features/roles/entities/role.entity';

@Entity('admins')
export class Admin extends BaseEntity {
  @Column({ length: 255 })
  name: string;

  @Column({ length: 255, unique: true })
  username: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Exclude()
  @Column({ length: 255, nullable: true })
  password?: string;

  @Column({ length: 20, nullable: true })
  gender?: string;

  @Column({ type: 'date', nullable: true })
  dob?: Date;

  @Column({ length: 20, nullable: true })
  phone?: string;

  @Column({ length: 2048, nullable: true })
  avatar?: string;

  @Column({ nullable: true })
  role_id?: number;

  @ManyToOne(() => Role, { nullable: true, eager: false })
  @JoinColumn({ name: 'role_id' })
  role?: Role;
}
