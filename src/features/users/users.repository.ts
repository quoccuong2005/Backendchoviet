import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BaseRepositoryAbstract } from '@/shared/base/base.abstract.repository';
import { User } from './entities/user.entity';
import { UsersRepositoryInterface } from './interfaces/users.repository.interface';

@Injectable()
export class UsersRepository
  extends BaseRepositoryAbstract<User> // kế thừa các cài đặt cơ bản của crud interface
  implements UsersRepositoryInterface // vết logic riêng của user repository
{
  constructor(
    @InjectRepository(User)
    private readonly users_repo: Repository<User>,
  ) {
    super(users_repo);
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.users_repo.findOne({ where: { email, is_deleted: 0 } });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.users_repo.findOne({ where: { username, is_deleted: 0 } });
  }
}
