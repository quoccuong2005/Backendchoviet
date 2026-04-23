
### 10.2 `base.entity.ts` — Shared columns

```typescript
// src/shared/base/base.entity.ts
import { PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, DeleteDateColumn } from 'typeorm';

export abstract class BaseEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @DeleteDateColumn()         // NULL = active; non-NULL = soft-deleted
  deleted_at?: Date;
}
```

### 10.3 `base.interface.repository.ts` — CRUD contract

```typescript
// src/shared/base/base.interface.repository.ts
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
```

> This interface is the **standard socket** — it never changes when swapping ORM or DB.

### 10.4 `base.abstract.repository.ts` — TypeORM implementation

```typescript
// src/shared/base/base.abstract.repository.ts
import { Repository, FindOptionsWhere, DeepPartial } from 'typeorm';
import { BaseEntity } from './base.entity';
import { BaseRepositoryInterface, FindAllResponse } from './base.interface.repository';

export abstract class BaseRepositoryAbstract<T extends BaseEntity>
  implements BaseRepositoryInterface<T>
{
  protected constructor(private readonly repository: Repository<T>) {}

  async create(dto: DeepPartial<T>): Promise<T> {
    const entity = this.repository.create(dto);
    return await this.repository.save(entity);
  }

  async findOneById(id: number): Promise<T | null> {
    return await this.repository.findOne({ where: { id } as FindOptionsWhere<T> });
  }

  async findOneByCondition(condition: FindOptionsWhere<T>): Promise<T | null> {
    return await this.repository.findOne({ where: condition });
  }

  async findAll(
    condition?: FindOptionsWhere<T>,
    options?: { skip?: number; take?: number; order?: object },
  ): Promise<FindAllResponse<T>> {
    const [items, count] = await this.repository.findAndCount({
      where: condition,
      skip: options?.skip,
      take: options?.take,
      order: options?.order as any,
    });
    return { count, items };
  }

  async update(id: number, dto: Partial<T>): Promise<T> {
    await this.repository.update(id, dto as any);
    return await this.findOneById(id);
  }

  async softDelete(id: number): Promise<boolean> {
    const result = await this.repository.softDelete(id);
    return result.affected > 0;
  }

  async permanentlyDelete(id: number): Promise<boolean> {
    const result = await this.repository.delete(id);
    return result.affected > 0;
  }
}
```

### 10.5 `base.interface.service.ts` + `base.abstract.service.ts`

```typescript
// base.interface.service.ts
export interface BaseServiceInterface<T> {
  create(item: T | any): Promise<T>;
  update(id: number, item: Partial<T>): Promise<T>;
  remove(id: number): Promise<boolean>;
  findAll(filter?: object, options?: object): Promise<FindAllResponse<T>>;
  findOne(id: number): Promise<T>;
}

// base.abstract.service.ts
export abstract class BaseServiceAbstract<T extends BaseEntity>
  implements BaseServiceInterface<T>
{
  constructor(private readonly repository: BaseRepositoryInterface<T>) {}
  // Receives Interface — NOT a concrete class → Dependency Inversion Principle (SOLID D)

  async create(dto: T | any): Promise<T>                        { return this.repository.create(dto) }
  async findAll(filter?: Partial<T>, options?: object)          { return this.repository.findAll(filter, options) }
  async findOne(id: number): Promise<T>                         { return this.repository.findOneById(id) }
  async update(id: number, dto: Partial<T>): Promise<T>         { return this.repository.update(id, dto) }
  async remove(id: number): Promise<boolean>                    { return this.repository.softDelete(id) }
}
```

### 10.6 Concrete Feature Implementation

```typescript
// features/[feature]/interfaces/[feature].repository.interface.ts
export interface ProductsRepositoryInterface extends BaseRepositoryInterface<Product> {
  findByCategory(categoryId: number): Promise<Product[]>;   // feature-specific
}

// features/[feature]/[feature].repository.ts
@Injectable()
export class ProductsRepository
  extends BaseRepositoryAbstract<Product>       // inherits all CRUD TypeORM logic
  implements ProductsRepositoryInterface        // TypeScript enforces contract
{
  constructor(
    @InjectRepository(Product)
    private readonly products_repo: Repository<Product>,
  ) { super(products_repo) }

  async findByCategory(categoryId: number): Promise<Product[]> {
    return this.products_repo.find({ where: { category_id: categoryId } });
  }
}

// features/[feature]/[feature].service.ts
@Injectable()
export class ProductsService extends BaseServiceAbstract<Product> {
  constructor(
    @Inject('ProductsRepositoryInterface')
    private readonly products_repository: ProductsRepositoryInterface,
  ) { super(products_repository) }

  // create / findOne / findAll / update / remove → all inherited, no rewrite needed

  async findByCategory(categoryId: number) {
    return this.products_repository.findByCategory(categoryId);
  }
}

// features/[feature]/[feature].module.ts
@Module({
  imports: [TypeOrmModule.forFeature([Product])],
  controllers: [ProductsController],
  providers: [
    ProductsService,
    { provide: 'ProductsRepositoryInterface', useClass: ProductsRepository },
  ],
  exports: [ProductsService],
})
export class ProductsModule {}
```

### 10.7 Request Flow (with pattern)

```
POST /products
  ↓
ProductsController.create(dto)          ← HTTP layer only
  ↓
ProductsService.create(dto)             ← Business logic
  └── products_repository.create(dto)
        ↓ [NestJS resolves 'ProductsRepositoryInterface' token → ProductsRepository]
      ProductsRepository (no override → inherits from parent)
        ↓
      BaseRepositoryAbstract.create()   ← TypeORM executes here
        ↓
      MySQL
```

### 10.8 Rules: Adding a Method

```
Step 1 — Declare in [feature].repository.interface.ts
  findActiveByPhone(phone: string): Promise<User | null>;

Step 2 — Implement in [feature].repository.ts
  async findActiveByPhone(phone: string) {
    return this.repo.findOne({ where: { phone, is_deleted: 0 } });
  }

Step 3 — Call from [feature].service.ts
  async findActiveByPhone(phone: string): Promise<User> {
    const user = await this.users_repository.findActiveByPhone(phone);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }
```

### 10.9 Swapping DB/ORM

```
DO NOT touch (no DB knowledge):
  ✅ BaseRepositoryInterface
  ✅ [feature].repository.interface.ts
  ✅ [feature].service.ts
  ✅ BaseServiceAbstract

ONLY change:
  ⚠️  BaseRepositoryAbstract       ← replace TypeORM syntax with new ORM
  ⚠️  [feature].repository.ts      ← update any feature-specific queries
```

### 10.10 Pattern Summary

| Pattern | Problem Solved | Tool |
|---|---|---|
| Repository Pattern | Service coupled directly to DB | Separate Repository layer |
| Generic Repository | CRUD repeated in every module | `BaseRepositoryAbstract<T>` |
| Generic Service | Service CRUD repeated | `BaseServiceAbstract<T>` |
| Dependency Inversion | Swapping DB breaks Service | Inject via Interface, not concrete class |

> `extends` = inherit code. `implements` = TypeScript enforces contract.
> `@Inject('token')` = NestJS resolves real class at runtime. `: Interface` = compile-time type check.