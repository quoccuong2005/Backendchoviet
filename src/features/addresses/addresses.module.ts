import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Address } from './entities/address.entity';
import { AddressesRepository } from './addresses.repository';
import { AddressesService } from './addresses.service';
import { AddressesController } from './addresses.controller';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';

@Module({
  imports: [TypeOrmModule.forFeature([Address])],
  controllers: [AddressesController],
  providers: [
    AddressesService,
    { provide: 'AddressesRepositoryInterface', useClass: AddressesRepository },
    SessionAuthGuard,
  ],
  exports: [AddressesService],
})
export class AddressesModule {}
