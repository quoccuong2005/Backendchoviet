export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

export const ROLES = {
  ADMIN: 'admin',
  USER: 'user',
} as const;

export const ORDER_STATUS = {
  PENDING_PAYMENT: 'pending_payment',
  PAID: 'paid',
  CONFIRMED: 'confirmed',
  SHIPPING: 'shipping',
  DELIVERED: 'delivered',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  RETURN_REQUESTED: 'return_requested',
  RETURNED: 'returned',
  REFUNDED: 'refunded',
} as const;

export type OrderStatus = (typeof ORDER_STATUS)[keyof typeof ORDER_STATUS];

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
} as const;

export const PAYMENT_METHOD = {
  COD: 'cod',
  VNPAY: 'vnpay',
} as const;

export const RETURN_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  COMPLETED: 'completed',
} as const;

export const VOUCHER_TYPE = {
  PERCENT: 'percent',
  FIXED: 'fixed',
} as const;

export const VOUCHER_SCOPE = {
  ALL: 'all',
  CATEGORY: 'category',
} as const;

export type VoucherScope = (typeof VOUCHER_SCOPE)[keyof typeof VOUCHER_SCOPE];

export const USER_VOUCHER_STATUS = {
  COLLECTED: 'collected',
  USED: 'used',
  EXPIRED: 'expired',
} as const;

export type UserVoucherStatus =
  (typeof USER_VOUCHER_STATUS)[keyof typeof USER_VOUCHER_STATUS];

export const REVIEW_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
} as const;

export const SORT_ORDER = {
  ASC: 'ASC',
  DESC: 'DESC',
} as const;
