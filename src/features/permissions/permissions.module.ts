import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Permission } from './entities/permission.entity';
import { PermissionsRepository } from './permissions.repository';
import { PermissionsService } from './permissions.service';

@Module({
  imports: [TypeOrmModule.forFeature([Permission])],
  providers: [
    PermissionsService,
    { provide: 'PermissionsRepositoryInterface', useClass: PermissionsRepository },
  ],
  exports: [PermissionsService],
})
export class PermissionsModule {}
