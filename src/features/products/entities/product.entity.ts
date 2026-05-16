import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { ProductLine } from './product-line.entity';

@Entity('Product')
export class Product extends BaseEntity {
  @Column()
  product_line_id: number;

  @ManyToOne(() => ProductLine, (productLine) => productLine.products, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_line_id' })
  product_line?: ProductLine;

  @Column({ length: 100, unique: true })
  sku: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 2048, nullable: true })
  image_url?: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  price: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  default_price?: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  display_price?: number;

  @Column({ type: 'int', default: 0 })
  stock: number;
}
