# BE-ARCHITECTURE.md — udu-ecommerce (Backend)

---

## 1. System Overview

```mermaid
graph LR
  Client["Browser / Mobile"]

  subgraph NestJS["NestJS API (Monolith — Feature-based)"]
    MW["Middleware"] --> Guard["Guards"] --> Pipe["Pipes"]
    Pipe --> Ctrl["Controllers"] --> Svc["Services"] --> Repo["Repositories"]
    Svc --> Event["EventEmitter"]
  end

  Repo --> MySQL[("MySQL 8")]
  Repo --> Redis[("Redis 7")]
  Repo --> Mongo[("MongoDB 7")]
  Event -->|"async"| Email["Email / Nodemailer"]
  Svc --> Payment["VNPay"]
```

**Why feature-based (not layer-based):**
- Each feature is self-contained: Controller + Service + Repository in one folder
- Zero cross-feature coupling by default — modify `orders/` without touching `products/`
- Focused context per feature via `context.md` (useful for new devs & AI assistants)

---

## 2. Folder Structure

```
src/
├── main.ts                     ← Bootstrap, global pipes/filters/interceptors, Swagger
├── app.module.ts               ← Root module — imports CoreModule + all feature modules
│
├── config/                     ← Typed config per concern (@nestjs/config + Joi validation)
│   ├── database.config.ts      ← MySQL
│   ├── mongo.config.ts         ← MongoDB
│   ├── redis.config.ts         ← Redis
│   └── jwt.config.ts           ← JWT secret, expiry
│
├── core/                       ← Infrastructure — connect once, expose everywhere
│   ├── database/
│   │   ├── mysql.module.ts     ← TypeOrmModule.forRootAsync()
│   │   ├── mongo.module.ts     ← MongooseModule.forRootAsync()
│   │   └── redis.module.ts     ← @Global() RedisModule (ioredis provider + CacheService)
│   └── cache/
│       └── cache.service.ts    ← Redis wrapper: get/set/del/incr/zadd/hgetall…
│
├── shared/                     ← Reusable, stateless — no DB access allowed
│   ├── base/                   ← Generic base classes (see Section 10)
│   │   ├── base.entity.ts
│   │   ├── base.interface.repository.ts
│   │   ├── base.abstract.repository.ts
│   │   ├── base.interface.service.ts
│   │   └── base.abstract.service.ts
│   ├── constants/              ← HTTP_METHODS, SUPER_ADMIN_ID, redis-keys, etc.
│   ├── decorators/             ← @CurrentUser(), @Public()
│   ├── filters/                ← GlobalExceptionFilter
│   ├── guards/                 ← UserSessionAuthGuard, AdminSessionAuthGuard, PermissionGuard
│   ├── interceptors/           ← ResponseTransformInterceptor
│   ├── pipes/                  ← GlobalValidationPipe (class-validator)
│   ├── dto/                    ← PaginationDto, BaseResponseDto
│   └── utils/                  ← hash.util.ts, format.util.ts
│
└── features/
    ├── auth/
    ├── users/
    ├── admin/
    ├── products/
    ├── orders/
    ├── payments/
    ├── returns/
    ├── vouchers/
    ├── reviews/
    └── cron/                   ← Scheduled jobs (Redis→MySQL sync, order timeouts)
```

> **`core/` vs `shared/`**: `core/` owns infrastructure (DB connections); `shared/` owns stateless utilities. `core/` is never imported by `shared/`.

---

## 3. Feature Anatomy

```
src/features/[feature]/
├── [feature].module.ts         ← DI container; imports, providers, exports
├── [feature].controller.ts     ← HTTP only: routing, DTO binding, guards
├── [feature].service.ts        ← Business logic; orchestrates repo + events
├── [feature].repository.ts     ← DB queries only (MySQL / MongoDB / Redis)
├── dto/                        ← create-*.dto.ts, update-*.dto.ts
├── entities/                   ← TypeORM @Entity (MySQL)
├── types/                      ← Enums, interfaces
├── utils/                      ← Feature-scoped helpers only
├── tests/                      ← *.service.spec.ts, *.repository.spec.ts
└── context.md                  ← Plain-language doc for devs & AI assistants
```

