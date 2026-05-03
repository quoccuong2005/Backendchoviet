# Generic Pattern: Service + Repository — Giải Thích Chi Tiết

---

## Câu hỏi 1: Tại sao constructor dùng Interface, không phải Abstract Class?

```ts
// base.abstract.service.ts
export abstract class BaseServiceAbstract<T extends BaseEntity>
  implements BaseServiceInterface<T>
{
  constructor(private readonly repository: BaseRepositoryInterface<T>) {}
  //                                       ^^^^^^^^^^^^^^^^^^^^^^^^^^^^
  //                                       ĐÂY LÀ TYPE ANNOTATION (kiểu dữ liệu)
  //                                       Không phải object thực
}
```

### Interface ≠ Abstract Class ở đây

| | Interface | Abstract Class |
|---|---|---|
| **Mục đích** | Hợp đồng (contract) — quy định "phải có method gì" | Tái sử dụng code — cài sẵn "code chung" |
| **Có code không?** | ❌ Không, chỉ có type definitions | ✅ Có, cài đặt logic thực |
| **Dùng ở đâu** | `constructor(repo: Interface)` — TYPE ANNOTATION | `class A extends Abstract` — KẾ THỪA |

### Lý do dùng Interface trong constructor

```
constructor(repository: BaseRepositoryInterface<T>)
```

Câu này nghĩa là:
> "Tôi cần ai đó có đủ các method: `create`, `findOneById`, `findAll`, `update`, `softDelete`, `permanentlyDelete`"
> "Tôi không quan tâm nó là class gì, miễn là có đủ method đó"

Kết quả:

```
✅ Có thể pass vào: UsersRepository     (implements BaseRepositoryInterface)
✅ Có thể pass vào: OrdersRepository    (implements BaseRepositoryInterface)
✅ Có thể pass vào: MockRepository      (implements BaseRepositoryInterface — dùng cho test)
```

**Nếu dùng Abstract Class thay vào:**

```ts
// ❌ SAI
constructor(private readonly repository: BaseRepositoryAbstract<T>) {}
```

Vấn đề: TypeScript sẽ type-check chặt hơn vì abstract class có constructor. Dễ gây lỗi type mismatch khi pass `UsersRepositoryInterface` (interface type) vào constructor.

---

## Câu hỏi 2: `UsersService` kế thừa như thế nào?

### Sơ đồ kế thừa

```
                           ┌──────────────────────────┐
                           │   BaseServiceInterface   │ ← INTERFACE: hợp đồng
                           │   - create()             │   "phải có các method này"
                           │   - findAll()            │
                           │   - findOne()            │
                           │   - update()             │
                           │   - remove()             │
                           └──────────┬───────────────┘
                                      │ implements
                                      │
                           ┌──────────▼───────────────┐
                           │  BaseServiceAbstract<T>  │ ← ABSTRACT CLASS: cài đặt chung
                           │  constructor(repo: IF)   │   "code CRUD chung, ai cũng dùng"
                           │  - create(dto)           │
                           │  - findAll(filter)       │
                           │  - findOne(id)           │
                           │  - update(id, dto)       │
                           │  - remove(id)            │
                           └──────────┬───────────────┘
                                      │ extends
                                      │
                           ┌──────────▼───────────────┐
                           │      UsersService        │ ← CONCRETE CLASS: logic riêng
                           │  constructor(            │   "thêm method đặc thù cho User"
                           │    users_repository,     │
                           │    cacheService          │
                           │  )                       │
                           │  super(users_repository) │ ← TRUYỀN LÊN PARENT
                           │  - createUser()          │
                           │  - getProfile()          │
                           │  - changePassword()      │
                           │  - invalidateCache()     │
                           └──────────────────────────┘
```

### `super(users_repository)` làm gì?

```ts
// UsersService
constructor(
  @Inject('UsersRepositoryInterface')
  private readonly users_repository: UsersRepositoryInterface,
  private readonly cacheService: CacheService,
) {
  super(users_repository);  // ← GỌI CONSTRUCTOR CỦA PARENT
}
```

`super(users_repository)` tương đương với:

```ts
// Nó thực hiện code này trong BaseServiceAbstract:
constructor(private readonly repository: BaseRepositoryInterface<T>) {
  this.repository = users_repository;  // ← GÁN GIÁ TRỊ VÀO BIẾN CỦA PARENT
}
```

Sau khi `super()` chạy xong:
- `BaseServiceAbstract` có `this.repository` = `users_repository` (UsersRepository object)
- Tất cả method của `BaseServiceAbstract` gọi `this.repository.xxx()` sẽ chạy code trong `UsersRepository`

### UsersService có gì?

