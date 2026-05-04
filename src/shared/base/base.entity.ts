import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Exclude } from 'class-transformer';

/**
 * @class BaseEntity
 * @description
 * Dành cho các entity kế thừa k lặp lại -> hết.
 *
 * @property {number} id - Auto-increment primary key
 * @property {Date} created_at - Timestamp when the entity was created
 * @property {Date} updated_at - Timestamp when the entity was last updated
 * @property {number} is_deleted - Soft delete flag (0 = active, 1 = deleted)
 * @property {Date} deleted_at - Timestamp when the entity was soft-deleted
 * @returns {void}
 */
export abstract class BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Exclude()
  @Column({ type: 'tinyint', default: 0 })
  is_deleted: number;

  @DeleteDateColumn()
  deleted_at?: Date;
}
