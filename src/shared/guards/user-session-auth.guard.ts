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
export class UserSessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly cacheService: CacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const sessionId: string | undefined = request.headers['x-auth-signature'];

    if (!sessionId) {
      throw new UnauthorizedException('UNAUTHORIZED');
    }

    if (!sessionId.startsWith('user_')) {
      throw new UnauthorizedException('WRONG_SESSION_TYPE');
    }

    const entityId = await this.cacheService.get(REDIS_KEYS.SESSION(sessionId));
    if (!entityId) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    const profileKey = REDIS_KEYS.USER_SESSION(Number(entityId));
    const userJson = await this.cacheService.get(profileKey);
    if (!userJson) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    await Promise.all([
      this.cacheService.expire(
        REDIS_KEYS.SESSION(sessionId),
        REDIS_TTL.SESSION,
      ),
      this.cacheService.expire(profileKey, REDIS_TTL.SESSION),
    ]);

    request.user = JSON.parse(userJson);
    return true;
  }
}
