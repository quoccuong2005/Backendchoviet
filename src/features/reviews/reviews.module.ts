import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsModule } from '@/features/admins/admins.module';
import { ProductsModule } from '@/features/products/products.module';
import { OrderItem } from '@/features/orders/entities/order-item.entity';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { Feedback, FeedbackSchema } from './entities/feedback.schema';
import { ReviewsRepository } from './reviews.repository';
import { ReviewsService } from './reviews.service';
import { ReviewsController } from './reviews.controller';
import { ReviewsAdminController } from './reviews.admin.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Feedback.name, schema: FeedbackSchema },
    ]),
    TypeOrmModule.forFeature([OrderItem]),
    ProductsModule, // ProductLinesService
    AdminsModule, // AdminSessionAuthGuard cần AdminsService
  ],
  controllers: [ReviewsController, ReviewsAdminController],
  providers: [
    ReviewsService,
    { provide: 'ReviewsRepositoryInterface', useClass: ReviewsRepository },
    SessionAuthGuard,
    AdminSessionAuthGuard,
    PermissionGuard,
  ],
  exports: [ReviewsService],
})
export class ReviewsModule {}
