import { BaseRepositoryInterface } from '@/shared/base/base.interface.repository';
import { Address } from '../entities/address.entity';

export interface AddressesRepositoryInterface
  extends BaseRepositoryInterface<Address> {
  findByUser(userId: number): Promise<Address[]>;
  findDefaultByUser(userId: number): Promise<Address | null>;
  unsetDefaultForUser(userId: number): Promise<void>;
}
