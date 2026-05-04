import {
  FindAllResponse,
  BaseRepositoryInterface,
} from './base.interface.repository';
import { BaseServiceInterface } from './base.interface.service';
import { BaseEntity } from './base.entity';
// Hoàn thành 1 hợp đồng, KHÔNG chứa logic nghiệp vụ ở đây
// Uỷ quyền xuống repository để xử lý nghiệp vụ
export abstract class BaseServiceAbstract<
  T extends BaseEntity,
> implements BaseServiceInterface<T> {
  constructor(private readonly repository: BaseRepositoryInterface<T>) {}
  // Nó thực hiện code này trong BaseServiceAbstract:
  // constructor(private readonly repository: BaseRepositoryInterface<T>) {
  //   this.repository = users_repository;  // ← GÁN GIÁ TRỊ VÀO BIẾN CỦA PARENT
  // }

  async create(dto: T | any): Promise<T> {
    return this.repository.create(dto);
  }

  async findAll(
    filter?: Partial<T>,
    options?: object,
  ): Promise<FindAllResponse<T>> {
    return this.repository.findAll(filter, options);
  }

  async findOne(id: number): Promise<T> {
    return (await this.repository.findOneById(id)) as T;
  }

  async update(id: number, dto: Partial<T>): Promise<T> {
    return this.repository.update(id, dto);
  }

  async remove(id: number): Promise<boolean> {
    return this.repository.softDelete(id);
  }
}
