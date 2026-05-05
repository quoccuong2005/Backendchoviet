import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Category } from './entities/category.entity';
import type { CategoriesRepositoryInterface } from './interfaces/categories.repository.interface';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService extends BaseServiceAbstract<Category> {
  // ─────────────────────────────────────────────────────────────
  // 5 method TỰ ĐỘNG CÓ từ BaseServiceAbstract (không viết lại):
  //   - this.create()        → gọi categories_repository.create()
  //   - this.findAll()       → gọi categories_repository.findAll()
  //   - this.findOne(id)     → gọi categories_repository.findOneById(id)
  //   - this.update(id, dto) → gọi categories_repository.update(id, dto)
  //   - this.remove(id)      → gọi categories_repository.softDelete(id)
  // ─────────────────────────────────────────────────────────────

  constructor(
    @Inject('CategoriesRepositoryInterface')
    private readonly categories_repository: CategoriesRepositoryInterface,
  ) {
    super(categories_repository);
  }

  /**
   * Tạo Category mới, kiểm tra tên không bị trùng
   */
  async createCategory(dto: CreateCategoryDto): Promise<Category> {
    const existing = await this.categories_repository.findByName(dto.name);
    if (existing)
      throw new ConflictException(`Category "${dto.name}" already exists`);
    return this.categories_repository.create(dto);
  }

  /**
   * Lấy chi tiết Category theo id, throw NotFoundException nếu không tồn tại
   */
  async getCategory(id: number): Promise<Category> {
    const category = await this.categories_repository.findOneById(id);
    if (!category) throw new NotFoundException(`Category #${id} not found`);
    return category;
  }

  /**
   * Cập nhật Category, kiểm tra tồn tại trước khi update
   */
  async updateCategory(id: number, dto: UpdateCategoryDto): Promise<Category> {
    // Kiểm tra category tồn tại
    const category = await this.categories_repository.findOneById(id);
    if (!category) throw new NotFoundException(`Category #${id} not found`);

    // Kiểm tra tên trùng lặp (nếu có thay đổi tên)
    if (dto.name && dto.name !== category.name) {
      const existing = await this.categories_repository.findByName(dto.name);
      if (existing)
        throw new ConflictException(`Category "${dto.name}" already exists`);
    }

    return this.categories_repository.update(id, dto);
  }

  /**
   * Xóa mềm Category theo id
   */
  async deleteCategory(id: number): Promise<void> {
    const category = await this.categories_repository.findOneById(id);
    if (!category) throw new NotFoundException(`Category #${id} not found`);
    await this.categories_repository.softDelete(id);
  }
}
