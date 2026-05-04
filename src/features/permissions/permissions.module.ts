import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Permission } from './entities/permission.entity';
import { PermissionsRepository } from './permissions.repository';
import { PermissionsService } from './permissions.service';
import { PermissionsController } from './permissions.controller';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Permission])],
  controllers: [PermissionsController],
  providers: [
    PermissionsService,
    {
      provide: 'PermissionsRepositoryInterface',
      useClass: PermissionsRepository,
    },
    SessionAuthGuard,
  ],
  exports: [PermissionsService],
})
export class PermissionsModule {}
