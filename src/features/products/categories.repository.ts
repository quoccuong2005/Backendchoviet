import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Category } from './entities/category.entity';
import { CategoriesRepositoryInterface } from './interfaces/categories.repository.interface';
import { FindAllResponse } from '@/shared/base/base.interface.repository';

@Injectable()
export class CategoriesRepository
  extends BaseRepositoryAbstract<Category>
  implements CategoriesRepositoryInterface
{
  constructor(
    @InjectRepository(Category)
    private readonly categoriesRepo: Repository<Category>,
  ) {
    super(categoriesRepo);
  }

  /**
   * Lấy tất cả Category theo điều kiện có phân trang, sắp xếp và lấy số lượng ProductLine chưa xóa
   */
  override async findAll(
    condition?: Partial<Category>,
    options?: { skip?: number; take?: number; order?: any },
  ): Promise<FindAllResponse<Category>> {
    const qb = this.categoriesRepo
      .createQueryBuilder('category')
      .where('category.is_deleted = 0');

    if (condition) {
      Object.keys(condition).forEach((key) => {
        qb.andWhere(`category.${key} = :${key}`, { [key]: condition[key] });
      });
    }

    if (options?.order) {
      Object.keys(options.order).forEach((key) => {
        qb.addOrderBy(`category.${key}`, options.order[key]);
      });
    }

    // Đếm số lượng ProductLine chưa bị soft-delete (is_deleted = 0) và tự động gắn vào productline_count
    qb.loadRelationCountAndMap(
      'category.productline_count',
      'category.product_lines',
      'product_lines',
      (qb2) => qb2.where('product_lines.is_deleted = 0'),
    );

    if (options?.skip !== undefined) {
      qb.skip(options.skip);
    }
    if (options?.take !== undefined) {
      qb.take(options.take);
    }

    const [items, count] = await qb.getManyAndCount();

    return { count, items };
  }

  /**
   * Tìm Category theo tên.
   * TypeORM tự lọc bản ghi bị soft-delete (deleted_at IS NULL).
   * Dùng để kiểm tra tên category trùng lặp khi tạo mới.
   */
  async findByName(name: string): Promise<Category | null> {
    return this.categoriesRepo.findOne({ where: { name } });
  }
}
