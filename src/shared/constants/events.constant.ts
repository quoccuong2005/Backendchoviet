export const EVENTS = {
  // Order
  ORDER_PLACED: 'order.placed',
  ORDER_CONFIRMED: 'order.confirmed',
  ORDER_SHIPPED: 'order.shipped',
  ORDER_DELIVERED: 'order.delivered',
  ORDER_COMPLETED: 'order.completed',
  ORDER_CANCELLED: 'order.cancelled',

  // Payment
  PAYMENT_SUCCESS: 'payment.success',
  PAYMENT_FAILED: 'payment.failed',

  // Return
  RETURN_REQUESTED: 'return.requested',
  RETURN_APPROVED: 'return.approved',
  RETURN_REJECTED: 'return.rejected',

  // User
  USER_REGISTERED: 'user.registered',
  USER_PASSWORD_RESET: 'user.password_reset',

  // Review
  REVIEW_SUBMITTED: 'review.submitted',

  // Voucher / Product (notification feature)
  VOUCHER_CREATED: 'voucher.created',
  PRODUCT_CREATED: 'product.created',
} as const;

export type AppEvent = (typeof EVENTS)[keyof typeof EVENTS];
