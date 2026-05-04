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

    // Bước 3: Tra cứu session trong Redis — session:{sessionId} → userId
    const userId = await this.cacheService.get(REDIS_KEYS.SESSION(sessionId));
    if (!userId) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    // Bước 4: Lấy user profile đã cache — user-session:{userId} → JSON string
    const userJson = await this.cacheService.get(
      REDIS_KEYS.USER_SESSION(Number(userId)),
    );
    if (!userJson) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    // Bước 5: Gia hạn TTL (sliding expiry) — user hoạt động liên tục sẽ không bị logout
    await Promise.all([
      this.cacheService.expire(
        REDIS_KEYS.SESSION(sessionId),
        REDIS_TTL.SESSION,
      ),
      this.cacheService.expire(
        REDIS_KEYS.USER_SESSION(Number(userId)),
        REDIS_TTL.USER_SESSION,
      ),
    ]);

    // Bước 6: Gắn user vào request để Controller đọc qua @CurrentUser()
    request.user = JSON.parse(userJson);
    return true;
  }
}
