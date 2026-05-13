import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminsModule } from '@/features/admins/admins.module';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { Voucher } from './entities/voucher.entity';
import { UserVoucher } from './entities/user-voucher.entity';
import { VouchersRepository } from './vouchers.repository';
import { UserVouchersRepository } from './user-vouchers.repository';
import { VouchersService } from './vouchers.service';
import { VouchersController } from './vouchers.controller';
import { AdminVouchersController } from './admin-vouchers.controller';
import { VoucherExpiryCron } from '../cron/voucher-expiry.cron';

@Module({
  imports: [
    TypeOrmModule.forFeature([Voucher, UserVoucher]),
    AdminsModule,
  ],
  controllers: [VouchersController, AdminVouchersController],
  providers: [
    // ── Guards ──────────────────────────────────────────────────
    SessionAuthGuard,
    AdminSessionAuthGuard,
    PermissionGuard,

    // ── Services ────────────────────────────────────────────────
    VouchersService,

    // ── Repositories (token string để @Inject() trong Service) ──
    {
      provide: 'VouchersRepositoryInterface',
      useClass: VouchersRepository,
    },
    {
      provide: 'UserVouchersRepositoryInterface',
      useClass: UserVouchersRepository,
    },

    // ── Cron Jobs ───────────────────────────────────────────────
    VoucherExpiryCron,
  ],
  exports: [VouchersService],
})
export class VouchersModule {}
