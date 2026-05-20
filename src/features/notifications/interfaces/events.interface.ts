/**
 * Event payload interfaces — listener consume các kiểu này.
 * Tên event string nằm ở `@/shared/constants/events.constant.ts` (EVENTS).
 */

export interface OrderPlacedEvent {
  orderId: number;
  userId: number;
  total: number;
}

/**
 * Payload chung cho 5 status change event:
 * order.confirmed, order.shipped, order.delivered, order.completed, order.cancelled
 */
export interface OrderStatusChangedEvent {
  orderId: number;
  userId: number;
  status: string; // ORDER_STATUS value (vd 'confirmed', 'shipping', ...)
  cancelReason?: string;
}

export interface VoucherCreatedEvent {
  voucherId: number;
  voucherCode: string;
  discountValue: number;
}

export interface ProductCreatedEvent {
  productId: number;
  name: string;
}
