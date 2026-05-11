import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Order } from '../entities/order.entity';

export interface OrdersRepositoryInterface extends BaseRepositoryInterface<Order> {
  findByUser(userId: number): Promise<Order[]>;
  findOneByIdWithItems(id: number): Promise<Order | null>;
}
