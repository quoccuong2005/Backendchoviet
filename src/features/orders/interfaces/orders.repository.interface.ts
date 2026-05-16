import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Order } from '../entities/order.entity';
import { FilterOrderDto } from '../dto/filter-order.dto';

export interface OrdersRepositoryInterface
  extends BaseRepositoryInterface<Order> {
  findByUser(userId: number): Promise<Order[]>;
  findOneByIdWithItems(id: number): Promise<Order | null>;
  findAllWithFilters(
    filters: FilterOrderDto,
  ): Promise<{ data: Order[]; total: number }>;
}
