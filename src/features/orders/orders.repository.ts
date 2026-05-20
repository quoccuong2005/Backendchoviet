import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Order } from './entities/order.entity';
import { OrdersRepositoryInterface } from './interfaces/orders.repository.interface';
import { FilterOrderDto } from './dto/filter-order.dto';

@Injectable()
export class OrdersRepository
  extends BaseRepositoryAbstract<Order>
  implements OrdersRepositoryInterface
{
  constructor(
    @InjectRepository(Order)
    private readonly orders_repo: Repository<Order>,
  ) {
    super(orders_repo);
  }

  async findByUser(userId: number): Promise<Order[]> {
    return this.orders_repo.find({
      where: { user_id: userId, is_deleted: 0 },
      // Load relations để FE list hiển thị được ảnh + thông tin item.
      // images là gallery của ProductLine — ảnh thực sự nằm ở đây
      // (product.image_url thường rỗng cho variant SKU).
      relations: [
        'items',
        'items.product',
        'items.product.product_line',
        'items.product.product_line.images',
      ],
      order: { created_at: 'DESC' },
    });
  }

  async findOneByIdWithItems(id: number): Promise<Order | null> {
    return this.orders_repo.findOne({
      where: { id, is_deleted: 0 },
      relations: [
        'items',
        'items.product',
        'items.product.product_line',
        'items.product.product_line.images', // ← thêm: gallery ảnh thật
        'user',
      ],
    });
  }

  async findAllWithFilters(
    filters: FilterOrderDto,
  ): Promise<{ data: Order[]; total: number }> {
    const query = this.orders_repo
      .createQueryBuilder('o')
      .leftJoin('o.user', 'user')
      .addSelect(['user.id', 'user.name', 'user.email'])
      .where('o.is_deleted = 0');

    if (filters.status) {
      query.andWhere('o.status = :status', { status: filters.status });
    }

    if (filters.user_id) {
      query.andWhere('o.user_id = :userId', { userId: filters.user_id });
    }

    const sortField = filters.sort || 'created_at';
    const sortOrder = filters.order || 'DESC';
    query.orderBy(`o.${sortField}`, sortOrder);

    query.skip(filters.skip).take(filters.limit);

    const [data, total] = await query.getManyAndCount();
    return { data, total };
  }
}
