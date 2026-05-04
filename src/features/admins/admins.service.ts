import { Inject, Injectable } from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Admin } from './entities/admin.entity';
import * as adminsRepositoryInterface from './interfaces/admins.repository.interface';

@Injectable()
export class AdminsService extends BaseServiceAbstract<Admin> {
  constructor(
    @Inject('AdminsRepositoryInterface')
    private readonly adminsRepository: adminsRepositoryInterface.AdminsRepositoryInterface,
  ) {
    super(adminsRepository);
  }
}
