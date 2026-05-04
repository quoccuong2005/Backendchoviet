import { SetMetadata } from '@nestjs/common';

// Dùng hằng số chung để cả Decorator và Guard đọc cùng một key, tránh gõ sai chuỗi
export const IS_PUBLIC_KEY = 'isPublic';

// SetMetadata: gắn metadata lên route handler hoặc controller class.
// SessionAuthGuard sẽ đọc metadata này qua Reflector để quyết định bỏ qua xác thực.
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
