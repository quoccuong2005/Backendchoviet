import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reflector } from '@nestjs/core';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { Product } from '@/features/products/entities/product.entity';
import { ProductsRepository } from '@/features/products/products.repository';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { CartRedisService } from './cart-redis.service';

/**
 * CartModule
 *
 * Dependencies:
 *   - RedisModule (@Global) → CacheService inject tự động
 *   - TypeOrmModule.forFeature([Product]) → ProductsRepository cần DataSource
 *
 * CartService dùng:
 *   - CacheService  (Redis HASH: HGETALL, HSET, HDEL, EXPIRE, DEL)
 *   - ProductsRepository (validate product tồn tại, kiểm tra stock, findByIds)
 */
@Module({
  imports: [
    // Cần để ProductsRepository có thể @InjectRepository(Product)
    TypeOrmModule.forFeature([Product]),
  ],
  controllers: [CartController],
  providers: [
    // ── Guards ──────────────────────────────────────────────────────────────
    Reflector,
    UserSessionAuthGuard,

    // ── Core Services ────────────────────────────────────────────────────────
    CartRedisService,
    CartService,

    // ── Repositories ─────────────────────────────────────────────────────────
    {
      provide: 'ProductsRepositoryInterface',
      useClass: ProductsRepository,
    },
  ],
  // Xuất CartService để OrdersModule có thể gọi clearCart() sau checkout
  exports: [CartService],
})
export class CartModule {}
