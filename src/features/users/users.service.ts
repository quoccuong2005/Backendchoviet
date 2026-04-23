import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { hashPassword } from '@/shared/utils/hash.util';
import { User } from './entities/user.entity';
import type { UsersRepositoryInterface } from './interfaces/users.repository.interface';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService extends BaseServiceAbstract<User> {
  constructor(
    @Inject('UsersRepositoryInterface')
    private readonly users_repository: UsersRepositoryInterface,
  ) {
    super(users_repository);
  }

  async createUser(dto: CreateUserDto): Promise<User> {
    const [existingEmail, existingUsername] = await Promise.all([
      this.users_repository.findByEmail(dto.email),
      this.users_repository.findByUsername(dto.username),
    ]);

    if (existingEmail) throw new ConflictException('Email already in use');
    if (existingUsername) throw new ConflictException('Username already taken');

    const hashed = await hashPassword(dto.password);
    return this.users_repository.create({ ...dto, password: hashed });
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
    return this.users_repository.update(id, dto);
  }
}
