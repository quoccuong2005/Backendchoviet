import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '@/shared/base/base.entity';
import { Role } from '@/features/roles/entities/role.entity';

@Entity('User')
export class User extends BaseEntity {
  @Column({ length: 255 })
  name: string;

  @Column({ length: 255, nullable: true })
  gender?: string;

  @Column({ type: 'date', nullable: true })
  dob?: Date;

  @Column({ length: 2048, nullable: true })
  avatar?: string;

  @Column({ length: 255, unique: true })
  username: string;

  /**
   * @Exclude được định nghĩa trong @nestjs/common
   * Nó là một decorator metadata, có thể sử dụng để đánh dấu metadata cho property của class
   * Khi dùng class-transformer để serialize object, @Exclude() sẽ loại bỏ field này khỏi output
   *
   * @description
   * Exclude là một decorator metadata, nó sẽ loại bỏ field này khỏi output
   * Khi dùng class-transformer để serialize object, @Exclude() sẽ loại bỏ field này khỏi output
   *
   * @returns {void}
   */
  @Exclude()
  @Column({ length: 255, nullable: true })
  password?: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Column({ length: 20, nullable: true })
  phone?: string;

  @Exclude()
  @Column({ length: 255, nullable: true, unique: true })
  gg_id?: string;

  @Exclude()
  @Column({ length: 255, nullable: true, unique: true })
  fb_id?: string;

  @Exclude()
  @Column({ type: 'tinyint', default: 0 })
  is_change: number;

  @Column({ type: 'tinyint', default: 0 })
  is_verified: number;

  @Column({ default: 0 })
  login_streak: number;

  @Column({ type: 'datetime', nullable: true })
  last_login_at?: Date;

  @Column({ nullable: true })
  role_id?: number;

  @ManyToOne(() => Role, { nullable: true, eager: false })
  @JoinColumn({ name: 'role_id' })
  role?: Role;
}