---

## 4. Request Flow & Guards

```
Request 
  → [Middleware]
  → [UserSessionAuthGuard OR AdminSessionAuthGuard]    ← Auth + load user/admin+role+permissions
  → [PermissionGuard]                                  ← RBAC check (admin routes only)
  → [Pipe]
  → [Controller] 
  → [Service] 
  → [Repository] 
  → DB
       ↓
  [EventEmitter] → async listeners
       ↓
Response ← [ResponseTransformInterceptor] ← { statusCode, message, data }
```

**Guard Details:**

| Guard | When | Logic |
|-------|------|-------|
| **UserSessionAuthGuard** | `GET /auth/me`, user routes | Validate `user_xxx`, load profile from Redis |
| **AdminSessionAuthGuard** | Admin routes | Validate `admin_xxx`, load admin+role+permissions from DB (real-time) |
| **PermissionGuard** | Admin routes | RBAC: `request.method + request.route.path` vs `admin.role.permissions`; bypass if `admin.id === 1` (SUPER_ADMIN) |

**Layer responsibilities (strict — do not cross):**

| Layer | Responsibility | Must NOT |
|-------|---------------|----------|
| Guard | Auth validation, attach `req.user` | Business logic |
| Controller | Routing, DTO binding, call service once | Business logic, DB access |
| Service | Business rules, orchestration, emit events | Raw queries, HTTP concerns |
| Repository | DB queries (MySQL / MongoDB / Redis) | Business logic |
| CacheService | Redis operation wrappers | Business logic |

---

## 5. Multi-Database Access Pattern

Each DB requires **3 steps** before use — no global models.

| Step | Where | What |
|------|-------|------|
| 1. Connect | `core/database/*.module.ts` | `forRootAsync()` — once for entire app |
| 2. Register | `features/[x]/[x].module.ts` | `forFeature([Entity])` — per feature |
| 3. Inject | `features/[x]/[x].repository.ts` | `@InjectRepository` / `@InjectModel` |

**Store assignment:**

| Data | Store | Inject decorator |
|------|-------|-----------------|
| Users, Orders, Products, Transactions, Admins, Roles, Permissions | MySQL | `@InjectRepository(Entity)` |
| Session, Cart, Queues, Counters, User profiles, Admin profiles | Redis | `CacheService` (auto via `@Global`) |
| OrderTracking, Feedbacks, Reviews | MongoDB | `@InjectModel('CollectionName')` |

**Auth Session Pattern:**

- **Session ID**: Prefix-based format to distinguish user vs admin
  - User: `user_<md5(userId + timestamp)>`
  - Admin: `admin_<md5(adminId + timestamp)>`
- **Redis keys**:
  - `SESSION:{sessionId}` → entityId (primary lookup)
  - `USER_SESSION:{userId}` → serialized user profile JSON
  - `ADMIN_SESSION:{adminId}` → serialized admin profile JSON (includes role + permissions)
- **Real-time permissions**: `AdminSessionAuthGuard` calls `adminsService.findByIdWithRole()` on EVERY request → permissions always up-to-date without cache invalidation

---

## 6. Cross-feature Communication

Use the **highest priority** that satisfies the need — never import cross-feature files directly.

| Priority | Method | When |
|----------|--------|------|
| **1** | `SharedModule` utility | Stateless helper, no DB (`hashPassword`, `formatMoney`) |
| **2** | `EventEmitter2` | Async, fire-and-forget (`order.placed` → email, tracking) |
| **3** | Module import via `exports` | Sync, needs return value (`UsersService.findById`) |

```typescript
// ✅ Priority 2 — emit and forget
this.eventEmitter.emit('order.placed', { orderId, userId })

@OnEvent('order.placed')
async handleOrderPlaced(payload: OrderPlacedEvent) { ... }

// ❌ NEVER — direct cross-feature file import
import { UsersService } from '../users/users.service'
```

> **Depth rule:** Max 1 level. `A → B` allowed. `A → B → C` or `A → B → A` forbidden.

---

## 7. Configuration & Secrets

```
.env                      ← Local dev (gitignored)
.env.example              ← Template committed to repo
.env.staging/production   ← Managed by DevOps, never committed
```

