import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { ProductImage } from './entities/product-image.entity';
import { ProductImagesRepositoryInterface } from './interfaces/product-images.repository.interface';

@Injectable()
export class ProductImagesRepository
  extends BaseRepositoryAbstract<ProductImage>
  implements ProductImagesRepositoryInterface
{
  constructor(
    @InjectRepository(ProductImage)
    private readonly productImagesRepo: Repository<ProductImage>,
  ) {
    super(productImagesRepo);
  }

  /**
   * Lấy tất cả ảnh của một ProductLine, sắp xếp theo sort_order tăng dần.
   * TypeORM tự lọc bản ghi bị soft-delete (deleted_at IS NULL).
   */
  async findByProductLineId(productLineId: number): Promise<ProductImage[]> {
    return this.productImagesRepo.find({
      where: { product_line_id: productLineId, is_deleted: 0 },
      order: { sort_order: 'ASC' },
    });
  }
}
