import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Queue } from 'bullmq';
import { createHash, randomInt } from 'crypto';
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
import { VerifyOtpDto } from './dto/verify-otp.dto';
import { User } from '../users/entities/user.entity';
import { Admin } from '../admins/entities/admin.entity';
import { Permission } from '../permissions/entities/permission.entity';
import {
  EMAIL_OTP_JOB,
  EMAIL_OTP_QUEUE,
} from '../../shared/constants/auth.constants';

export interface SessionResponse {
  sessionId: string;
  user: User;
}

export interface AdminSessionResponse {
  sessionId: string;
  user: Admin & { permissions: Permission[] };
}

export interface RegisterOtpResponse {
  email: string;
  expiresIn: number;
  resendCooldown: number;
}

const OTP_MAX_ATTEMPTS = 5;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly adminsService: AdminsService,
    private readonly cacheService: CacheService,
    @Inject(EMAIL_OTP_QUEUE)
    private readonly emailOtpQueue: Queue,
  ) {}

  async register(dto: RegisterDto): Promise<RegisterOtpResponse> {
    const user = await this.usersService.createOrUpdateUnverifiedUser(dto);
    const email = this.normalizeEmail(user.email);

    await this.enqueueOtpEmail(email);

    return {
      email,
      expiresIn: REDIS_TTL.EMAIL_OTP,
      resendCooldown: REDIS_TTL.EMAIL_OTP_RESEND,
    };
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

    if (user.is_verified === 0) {
      throw new UnauthorizedException('Email not verified');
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

  async verifyOtp(dto: VerifyOtpDto): Promise<SessionResponse> {
    const email = this.normalizeEmail(dto.email);
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const cachedOtp = await this.cacheService.get(REDIS_KEYS.EMAIL_OTP(email));
    if (!cachedOtp) {
      throw new BadRequestException('OTP expired or invalid');
    }

    if (dto.otp !== cachedOtp) {
      const attempts = await this.incrementOtpAttempts(email);
      if (attempts >= OTP_MAX_ATTEMPTS) {
        await this.clearOtpKeys(email);
        throw new BadRequestException('OTP expired or invalid');
      }
      throw new BadRequestException('Invalid OTP');
    }

    await this.clearOtpKeys(email);

    const verifiedUser =
      user.is_verified === 1
        ? user
        : await this.usersService.markVerified(user.id);

    const sessionId = await this.createSession(verifiedUser);
    return { sessionId, user: verifiedUser };
  }

  async logout(sessionId: string): Promise<void> {
    await this.cacheService.del(REDIS_KEYS.SESSION(sessionId));
  }

  async logoutAdmin(sessionId: string): Promise<void> {
    await this.cacheService.del(REDIS_KEYS.SESSION(sessionId));
  }

  private async enqueueOtpEmail(email: string): Promise<void> {
    const resendKey = REDIS_KEYS.EMAIL_OTP_RESEND(email);
    const resendBlocked = await this.cacheService.exists(resendKey);

    if (resendBlocked) {
      throw new HttpException(
        'OTP already sent. Please wait before requesting again',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const otp = this.generateOtp();
    await Promise.all([
      this.cacheService.set(
        REDIS_KEYS.EMAIL_OTP(email),
        otp,
        REDIS_TTL.EMAIL_OTP,
      ),
      this.cacheService.set(
        REDIS_KEYS.EMAIL_OTP_ATTEMPTS(email),
        '0',
        REDIS_TTL.EMAIL_OTP_ATTEMPTS,
      ),
      this.cacheService.set(resendKey, '1', REDIS_TTL.EMAIL_OTP_RESEND),
    ]);

    const expiresInMinutes = Math.ceil(REDIS_TTL.EMAIL_OTP / 60);

    await this.emailOtpQueue.add(
      EMAIL_OTP_JOB,
      { email, otp, expiresInMinutes },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    );
  }

  private async incrementOtpAttempts(email: string): Promise<number> {
    const attemptsKey = REDIS_KEYS.EMAIL_OTP_ATTEMPTS(email);
    const attempts = await this.cacheService.incr(attemptsKey);

    if (attempts === 1) {
      await this.cacheService.expire(attemptsKey, REDIS_TTL.EMAIL_OTP_ATTEMPTS);
    }

    return attempts;
  }

  private async clearOtpKeys(email: string): Promise<void> {
    await Promise.all([
      this.cacheService.del(REDIS_KEYS.EMAIL_OTP(email)),
      this.cacheService.del(REDIS_KEYS.EMAIL_OTP_ATTEMPTS(email)),
      this.cacheService.del(REDIS_KEYS.EMAIL_OTP_RESEND(email)),
    ]);
  }

  private generateOtp(): string {
    return randomInt(100000, 1000000).toString();
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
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
