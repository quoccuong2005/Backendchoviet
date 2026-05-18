import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { instanceToPlain } from 'class-transformer';
import { comparePassword } from '@/shared/utils/hash.util';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';
import { UsersService } from '../users/users.service';
import { AdminsService } from '../admins/admins.service';
import { RegisterDto } from './dto/register.dto';
import { RegisterAdminDto } from './dto/register-admin.dto';
import { LoginDto } from './dto/login.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { User } from '../users/entities/user.entity';
import { Admin } from '../admins/entities/admin.entity';
import { Permission } from '../permissions/entities/permission.entity';

export interface SessionResponse {
  sessionId: string;
  user: User;
}

export interface AdminSessionResponse {
  sessionId: string;
  user: Admin & { permissions: Permission[] };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly adminsService: AdminsService,
    private readonly cacheService: CacheService,
  ) {}

  async register(dto: RegisterDto): Promise<SessionResponse> {
    const user = await this.usersService.createUser(dto);
    const sessionId = await this.createSession(user);
    return { sessionId, user };
  }

  async registerAdmin(dto: RegisterAdminDto): Promise<AdminSessionResponse> {
    const created = await this.adminsService.createAdmin(dto);
    const admin =
      (await this.adminsService.findByIdWithRole(created.id)) ?? created;
    const sessionId = await this.createSession(admin, 'admin');
    return { sessionId, user: this.attachPermissions(admin) };
  }

  async login(dto: LoginDto): Promise<SessionResponse> {
    // Bước 1: Tìm user theo email hoặc username
    const user =
      (await this.usersService.findByEmail(dto.identifier)) ??
      (await this.usersService.findByUsername(dto.identifier));

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Bước 2: So sánh password với hash bcrypt trong DB
    const isMatch = await comparePassword(dto.password, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    // Bước 3: Tạo session Redis và trả về sessionId cho client
    const sessionId = await this.createSession(user);
    return { sessionId, user };
  }

  // Xóa session khỏi Redis — user-session vẫn giữ để các thiết bị khác còn dùng được
  async loginAdmin(dto: AdminLoginDto): Promise<AdminSessionResponse> {
    const found =
      (await this.adminsService.findByEmail(dto.identifier)) ??
      (await this.adminsService.findByUsername(dto.identifier));

    if (!found || !found.password) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isMatch = await comparePassword(dto.password, found.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    // Reload kèm role + permissions để FE có sẵn mảng permissions lưu vào Redux
    const admin =
      (await this.adminsService.findByIdWithRole(found.id)) ?? found;

    const sessionId = await this.createSession(admin, 'admin');
    return { sessionId, user: this.attachPermissions(admin) };
  }

  // Flatten role.permissions lên top-level `user.permissions` để FE check phân quyền
  // mà không phải lội qua user.role.permissions ở mọi nơi.
  attachPermissions(admin: Admin): Admin & { permissions: Permission[] } {
    const permissions = admin.role?.permissions ?? [];
    return Object.assign(admin, { permissions });
  }

  async logout(sessionId: string): Promise<void> {
    await this.cacheService.del(REDIS_KEYS.SESSION(sessionId));
  }

  async logoutAdmin(sessionId: string): Promise<void> {
    await this.cacheService.del(REDIS_KEYS.SESSION(sessionId));
  }

  private async createSession(
    entity: User | Admin,
    type: 'user' | 'admin' = 'user',
  ): Promise<string> {
    const currentTime = Date.now();
    const entityId = 'id' in entity ? entity.id : null;

    // MD5(entityId + currentTime)
    const hash = createHash('md5')
      .update(`${entityId}${currentTime}`)
      .digest('hex');

    // prefix_hash (admin_xxx, user_xxx)
    const sessionId = `${type}_${hash}`;

    const safeEntity = instanceToPlain(entity);

    await Promise.all([
      this.cacheService.set(
        REDIS_KEYS.SESSION(sessionId),
        String(entityId),
        REDIS_TTL.SESSION,
      ),
      this.cacheService.set(
        type === 'admin'
          ? REDIS_KEYS.ADMIN_SESSION(entityId!)
          : REDIS_KEYS.USER_SESSION(entityId!),
        JSON.stringify(safeEntity),
        REDIS_TTL.SESSION,
      ),
    ]);

    return sessionId;
  }
}
