import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { SUPER_ADMIN_ID } from '@/shared/constants/admin.constant';

@Injectable()
export class PermissionGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user as Record<string, unknown> | undefined;

    if (user?.id === SUPER_ADMIN_ID) return true;

    const role = user?.role as
      | {
          id?: number;
          is_active?: number;
          permissions?: Array<{ method: string; api_path: string }>;
        }
      | undefined;

    if (!role || role.is_active !== 1) {
      throw new ForbiddenException('Forbidden resource');
    }

    const targetMethod = request.method as string;
    const targetPath = this.normalizePath(request.route?.path as string);
    const permissions = role.permissions ?? [];

    const hasPermission = permissions.some(
      (p) =>
        p.method === targetMethod &&
        this.normalizePath(p.api_path) === targetPath,
    );

    if (!hasPermission) {
      throw new ForbiddenException('Forbidden resource');
    }

    return true;
  }

  // Strip global prefix /api/v{n} to make matching prefix-agnostic.
  // Permissions can be seeded with or without "/api/v1" and still match.
  private normalizePath(path: string): string {
    if (!path) return '';
    return path.replace(/^\/api(\/v\d+)?/, '') || '/';
  }
}
