import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { ProductLine } from './product-line.entity';

@Entity('Category')
export class Category extends BaseEntity {
  @Column({ length: 255, unique: true })
  name: string;

  @Column({ length: 255, nullable: true })
  image_url?: string;

  @Column({ length: 255, nullable: true })
  description?: string;

  @OneToMany(() => ProductLine, (productLine) => productLine.category)
  product_lines?: ProductLine[];
}
