import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Reflector } from '@nestjs/core';

import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { Product } from '@/features/products/entities/product.entity';
import { ProductsRepository } from '@/features/products/products.repository';
import { CartModule } from '@/features/cart/cart.module';

import { Wishlist } from './entities/wishlist.entity';
import { WishlistItem } from './entities/wishlist-item.entity';
import { WishlistsRepository } from './wishlists.repository';
import { WishlistItemsRepository } from './wishlist-items.repository';
import { WishlistsService } from './wishlists.service';
import { WishlistsController } from './wishlists.controller';
import {
  WishlistItemsController,
  WishlistPublicController,
} from './wishlist-items.controller';

/**
 * WishlistsModule
 *
 * Dependencies:
 *   - RedisModule (@Global)   → CacheService inject tự động
 *   - CartModule              → CartService.addToCart() cho moveToCart
 *   - TypeOrmModule           → Wishlist, WishlistItem, Product entities
 *
 * Exports: WishlistsService (cho NotificationModule sau này)
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Wishlist, WishlistItem, Product]),
    CartModule, // Để inject CartService trong WishlistsService.moveToCart()
  ],
  controllers: [
    WishlistsController,
    WishlistItemsController,
    WishlistPublicController,
  ],
  providers: [
    // ── Guards ──────────────────────────────────────────────────────────────
    Reflector,
    UserSessionAuthGuard,

    // ── Core Service ─────────────────────────────────────────────────────────
    WishlistsService,

    // ── Repositories ─────────────────────────────────────────────────────────
    {
      provide: 'WishlistsRepositoryInterface',
      useClass: WishlistsRepository,
    },
    {
      provide: 'WishlistItemsRepositoryInterface',
      useClass: WishlistItemsRepository,
    },
    {
      provide: 'ProductsRepositoryInterface',
      useClass: ProductsRepository,
    },
  ],
  exports: [WishlistsService],
})
export class WishlistsModule {}
