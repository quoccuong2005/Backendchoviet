import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { SUPER_ADMIN_ID } from '@/shared/constants/admin.constant';

@Injectable()
export class PermissionGuard implements CanActivate {
  private readonly logger = new Logger(PermissionGuard.name);

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as Record<string, unknown> | undefined;

    const rawMethod = request.method as string;
    const rawRoutePath = (request.route?.path as string) ?? '';
    const rawUrl = (request.originalUrl ?? request.url) as string;

    this.logger.debug(
      `[GUARD-IN] ${rawMethod} ${rawUrl} | route.path="${rawRoutePath}" | user.id=${String(user?.id)} role.id=${(user?.role as any)?.id} role.name=${(user?.role as any)?.name}`,
    );

    if (!user) {
      this.logger.warn(
        `[GUARD-DENY] no user on request for ${rawMethod} ${rawUrl}`,
      );
      throw new ForbiddenException('FORBIDDEN_NO_USER');
    }

    // Coerce in case DB driver returns id as string (BIGINT etc.)
    if (Number(user.id) === SUPER_ADMIN_ID) {
      this.logger.debug(
        `[GUARD-ALLOW] SUPER_ADMIN bypass user.id=${String(user.id)}`,
      );
      return true;
    }

    const role = user.role as
      | {
          id?: number;
          name?: string;
          is_active?: number;
          permissions?: Array<{ method: string; api_path: string }>;
        }
      | undefined;

    if (!role) {
      this.logger.warn(
        `[GUARD-DENY] user.id=${String(user.id)} has no role attached. Keys on user: ${Object.keys(user).join(',')}`,
      );
      throw new ForbiddenException('FORBIDDEN_NO_ROLE');
    }
    if (role.is_active !== 1) {
      this.logger.warn(
        `[GUARD-DENY] role.id=${role.id} name="${role.name}" is_active=${role.is_active} (type=${typeof role.is_active})`,
      );
      throw new ForbiddenException('FORBIDDEN_ROLE_INACTIVE');
    }

    const targetMethod = rawMethod;
    const targetPath = this.normalizePath(rawRoutePath);
    const permissions = role.permissions ?? [];

    this.logger.debug(
      `[GUARD-MATCH] target=${targetMethod} ${targetPath} | role has ${permissions.length} permissions`,
    );

    const sameMethodPerms = permissions.filter(
      (p) => p.method === targetMethod,
    );
    this.logger.debug(
      `[GUARD-MATCH] candidates with method=${targetMethod}: ${
        sameMethodPerms
          .map((p) => `"${p.api_path}" -> "${this.normalizePath(p.api_path)}"`)
          .join(' | ') || '(none)'
      }`,
    );

    const hasPermission = permissions.some(
      (p) =>
        p.method === targetMethod &&
        this.normalizePath(p.api_path) === targetPath,
    );

    if (!hasPermission) {
      this.logger.warn(
        `[GUARD-DENY] role.id=${role.id} name="${role.name}" missing permission for ${targetMethod} ${targetPath} (rawRoute="${rawRoutePath}", rawUrl="${rawUrl}")`,
      );
      throw new ForbiddenException(
        `FORBIDDEN_NO_PERMISSION: ${targetMethod} ${targetPath}`,
      );
    }

    this.logger.debug(
      `[GUARD-ALLOW] role.id=${role.id} name="${role.name}" matched ${targetMethod} ${targetPath}`,
    );
    return true;
  }

  // Strip global prefix /api/v{n} to make matching prefix-agnostic.
  // Permissions can be seeded with or without "/api/v1" and still match.
  private normalizePath(path: string): string {
    if (!path) return '';
    return path.replace(/^\/api(\/v\d+)?/, '') || '/';
  }
}
