import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminsModule } from '@/features/admins/admins.module';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { Content, ContentSchema } from './entities/content.schema';
import { ContentsRepository } from './contents.repository';
import { ContentsService } from './contents.service';
import { ContentsController } from './contents.controller';
import { ContentsAdminController } from './contents.admin.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Content.name, schema: ContentSchema },
    ]),
    AdminsModule,
  ],
  controllers: [ContentsController, ContentsAdminController],
  providers: [
    ContentsService,
    { provide: 'ContentsRepositoryInterface', useClass: ContentsRepository },
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [ContentsService],
})
export class ContentsModule {}
