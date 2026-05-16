import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { ProductLine } from './entities/product-line.entity';
import { ProductLinesRepositoryInterface } from './interfaces/product-lines.repository.interface';
import { FilterProductLineDto } from './dto/filter-product-line.dto';

@Injectable()
export class ProductLinesRepository
  extends BaseRepositoryAbstract<ProductLine>
  implements ProductLinesRepositoryInterface
{
  constructor(
    @InjectRepository(ProductLine)
    private readonly productLinesRepo: Repository<ProductLine>,
  ) {
    super(productLinesRepo);
  }

  /**
   * Lấy chi tiết ProductLine kèm các relations: category, products (SKU), images.
   * TypeORM tự lọc soft-deleted rows qua @DeleteDateColumn() (deleted_at IS NULL).
   * Dùng cho endpoint GET /products/:id
   */
  async findByIdWithRelations(id: number): Promise<ProductLine | null> {
    const productLine = await this.productLinesRepo
      .createQueryBuilder('pl')
      .leftJoinAndSelect('pl.category', 'category')
      .leftJoinAndSelect('pl.products', 'products', 'products.is_deleted = 0')
      .leftJoin('pl.images', 'images', 'images.is_deleted = 0')
      .addSelect(['images.id', 'images.url', 'images.sort_order'])
      .where('pl.id = :id', { id })
      .orderBy('images.sort_order', 'ASC')
      .getOne();

    if (!productLine) return null;

    return {
      ...productLine,
      images: productLine.images?.map((image) => ({
        id: image.id,
        url: image.url,
        sort_order: image.sort_order,
      })),
    } as ProductLine;
  }

  /**
   * Lấy danh sách ProductLine theo category_id.
   * TypeORM tự lọc bản ghi bị soft-delete (deleted_at IS NOT NULL).
   */
  async findByCategoryId(categoryId: number): Promise<ProductLine[]> {
    return this.productLinesRepo.find({
      where: { category_id: categoryId },
      order: { id: 'DESC' },
    });
  }

  /**
   * Lọc và tìm kiếm danh sách ProductLine có phân trang
   */
  async findAllWithFilters(
    filters: FilterProductLineDto,
  ): Promise<{ data: ProductLine[]; total: number }> {
    const query = this.productLinesRepo
      .createQueryBuilder('pl')
      // Lấy thêm relations để FE có thể hiển thị ảnh đại diện và đếm số variants
      .leftJoin('pl.images', 'images', 'images.is_deleted = 0')
      .addSelect(['images.id', 'images.url', 'images.sort_order']);
    // .leftJoinAndSelect('pl.products', 'products');

    // Lọc theo category
    if (filters.category_id) {
      query.andWhere('pl.category_id = :categoryId', {
        categoryId: filters.category_id,
      });
    }

    // Lọc theo từ khóa (name hoặc description)
    if (filters.keyword) {
      query.andWhere(
        '(pl.name LIKE :keyword OR pl.description LIKE :keyword)',
        { keyword: `%${filters.keyword}%` },
      );
    }

    // Lọc theo is_featured
    if (filters.is_featured !== undefined) {
      query.andWhere('pl.is_featured = :is_featured', {
        is_featured: filters.is_featured,
      });
    }

    // Sắp xếp
    const sortField = filters.sort || 'id';
    const sortOrder = filters.order || 'DESC';
    query.orderBy(`pl.${sortField}`, sortOrder);

    // Xử lý relation sorting nếu lấy id ASC/DESC để đảm bảo image đầu tiên là ảnh chính
    query.addOrderBy('images.sort_order', 'ASC');

    // Phân trang
    query.skip(filters.skip).take(filters.limit);

    const [data, total] = await query.getManyAndCount();

    const trimmed = data.map((productLine) => ({
      ...productLine,
      images: productLine.images?.map((image) => ({
        id: image.id,
        url: image.url,
        sort_order: image.sort_order,
      })),
    }));

    return { data: trimmed as ProductLine[], total };
  }

  async incrementViewCount(id: number): Promise<void> {
    await this.productLinesRepo.increment({ id }, 'view_count', 1);
  }

  async incrementRating(id: number, rate: number): Promise<void> {
    await this.productLinesRepo
      .createQueryBuilder()
      .update(ProductLine)
      .set({
        rate_total: () => `rate_total + ${rate}`,
        rate_count: () => `rate_count + 1`,
      })
      .where('id = :id', { id })
      .execute();
  }
}
