import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from '@/shared/decorators/public.decorator';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector, // Đọc metadata (@Public) từ route/controller
    private readonly cacheService: CacheService,
  ) {}

  // canActivate: NestJS gọi hàm này trước mỗi request để quyết định cho đi tiếp hay block
  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Bước 1: Kiểm tra route có @Public() không → nếu có thì bỏ qua xác thực
    // getAllAndOverride: lấy metadata, ưu tiên handler (method) hơn class
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(), // Cấp độ method — ví dụ: @Post('login')
      context.getClass(), // Cấp độ class  — ví dụ: @Controller('auth')
    ]);
    if (isPublic) return true;

    // Bước 2: Lấy sessionId từ header x-auth-signature
    const request = context.switchToHttp().getRequest();
    const sessionId: string | undefined = request.headers['x-auth-signature'];

    if (!sessionId) {
      throw new UnauthorizedException('UNAUTHORIZED');
    }

    // Bước 3: Phân biệt session type từ prefix (admin_xxx hoặc user_xxx)
    const sessionType = sessionId.startsWith('admin_') ? 'admin' : 'user';
    const entityId = await this.cacheService.get(REDIS_KEYS.SESSION(sessionId));
    if (!entityId) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    // Bước 4: Lấy profile theo loại session
    const profileKey =
      sessionType === 'admin'
        ? REDIS_KEYS.ADMIN_SESSION(Number(entityId))
        : REDIS_KEYS.USER_SESSION(Number(entityId));

    const userJson = await this.cacheService.get(profileKey);
    if (!userJson) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    // Bước 5: Gia hạn TTL (sliding expiry)
    await Promise.all([
      this.cacheService.expire(
        REDIS_KEYS.SESSION(sessionId),
        REDIS_TTL.SESSION,
      ),
      this.cacheService.expire(profileKey, REDIS_TTL.SESSION),
    ]);

    // Bước 6: Gắn user vào request để Controller đọc qua @CurrentUser()
    request.user = JSON.parse(userJson);
    return true;
  }
}
