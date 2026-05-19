export const QUEUE_NAMES = {
  EMAIL_OTP: 'email-otp',
  EMAIL_ORDER: 'email-order',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];
