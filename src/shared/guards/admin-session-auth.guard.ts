import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { instanceToPlain } from 'class-transformer';
import { IS_PUBLIC_KEY } from '@/shared/decorators/public.decorator';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';
import { AdminsService } from '@/features/admins/admins.service';

@Injectable()
export class AdminSessionAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly cacheService: CacheService,
    private readonly adminsService: AdminsService,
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

    if (!sessionId.startsWith('admin_')) {
      throw new UnauthorizedException('WRONG_SESSION_TYPE');
    }

    const entityId = await this.cacheService.get(REDIS_KEYS.SESSION(sessionId));
    if (!entityId) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    // Extend TTL for session key (sliding expiry)
    await this.cacheService.expire(
      REDIS_KEYS.SESSION(sessionId),
      REDIS_TTL.SESSION,
    );

    // Load admin with role + permissions from DB for real-time RBAC
    const admin = await this.adminsService.findByIdWithRole(Number(entityId));
    if (!admin) {
      throw new UnauthorizedException('SESSION_EXPIRED');
    }

    request.user = instanceToPlain(admin);
    return true;
  }
}
