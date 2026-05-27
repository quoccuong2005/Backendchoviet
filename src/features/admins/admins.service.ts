import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { hashPassword } from '@/shared/utils/hash.util';
import { SUPER_ADMIN_ID } from '@/shared/constants/admin.constant';
import { Admin } from './entities/admin.entity';
import { Role } from '@/features/roles/entities/role.entity';
import * as adminsRepositoryInterface from './interfaces/admins.repository.interface';
import { RegisterAdminDto } from '@/features/auth/dto/register-admin.dto';
import { FindAdminsDto } from './dto/find-admins.dto';

@Injectable()
export class AdminsService extends BaseServiceAbstract<Admin> {
  constructor(
    @Inject('AdminsRepositoryInterface')
    private readonly adminsRepository: adminsRepositoryInterface.AdminsRepositoryInterface,
    @InjectRepository(Role)
    private readonly rolesRepository: Repository<Role>,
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

  async listAdmins(query: FindAdminsDto): Promise<{
    items: Admin[];
    count: number;
  }> {
    return this.adminsRepository.findAdminsWithFilter({
      skip: query.skip,
      take: query.limit,
      role_id: query.role_id,
      q: query.q,
    });
  }

  async assignRole(
    actorId: number,
    targetId: number,
    roleId: number | null,
  ): Promise<Admin> {
    // H2: chặn tự đổi role chính mình → tránh tự khoá khỏi hệ thống
    if (Number(actorId) === Number(targetId)) {
      throw new ForbiddenException(
        'Cannot change your own role. Ask another admin to do it.',
      );
    }
    // H1: chặn mọi thao tác lên SUPER_ADMIN
    if (Number(targetId) === SUPER_ADMIN_ID) {
      throw new ForbiddenException(
        'Cannot modify role of SUPER_ADMIN account.',
      );
    }

    const admin = await this.adminsRepository.findOneById(targetId);
    if (!admin) throw new NotFoundException(`Admin #${targetId} not found`);

    if (roleId !== null && roleId !== undefined) {
      const role = await this.rolesRepository.findOne({
        where: { id: roleId, is_deleted: 0 as unknown as number },
      });
      if (!role) {
        throw new NotFoundException(`Role #${roleId} not found`);
      }
      if (role.is_active !== 1) {
        throw new BadRequestException(
          `Role "${role.name}" đang bị tắt, không thể gán cho admin.`,
        );
      }
    }

    await this.adminsRepository.update(targetId, {
      role_id: roleId ?? (null as unknown as number),
    } as Partial<Admin>);

    return this.adminsRepository.findByIdWithRole(targetId) as Promise<Admin>;
  }
}
