import { Column, Entity } from 'typeorm';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '@/shared/base/base.entity';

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
  is_deleted: number;

  @Exclude()
  @Column({ type: 'tinyint', default: 0 })
  is_change: number;

  @Column({ default: 0 })
  login_streak: number;

  @Column({ type: 'datetime', nullable: true })
  last_login_at?: Date;
}
