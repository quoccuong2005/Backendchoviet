import { BadRequestException } from '@nestjs/common';
import { ORDER_STATUS, OrderStatus } from '@/shared/constants/app.constant';
import { ERROR_CODES } from '@/shared/constants/error-codes.constant';

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [ORDER_STATUS.PENDING_PAYMENT]: [ORDER_STATUS.PAID, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PAID]:            [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]:       [ORDER_STATUS.SHIPPING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.SHIPPING]:        [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]:       [ORDER_STATUS.COMPLETED, ORDER_STATUS.RETURN_REQUESTED],
  [ORDER_STATUS.COMPLETED]:       [],
  [ORDER_STATUS.CANCELLED]:       [],
  [ORDER_STATUS.RETURN_REQUESTED]:[ORDER_STATUS.RETURNED, ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.RETURNED]:        [ORDER_STATUS.REFUNDED],
  [ORDER_STATUS.REFUNDED]:        [],
};

export function assertTransition(from: OrderStatus, to: OrderStatus): void {
  const allowed = ALLOWED_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new BadRequestException({
      message: `Không thể chuyển trạng thái đơn hàng từ "${from}" sang "${to}"`,
      error: ERROR_CODES.ORDER_INVALID_STATUS_TRANSITION,
    });
  }
}
