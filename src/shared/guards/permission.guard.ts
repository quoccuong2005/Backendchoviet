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
    const user = request.user as Record<string, unknown>;

    // Super admin bypasses all permission checks
    if (user?.id === SUPER_ADMIN_ID) return true;
    if ((user?.role as Record<string, unknown>)?.id === SUPER_ADMIN_ID)
      return true;

    const targetMethod = request.method as string;
    const targetPath = request.route?.path as string;

    const role = user?.role as Record<string, unknown> | undefined;
    const permissions =
      (role?.permissions as Array<{ method: string; api_path: string }>) ?? [];

    const hasPermission = permissions.find(
      (p) => p.method === targetMethod && p.api_path === targetPath,
    );

    if (!hasPermission) {
      throw new ForbiddenException('Forbidden resource');
    }

    return true;
  }
}
