export type FindAllResponse<T> = { count: number; items: T[] };

export interface BaseRepositoryInterface<T> {
  create(dto: T | any): Promise<T>;
  findOneById(id: number): Promise<T | null>;
  findOneByCondition(condition: Partial<T>): Promise<T | null>;
  findAll(condition?: Partial<T>, options?: object): Promise<FindAllResponse<T>>;
  update(id: number, dto: Partial<T>): Promise<T>;
  softDelete(id: number): Promise<boolean>;
  permanentlyDelete(id: number): Promise<boolean>;
}
