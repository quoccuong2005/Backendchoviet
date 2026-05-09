import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import { Address } from './entities/address.entity';
import type { AddressesRepositoryInterface } from './interfaces/addresses.repository.interface';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@Injectable()
export class AddressesService extends BaseServiceAbstract<Address> {
  constructor(
    @Inject('AddressesRepositoryInterface')
    private readonly addresses_repository: AddressesRepositoryInterface,
  ) {
    super(addresses_repository);
  }

  async getMyAddresses(userId: number): Promise<Address[]> {
    return this.addresses_repository.findByUser(userId);
  }

  async createAddress(userId: number, dto: CreateAddressDto): Promise<Address> {
    const existing = await this.addresses_repository.findByUser(userId);
    const isFirst = existing.length === 0;

    // First address is always default; explicit is_default=true also sets default
    const shouldBeDefault = isFirst || dto.is_default === true;

    // Only unset if NOT first address and explicitly setting new default
    if (shouldBeDefault && !isFirst) {
      await this.addresses_repository.unsetDefaultForUser(userId);
    }

    return this.addresses_repository.create({
      ...dto,
      user_id: userId,
      is_default: shouldBeDefault ? 1 : 0,
    });
  }

  async updateAddress(
    id: number,
    userId: number,
    dto: UpdateAddressDto,
  ): Promise<Address> {
    const address = await this.addresses_repository.findOneById(id);
    if (!address) throw new NotFoundException(`Address #${id} not found`);
    if (address.user_id !== userId) throw new ForbiddenException();

    // Only unset if explicitly setting this address as default AND it's not already default
    if (dto.is_default === true && address.is_default === 0) {
      await this.addresses_repository.unsetDefaultForUser(userId);
    }

    // nếu có is_def thì set lại cái mới
    return this.addresses_repository.update(id, {
      ...dto,
      is_default:
        dto.is_default === true
          ? 1
          : dto.is_default === false
            ? 0
            : address.is_default,
    } as Partial<Address>);
  }

  async deleteAddress(id: number, userId: number): Promise<void> {
    const address = await this.addresses_repository.findOneById(id);
    if (!address) throw new NotFoundException(`Address #${id} not found`);
    if (address.user_id !== userId) throw new ForbiddenException();

    await this.addresses_repository.softDelete(id);

    // Auto-promote oldest remaining address to default when default is deleted
    if (address.is_default === 1) {
      const remaining = await this.addresses_repository.findByUser(userId);
      if (remaining.length > 0) {
        await this.addresses_repository.update(remaining[0].id, {
          is_default: 1,
        } as Partial<Address>);
      }
    }
  }

  async findOneByUser(id: number, userId: number): Promise<Address> {
    const address = await this.addresses_repository.findOneById(id);
    if (!address) throw new NotFoundException(`Address #${id} not found`);
    if (address.user_id !== userId) throw new ForbiddenException();
    return address;
  }
}
