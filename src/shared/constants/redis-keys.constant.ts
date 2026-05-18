export const REDIS_KEYS = {
  // Auth
  REFRESH_TOKEN: (userId: number) => `auth:refresh_token:${userId}`,
  EMAIL_OTP: (email: string) => `auth:otp:${email}`,
  EMAIL_OTP_ATTEMPTS: (email: string) => `auth:otp_attempts:${email}`,
  EMAIL_OTP_RESEND: (email: string) => `auth:otp_resend:${email}`,
  RESET_PASSWORD_TOKEN: (token: string) => `auth:reset_pwd:${token}`,

  // Product
  PRODUCT_VIEW_COUNT: (productId: number) => `product:view_count:${productId}`,
  PRODUCT_SOLD_COUNT: (productId: number) => `product:sold_count:${productId}`,
  PRODUCT_DETAIL_CACHE: (productId: number) => `product:detail:${productId}`,
  PRODUCT_LIST_CACHE: (page: number, limit: number) =>
    `product:list:${page}:${limit}`,

  // Voucher
  VOUCHER_USAGE: (voucherId: number) => `voucher:usage:${voucherId}`,
  VOUCHER_USER_USED: (voucherId: number, userId: number) =>
    `voucher:used:${voucherId}:${userId}`,
  VOUCHER_LOCK: (voucherId: number) => `voucher:lock:${voucherId}`,
  VOUCHER_REMAINING: (voucherId: number) => `voucher:remaining:${voucherId}`,

  // Order
  ORDER_LOCK: (orderId: number) => `order:lock:${orderId}`,

  // Cart
  CART: (userId: number) => `cart:${userId}`,
  CART_ITEM: (userId: number, productId: number) =>
    `cart:${userId}:${productId}`,

  // Wishlist
  WISHLIST_SHARE: (token: string) => `wishlist:share:${token}`,

  // Rate limiting
  RATE_LIMIT: (ip: string, endpoint: string) => `rate_limit:${ip}:${endpoint}`,

  // Session
  SESSION: (sessionId: string) => `session:${sessionId}`,
  USER_SESSION: (userId: number) => `session:user:${userId}`,
  ADMIN_SESSION: (adminId: number) => `session:admin:${adminId}`,
} as const;

export const REDIS_TTL = {
  REFRESH_TOKEN: 7 * 24 * 60 * 60, // 7 days
  EMAIL_OTP: 5 * 60, // 5 minutes
  EMAIL_OTP_ATTEMPTS: 5 * 60, // 5 minutes
  EMAIL_OTP_RESEND: 60, // 1 minute
  RESET_PASSWORD_TOKEN: 15 * 60, // 15 minutes
  PRODUCT_DETAIL_CACHE: 10 * 60, // 10 minutes
  PRODUCT_LIST_CACHE: 5 * 60, // 5 minutes
  VOUCHER_LOCK: 30, // 30 seconds (atomic lock)
  VOUCHER_REMAINING: 5 * 60, // 5 minutes
  ORDER_LOCK: 60, // 60 seconds
  RATE_LIMIT: 60, // 1 minute
  SESSION: 7 * 24 * 60 * 60, // 7 days (sliding)
  USER_SESSION: 7 * 24 * 60 * 60, // 7 days (sliding)
  CART: 30 * 24 * 60 * 60, // 30 days (sliding — reset on every interaction)
  WISHLIST_SHARE: 30 * 24 * 60 * 60, // 30 days
} as const;
