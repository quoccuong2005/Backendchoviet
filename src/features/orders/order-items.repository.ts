import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { OrderItem } from './entities/order-item.entity';
import { OrderItemsRepositoryInterface } from './interfaces/order-items.repository.interface';

@Injectable()
export class OrderItemsRepository
  extends BaseRepositoryAbstract<OrderItem>
  implements OrderItemsRepositoryInterface
{
  constructor(
    @InjectRepository(OrderItem)
    private readonly order_items_repo: Repository<OrderItem>,
  ) {
    super(order_items_repo);
  }
}
