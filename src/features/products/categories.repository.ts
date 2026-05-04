import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Category } from './entities/category.entity';
import { CategoriesRepositoryInterface } from './interfaces/categories.repository.interface';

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
   * Tìm Category theo tên.
   * TypeORM tự lọc bản ghi bị soft-delete (deleted_at IS NULL).
   * Dùng để kiểm tra tên category trùng lặp khi tạo mới.
   */
  async findByName(name: string): Promise<Category | null> {
    return this.categoriesRepo.findOne({ where: { name } });
  }
}
