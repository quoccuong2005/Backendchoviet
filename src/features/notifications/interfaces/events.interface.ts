/**
 * Event payload interfaces — listener consume các kiểu này.
 * Tên event string nằm ở `@/shared/constants/events.constant.ts` (EVENTS).
 */

export interface OrderPlacedEvent {
  orderId: number;
  userId: number;
  total: number;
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
