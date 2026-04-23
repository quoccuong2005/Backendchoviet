import { FindAllResponse } from './base.interface.repository';

export interface BaseServiceInterface<T> {
  create(item: T | any): Promise<T>;
  update(id: number, item: Partial<T>): Promise<T>;
  remove(id: number): Promise<boolean>;
  findAll(filter?: object, options?: object): Promise<FindAllResponse<T>>;
  findOne(id: number): Promise<T>;
}
