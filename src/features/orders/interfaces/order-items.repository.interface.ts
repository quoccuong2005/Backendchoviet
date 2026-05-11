import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { OrderItem } from '../entities/order-item.entity';

export interface OrderItemsRepositoryInterface extends BaseRepositoryInterface<OrderItem> {}