```ts
export class UsersService extends BaseServiceAbstract<User> {
  // ─────────────────────────────────────────────────────────────
  // 7 method TỰ ĐỘNG CÓ từ BaseServiceAbstract (không viết lại):
  //   - this.create()        → gọi users_repository.create()
  //   - this.findAll()       → gọi users_repository.findAll()
  //   - this.findOne(id)     → gọi users_repository.findOneById(id)
  //   - this.update(id, dto) → gọi users_repository.update(id, dto)
  //   - this.remove(id)      → gọi users_repository.softDelete(id)
  // ─────────────────────────────────────────────────────────────

  // Method riêng thêm vào (business logic của User):
  async createUser(dto: CreateUserDto): Promise<User> { ... }
  async getProfile(id: number): Promise<User> { ... }
  async changePassword(id, current, newPw): Promise<void> { ... }
  async invalidateUserCache(userId: number): Promise<void> { ... }
}
```

---

## Câu hỏi 3: `this.users_repository.create()` gọi cái gì?

```ts
// users.service.ts
async createUser(dto: CreateUserDto): Promise<User> {
  // ...
  return this.users_repository.create({ ...dto, password: hashed });
  //     ^^^^^^^^^^^^^^^^^^^^^ ^^^^^^^
  //           [A]                [B]
}
```

### [A] `this.users_repository` là gì?

```
this.users_repository
= UsersRepository object (cụ thể, thực tế trong memory)
= class được NestJS DI inject vào constructor
```

Kiểu khai báo là `UsersRepositoryInterface` (interface), nhưng **object thực** là `UsersRepository` (concrete class).

```ts
// Khai báo kiểu (compile time):
private readonly users_repository: UsersRepositoryInterface

// Object thực (runtime):
// → là instance của UsersRepository
// → được @Inject('UsersRepositoryInterface') inject vào
```

### [B] `.create()` gọi cái gì?

**Không gọi interface.** Interface không có code, không thể "chạy".

`.create()` gọi **code thực** trong `BaseRepositoryAbstract`:

```ts
// Đây là code thực sự chạy:
// base.abstract.repository.ts
async create(dto: DeepPartial<T>): Promise<T> {
  const entity = this.repository.create(dto);   // ← TypeORM tạo object
  return await this.repository.save(entity);    // ← TypeORM INSERT vào MySQL
}
```

### Tại sao `.create()` lại chạy code trong `BaseRepositoryAbstract`?

Vì `UsersRepository` extends `BaseRepositoryAbstract`:

```ts
// users.repository.ts
export class UsersRepository
  extends BaseRepositoryAbstract<User>   // ← KẾ THỪA create() từ đây
  implements UsersRepositoryInterface
{
  constructor(
    @InjectRepository(User)
    private readonly users_repo: Repository<User>,
  ) {
    super(users_repo);  // ← truyền TypeORM repo lên BaseRepositoryAbstract
  }

  // Không override create() → dùng nguyên từ BaseRepositoryAbstract
  // Chỉ thêm 2 custom method:
  async findByEmail(email: string): Promise<User | null> { ... }
  async findByUsername(username: string): Promise<User | null> { ... }
}
```

---

## Toàn Bộ Call Chain

```
users.service.ts
this.users_repository.create({ ...dto, password: hashed })
         │
         │  this.users_repository = UsersRepository instance
         │
         ▼
users.repository.ts (UsersRepository)
  → Không có override create()
  → TypeScript tìm lên parent class
         │
         ▼
base.abstract.repository.ts (BaseRepositoryAbstract)
async create(dto: DeepPartial<T>): Promise<T> {
  const entity = this.repository.create(dto);
  //                  ^^^^^^^^^^^^^^^^
  //                  TypeORM Repository<User>.create()
  //                  (tạo entity object trong memory, chưa lưu DB)

  return await this.repository.save(entity);
  //                ^^^^^^^^^^^^^^^^
  //                TypeORM Repository<User>.save()
  //                (INSERT INTO users ... SQL query)
}
         │
         ▼
TypeORM Repository<User>
  → Thực thi SQL: INSERT INTO users (...) VALUES (...)
  → Trả về entity với id được auto-increment
         │
         ▼
MySQL Database
  → Lưu record, return row
```

---

## Tóm Tắt 1 Câu

| Thứ | Giải thích |
|---|---|
| `BaseRepositoryInterface<T>` trong constructor | TYPE ANNOTATION — nói "cần object có các method này" |
| `super(users_repository)` | Gán `users_repository` vào `this.repository` của parent |
| `this.users_repository` | Object thực là `UsersRepository`, được DI inject |
| `.create()` | Gọi code thực trong `BaseRepositoryAbstract.create()` (không phải interface) |
| Logic ở đâu | Trong `BaseRepositoryAbstract` → TypeORM → MySQL |

---

## Sơ Đồ "Lớp" Của `.create()`

```
Interface           Abstract Class          Concrete Class       TypeORM        DB
─────────           ──────────────          ──────────────       ──────────     ──
BaseRepository      BaseRepository          UsersRepository      Repository     MySQL
Interface           Abstract                                     <User>

create()            create() {              (no override)
  ← chỉ khai báo      entity = repo.create()    │                  .create()
     kiểu dữ liệu     return repo.save()  ◄─────┘                  .save()     INSERT
```

Interface chỉ là "bản vẽ thiết kế". Code thực chạy ở Abstract Class và TypeORM.
