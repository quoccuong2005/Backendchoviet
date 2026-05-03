import { CreateDateColumn, DeleteDateColumn, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

/**
 * @class BaseEntity
 * @description
 * Dành cho các entity kế thừa k lặp lại -> hết.
 * 
 * @property {number} id - Auto-increment primary key
 * @property {Date} created_at - Timestamp when the entity was created
 * @property {Date} updated_at - Timestamp when the entity was last updated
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

  @DeleteDateColumn()
  deleted_at?: Date;
}
