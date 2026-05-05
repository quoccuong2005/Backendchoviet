import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { ProductLine } from './product-line.entity';

@Entity('ProductImage')
export class ProductImage extends BaseEntity {
  @Column()
  product_line_id: number;

  @ManyToOne(() => ProductLine, (productLine) => productLine.images, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_line_id' })
  product_line?: ProductLine;

  @Column({ length: 2048 })
  url: string;

  @Column({ type: 'int', default: 0 })
  sort_order: number;
}
