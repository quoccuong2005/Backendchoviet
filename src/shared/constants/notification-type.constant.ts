export const NOTIFICATION_TYPE = {
  ORDER_PLACED: 'ORDER_PLACED',
  VOUCHER_NEW: 'VOUCHER_NEW',
  PRODUCT_NEW: 'PRODUCT_NEW',
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPE)[keyof typeof NOTIFICATION_TYPE];