- All config typed via `registerAs()` + validated with `Joi` at startup — app crashes fast if any required var is missing
- Access via `ConfigService.get<string>('database.host')` — never `process.env` directly in feature code
- Secrets rule: never hardcode, never commit real `.env`

---

## 8. RBAC (Role-Based Access Control)

**Entities:** `Role` (n-n with `Permission` via `role_permissions` junction table)

**Permission Check Flow:**
1. `AdminSessionAuthGuard` loads admin with `relations: ['role', 'role.permissions']`
2. `PermissionGuard` extracts `request.method` + `request.route.path`
3. Finds matching permission: `permission.method === request.method && permission.api_path === request.route.path`
4. Bypass if `admin.id === 1` (SUPER_ADMIN_ID)

**Rules:**
- No permission cache — real-time DB queries ensure instant propagation of role changes
- SUPER_ADMIN (id=1) bypasses all permission checks
- Admin without role → empty permissions array → Forbidden on any protected route

---

## 9. Cron Jobs (`features/cron/`)

| File | Schedule | Task |
|------|----------|------|
| `sync-user.cron.ts` | Every 30 min | Redis → MySQL: `login_streak`, `last_login_at` |
| `sync-counters.cron.ts` | Every 30 min | Redis → MySQL: `view_count`, `total_sold`, `rate_*` |
| `order-timeout.cron.ts` | Every 1 min | `ZRANGEBYSCORE orders:unpaid` → auto-cancel; `orders:delivered` → auto-complete |

Uses **GETDEL** pattern: read + delete Redis counter atomically to avoid double-counting on sync.

---

## 10. Future: Message Queue (Planned)

> Not yet implemented. `EventEmitter2` handles async events in-process for now.

When traffic grows, migrate to a broker — **BullMQ** is the first candidate (Redis-backed, zero new infrastructure):

| | Current | Future |
|-|---------|--------|
| **How** | `eventEmitter.emit('order.placed', payload)` | `orderQueue.add('placed', payload)` |
| **Scope** | In-process only, no retry | Persistent, retry, delay, concurrency control |
| **Library** | `@nestjs/event-emitter` | BullMQ / RabbitMQ |

**Queues to migrate first:** `order.placed`, `order.cancelled`, `payment.success`

Only the Service layer changes (`emit` → `queue.add`). Repository and Controller stay untouched.

---

## 11. Repository & Generic Service Patterns

> **Goals**
> - **Repository Pattern**: Decouple DB logic from business logic — Service has no knowledge of which DB is used.
> - **Generic Pattern**: Eliminate repeated CRUD boilerplate — write `BaseAbstract<T>` once, every module inherits it.

### 11.1 Layer Overview

```
shared/base/
├── base.entity.ts                  ← Shared columns (id, created_at, updated_at, deleted_at)
├── base.interface.repository.ts    ← CRUD contract — NEVER changes when swapping DB/ORM
├── base.abstract.repository.ts     ← TypeORM implementation — changes only when swapping ORM
├── base.interface.service.ts       ← Service contract
└── base.abstract.service.ts        ← Generic service logic, delegates to repository interface

features/[feature]/
├── interfaces/
│   └── [feature].repository.interface.ts  ← Extends base + feature-specific methods
├── [feature].repository.ts                ← Concrete TypeORM class
├── [feature].service.ts                   ← Business logic, extends BaseServiceAbstract
└── [feature].module.ts                    ← DI registration
```

### 11.2 Request Flow (with pattern)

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

### 10.3 Rules: Adding a Method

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

### 10.4 Pattern Summary

| Pattern | Problem Solved | Tool |
|---|---|---|
| Repository Pattern | Service coupled directly to DB | Separate Repository layer |
| Generic Repository | CRUD repeated in every module | `BaseRepositoryAbstract<T>` |
| Generic Service | Service CRUD repeated | `BaseServiceAbstract<T>` |
| Dependency Inversion | Swapping DB breaks Service | Inject via Interface, not concrete class |

> `extends` = inherit code. `implements` = TypeScript enforces contract.
> `@Inject('token')` = NestJS resolves real class at runtime. `: Interface` = compile-time type check.