import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Product } from './entities/product.entity';
import { ProductsRepositoryInterface } from './interfaces/products.repository.interface';

@Injectable()
export class ProductsRepository
  extends BaseRepositoryAbstract<Product>
  implements ProductsRepositoryInterface
{
  constructor(
    @InjectRepository(Product)
    private readonly productsRepo: Repository<Product>,
  ) {
    super(productsRepo);
  }

  /**
   * Tìm Product theo SKU code.
   * TypeORM tự lọc bản ghi bị soft-delete (deleted_at IS NULL).
   * Dùng để kiểm tra trùng lặp SKU khi tạo hoặc cập nhật.
   */
  async findBySku(sku: string): Promise<Product | null> {
    return this.productsRepo.findOne({ where: { sku } });
  }

  /**
   * Lấy tất cả Product (SKU) thuộc một ProductLine.
   * TypeORM tự lọc bản ghi bị soft-delete.
   */
  async findByProductLineId(productLineId: number): Promise<Product[]> {
    return this.productsRepo.find({
      where: { product_line_id: productLineId },
      order: { id: 'ASC' },
    });
  }

  /**
   * Lấy nhiều Product theo danh sách ID trong một query (dùng cho GET /cart).
   * TypeORM tự lọc soft-delete.
   */
  async findByIds(ids: number[]): Promise<Product[]> {
    if (ids.length === 0) return [];
    return this.productsRepo.find({
      where: { id: In(ids) },
      relations: ['product_line'],
    });
  }
}
