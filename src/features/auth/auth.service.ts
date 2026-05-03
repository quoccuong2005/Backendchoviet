import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { instanceToPlain } from 'class-transformer';
import { comparePassword } from '@/shared/utils/hash.util';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS, REDIS_TTL } from '@/shared/constants/redis-keys.constant';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { User } from '../users/entities/user.entity';

export interface SessionResponse {
  sessionId: string;
  user: User;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly cacheService: CacheService,
  ) {}

  // Delegate hoàn toàn cho UsersService để tuân thủ chain BaseService → BaseRepository
  async register(dto: RegisterDto): Promise<User> {
    return this.usersService.createUser(dto);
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
  async logout(sessionId: string): Promise<void> {
    await this.cacheService.del(REDIS_KEYS.SESSION(sessionId));
  }

  private async createSession(user: User): Promise<string> {
    // randomUUID: tạo UUID v4 ngẫu nhiên làm session identifier
    const sessionId = randomUUID();

    // instanceToPlain: chuyển class instance → plain object, tự động loại bỏ các field
    // có @Exclude() như password, gg_id, fb_id ở user.entity.ts trước khi lưu vào Redis
    const safeUser = instanceToPlain(user);

    // Lưu 2 keys song song:
    //   session:{sessionId}    → userId  (để guard tra cứu nhanh)
    //   user-session:{userId}  → profile JSON (để guard đọc thông tin user)
    await Promise.all([
      this.cacheService.set(
        REDIS_KEYS.SESSION(sessionId),
        String(user.id),
        REDIS_TTL.SESSION,
      ),
      this.cacheService.set(
        REDIS_KEYS.USER_SESSION(user.id),
        JSON.stringify(safeUser),
        REDIS_TTL.USER_SESSION,
      ),
    ]);

    return sessionId;
  }
}
