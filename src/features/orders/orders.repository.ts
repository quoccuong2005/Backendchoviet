import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { Order } from './entities/order.entity';
import { OrdersRepositoryInterface } from './interfaces/orders.repository.interface';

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
      order: { created_at: 'DESC' },
    });
  }

  async findOneByIdWithItems(id: number): Promise<Order | null> {
    return this.orders_repo.findOne({
      where: { id, is_deleted: 0 },
      relations: ['items', 'items.product'],
    });
  }
}
