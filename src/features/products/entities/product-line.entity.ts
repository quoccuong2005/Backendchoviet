import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '@/shared/base/base.entity';
import { Category } from './category.entity';
import { Product } from './product.entity';
import { ProductImage } from './product-image.entity';

@Entity('ProductLine')
export class ProductLine extends BaseEntity {
  @Column()
  category_id: number;

  @ManyToOne(() => Category, (category) => category.product_lines, {
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'category_id' })
  category?: Category;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  default_price?: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  display_price?: number;

  @Column({ type: 'boolean', default: false })
  is_featured: boolean;

  @Column({ type: 'int', default: 0 })
  view_count: number;

  @Column({ type: 'int', default: 0 })
  total_sold: number;

  @Column({ type: 'float', default: 0 })
  rate_total: number;

  @Column({ type: 'int', default: 0 })
  rate_count: number;

  @OneToMany(() => Product, (product) => product.product_line)
  products?: Product[];

  @OneToMany(() => ProductImage, (image) => image.product_line)
  images?: ProductImage[];
}
