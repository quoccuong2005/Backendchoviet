import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { hashPassword } from '@/shared/utils/hash.util';
import { Admin } from './entities/admin.entity';
import * as adminsRepositoryInterface from './interfaces/admins.repository.interface';
import { RegisterAdminDto } from '@/features/auth/dto/register-admin.dto';

@Injectable()
export class AdminsService extends BaseServiceAbstract<Admin> {
  constructor(
    @Inject('AdminsRepositoryInterface')
    private readonly adminsRepository: adminsRepositoryInterface.AdminsRepositoryInterface,
  ) {
    super(adminsRepository);
  }

  async createAdmin(dto: RegisterAdminDto): Promise<Admin> {
    const [existingEmail, existingUsername] = await Promise.all([
      this.findByEmail(dto.email),
      this.findByUsername(dto.username),
    ]);

    if (existingEmail) throw new ConflictException('Email already in use');
    if (existingUsername) throw new ConflictException('Username already taken');

    const hashed = await hashPassword(dto.password);
    return this.adminsRepository.create({ ...dto, password: hashed });
  }

  async getProfile(id: number): Promise<Admin> {
    const admin = await this.adminsRepository.findOneById(id);
    if (!admin) throw new NotFoundException(`Admin #${id} not found`);
    return admin;
  }

  async findByEmail(email: string): Promise<Admin | null> {
    return this.adminsRepository.findOneByCondition({
      email,
    } as Partial<Admin>);
  }

  async findByUsername(username: string): Promise<Admin | null> {
    return this.adminsRepository.findOneByCondition({
      username,
    } as Partial<Admin>);
  }

  async findByIdWithRole(id: number): Promise<Admin | null> {
    return this.adminsRepository.findByIdWithRole(id);
  }
}
