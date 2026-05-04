import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Admin } from './entities/admin.entity';
import { AdminsRepository } from './admins.repository';
import { AdminsService } from './admins.service';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Admin])],
  providers: [
    AdminsService,
    { provide: 'AdminsRepositoryInterface', useClass: AdminsRepository },
    SessionAuthGuard,
  ],
  exports: [AdminsService],
})
export class AdminsModule {}
