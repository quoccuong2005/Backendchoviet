import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { comparePassword, hashPassword } from '@/shared/utils/hash.util';
import { CacheService } from '@/core/cache/cache.service';
import { REDIS_KEYS } from '@/shared/constants/redis-keys.constant';
import { User } from './entities/user.entity';
import type { UsersRepositoryInterface } from './interfaces/users.repository.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService extends BaseServiceAbstract<User> {
  // ─────────────────────────────────────────────────────────────
  // 7 method TỰ ĐỘNG CÓ từ BaseServiceAbstract (không viết lại):
  //   - this.create()        → gọi users_repository.create()
  //   - this.findAll()       → gọi users_repository.findAll()
  //   - this.findOne(id)     → gọi users_repository.findOneById(id)
  //   - this.update(id, dto) → gọi users_repository.update(id, dto)
  //   - this.remove(id)      → gọi users_repository.softDelete(id)
  // ─────────────────────────────────────────────────────────────

  // Method riêng thêm vào (business logic của User):
  constructor(
    // @Inject với token string vì UsersRepository được đăng ký qua { provide: 'UsersRepositoryInterface' }
    @Inject('UsersRepositoryInterface')
    private readonly users_repository: UsersRepositoryInterface,
    private readonly cacheService: CacheService,
  ) {
    // Truyền repository lên BaseServiceAbstract để dùng các method CRUD chung (findAll, findOne...)
    super(users_repository); // ← GỌI CONSTRUCTOR CỦA PARENT
  }

  async createUser(dto: CreateUserDto): Promise<User> {
    // Bước 1: Kiểm tra email và username trùng lặp song song để giảm latency
    const [existingEmail, existingUsername] = await Promise.all([
      this.users_repository.findByEmail(dto.email),
      this.users_repository.findByUsername(dto.username),
    ]);

    if (existingEmail) throw new ConflictException('Email already in use');
    if (existingUsername) throw new ConflictException('Username already taken');

    // Bước 2: Hash password trước khi lưu — không bao giờ lưu plain text
    const hashed = await hashPassword(dto.password);

    // Bước 3: Tạo user qua repository (theo chain BaseService → BaseRepository → TypeORM)
    return this.users_repository.create({
      ...dto,
      password: hashed,
      is_verified: 1,
    });
  }

  async createOrUpdateUnverifiedUser(dto: CreateUserDto): Promise<User> {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim();

    const [existingEmail, existingUsername] = await Promise.all([
      this.users_repository.findByEmail(email),
      this.users_repository.findByUsername(username),
    ]);

    if (existingEmail && existingEmail.is_verified !== 0) {
      throw new ConflictException('Email already in use');
    }

    const hashed = await hashPassword(dto.password);

    if (existingEmail && existingEmail.is_verified === 0) {
      if (existingUsername && existingUsername.id !== existingEmail.id) {
        throw new ConflictException('Username already taken');
      }

      return this.users_repository.update(existingEmail.id, {
        ...dto,
        email,
        username,
        password: hashed,
        is_verified: 0,
      } as Partial<User>);
    }

    if (existingUsername) {
      throw new ConflictException('Username already taken');
    }

    return this.users_repository.create({
      ...dto,
      email,
      username,
      password: hashed,
      is_verified: 0,
    });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.users_repository.findByEmail(email);
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.users_repository.findByUsername(username);
  }

  async getProfile(id: number): Promise<User> {
    const user = await this.users_repository.findOneById(id);
    if (!user) throw new NotFoundException(`User #${id} not found`);
    return user;
  }

  async updateProfile(id: number, dto: UpdateUserDto): Promise<User> {
    const user = await this.users_repository.findOneById(id);
    if (!user) throw new NotFoundException(`User #${id} not found`);
    const updated = await this.users_repository.update(id, dto);

    // Xóa cache sau khi update để request tiếp theo đọc lại data mới từ MySQL
    await this.invalidateUserCache(id);
    return updated;
  }

  async markVerified(id: number): Promise<User> {
    return this.users_repository.update(id, {
      is_verified: 1,
    } as Partial<User>);
  }

  async changePassword(
    id: number,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    // Bước 1: Lấy user kèm password (field bị @Exclude() trong response nhưng vẫn có trong DB query)
    const user = await this.users_repository.findOneById(id);
    if (!user) throw new NotFoundException(`User #${id} not found`);
    if (!user.password)
      throw new BadRequestException(
        'Account uses OAuth login, no password set',
      );

    // Bước 2: Xác minh mật khẩu hiện tại
    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch)
      throw new BadRequestException('Current password is incorrect');

    // Bước 3: Hash mật khẩu mới và lưu
    const hashed = await hashPassword(newPassword);
    await this.users_repository.update(id, {
      password: hashed,
    } as Partial<User>);
  }

  // Xóa user cache trong Redis khi profile thay đổi.
  // SessionAuthGuard sẽ trả về SESSION_EXPIRED cho đến khi user login lại (re-cache).
  async invalidateUserCache(userId: number): Promise<void> {
    await this.cacheService.del(REDIS_KEYS.USER_SESSION(userId));
  }
}
