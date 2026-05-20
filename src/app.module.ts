import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import * as Joi from 'joi';

import databaseConfig from './config/database.config';
import mongoConfig from './config/mongo.config';
import redisConfig from './config/redis.config';
import jwtConfig from './config/jwt.config';
import mailConfig from './config/mail.config';

import { MysqlModule } from './core/database/mysql.module';
import { MongoModule } from './core/database/mongo.module';
import { RedisModule } from './core/database/redis.module';
import { CloudinaryModule } from './core/cloudinary/cloudinary.module';

import { UsersModule } from './features/users/users.module';
import { AuthModule } from './features/auth/auth.module';
import { ProductsModule } from './features/products/products.module';
import { PermissionsModule } from './features/permissions/permissions.module';
import { RolesModule } from './features/roles/roles.module';
import { AdminsModule } from './features/admins/admins.module';
import { CartModule } from './features/cart/cart.module';
import { WishlistsModule } from './features/wishlist/wishlists.module';
import { AddressesModule } from './features/addresses/addresses.module';
import { OrdersModule } from './features/orders/orders.module';
import { PaymentsModule } from './features/payments/payments.module';
import { VouchersModule } from './features/vouchers/vouchers.module';
import { ReviewsModule } from './features/reviews/reviews.module';
import { ContentsModule } from './features/contents/contents.module';
import { NotificationsModule } from './features/notifications/notifications.module';

import { SeederModule } from './shared/seeds/seeder.module';

import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, mongoConfig, redisConfig, jwtConfig, mailConfig],
      validationSchema: Joi.object({
        NODE_ENV: Joi.string()
          .valid('development', 'staging', 'production')
          .default('development'),
        PORT: Joi.number().default(3000),
        DB_HOST: Joi.string().required(),
        DB_PORT: Joi.number().default(3306),
        DB_USERNAME: Joi.string().required(),
        DB_PASSWORD: Joi.string().allow('').required(),
        DB_DATABASE: Joi.string().required(),
        MONGO_URI: Joi.string().required(),
        REDIS_HOST: Joi.string().required(),
        REDIS_PASSWORD: Joi.string().allow('').required(),
        REDIS_PORT: Joi.number().default(6379),
        JWT_SECRET: Joi.string().required(),
        JWT_EXPIRES_IN: Joi.string().default('7d'),
        MAIL_HOST: Joi.string().required(),
        MAIL_PORT: Joi.number().required(),
        MAIL_USER: Joi.string().required(),
        MAIL_PASSWORD: Joi.string().required(),
        MAIL_FROM: Joi.string().allow('').optional(),
        CLOUDINARY_CLOUD_NAME: Joi.string().required(),
        CLOUDINARY_API_KEY: Joi.string().required(),
        CLOUDINARY_API_SECRET: Joi.string().required(),
      }),
    }),
    EventEmitterModule.forRoot(),
    ScheduleModule.forRoot(),
    MysqlModule,
    MongoModule,
    RedisModule,
    UsersModule,
    AuthModule,
    ProductsModule,
    PermissionsModule,
    RolesModule,
    AdminsModule,
    CartModule,
    WishlistsModule,
    AddressesModule,
    OrdersModule,
    PaymentsModule,
    VouchersModule,
    ReviewsModule,
    ContentsModule,
    NotificationsModule,
    SeederModule,
    CloudinaryModule,
    // Feature modules — add here as you scaffold with /be-crud
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
