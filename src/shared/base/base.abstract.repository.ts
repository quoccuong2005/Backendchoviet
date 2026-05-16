import { DeepPartial, FindOptionsWhere, Repository } from 'typeorm';
import { BaseEntity } from './base.entity';
import {
  BaseRepositoryInterface,
  FindAllResponse,
} from './base.interface.repository';

/**
 * @class BaseRepositoryAbstract<T>
 * @description
 * kế thừa interface repository, implement các phương thức cơ bản
 * sau đổi DB viết lại logic ở đây từ nosql -> sql
 * Abstract = không thể new BaseRepositoryAbstract() trực tiếp, phải qua subclass
 * @template T - chính là class User , table User
 * @implements BaseRepositoryInterface<T>
 * @property {Repository<T>} repository - TypeORM repository instance
 */
export abstract class BaseRepositoryAbstract<
  T extends BaseEntity,
> implements BaseRepositoryInterface<T> {
  protected constructor(private readonly repository: Repository<T>) {}

  async create(dto: DeepPartial<T>): Promise<T> {
    const entity = this.repository.create(dto);
    return await this.repository.save(entity);
  }

  async findOneById(id: number): Promise<T | null> {
    return await this.repository.findOne({
      where: { id, is_deleted: 0 } as FindOptionsWhere<T>,
    });
  }

  async findOneByCondition(condition: Partial<T>): Promise<T | null> {
    return await this.repository.findOne({
      where: { ...condition, is_deleted: 0 } as FindOptionsWhere<T>,
    });
  }

  async findAll(
    condition?: Partial<T>,
    options?: { skip?: number; take?: number; order?: object },
  ): Promise<FindAllResponse<T>> {
    const [items, count] = await this.repository.findAndCount({
      where: { ...condition, is_deleted: 0 } as FindOptionsWhere<T>,
      skip: options?.skip,
      take: options?.take,
      order: options?.order as any,
    });
    return { count, items };
  }

  async update(id: number, dto: Partial<T>): Promise<T> {
    await this.repository.update(id, dto as any);
    return (await this.findOneById(id)) as T;
  }

  async softDelete(id: number): Promise<boolean> {
    // Kết hợp cả softDelete của TypeORM (set deleted_at) và update is_deleted = 1
    await this.repository.softDelete(id);
    const result = await this.repository.update(id, { is_deleted: 1 } as any);
    return (result.affected ?? 0) > 0;
  }

  async permanentlyDelete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
