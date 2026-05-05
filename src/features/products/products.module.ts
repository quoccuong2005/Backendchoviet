import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { AdminsModule } from '@/features/admins/admins.module';
import { Category } from './entities/category.entity';
import { ProductLine } from './entities/product-line.entity';
import { Product } from './entities/product.entity';
import { ProductImage } from './entities/product-image.entity';
import { CategoriesRepository } from './categories.repository';
import { ProductLinesRepository } from './product-lines.repository';
import { ProductsRepository } from './products.repository';
import { ProductImagesRepository } from './product-images.repository';
import { CategoriesService } from './categories.service';
import { ProductLinesService } from './product-lines.service';
import { ProductsService } from './products.service';
import { ProductImagesService } from './product-images.service';
import { CategoriesController } from './categories.controller';
import { ProductLinesController } from './product-lines.controller';
import { ProductsController } from './products.controller';
import { ProductImagesController } from './product-images.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Category, ProductLine, Product, ProductImage]),
    AdminsModule,
  ],
  controllers: [
    CategoriesController,
    ProductLinesController,
    ProductsController,
    ProductImagesController,
  ],
  providers: [
    // ── Guards ──────────────────────────────────────────────────
    SessionAuthGuard,
    AdminSessionAuthGuard,

    // ── Services ────────────────────────────────────────────────
    CategoriesService,
    ProductLinesService,
    ProductsService,
    ProductImagesService,

    // ── Repositories (token string để @Inject() trong Service) ──
    {
      provide: 'CategoriesRepositoryInterface',
      useClass: CategoriesRepository,
    },
    {
      provide: 'ProductLinesRepositoryInterface',
      useClass: ProductLinesRepository,
    },
    { provide: 'ProductsRepositoryInterface', useClass: ProductsRepository },
    {
      provide: 'ProductImagesRepositoryInterface',
      useClass: ProductImagesRepository,
    },
  ],
  exports: [
    CategoriesService,
    ProductLinesService,
    ProductsService,
    ProductImagesService,
  ],
})
export class ProductsModule {}
