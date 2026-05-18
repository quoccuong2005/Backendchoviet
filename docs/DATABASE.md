# DATABASE.md — udu-ecommerce

## Core Features
- **Authentication & Users**: User, Admin, Address
- **Product Catalog**: Category, ProductLine, Product, ProductImage
- **Orders & Checkout**: Order, ProductOrder, ShippingType, Voucher
- **Payments & Returns**: Transaction, ReturnRecord, CancelReason, ReturnReason
- **Revenue Reporting**: ItemRevenue
- **Order Tracking**: OrderTracking (MongoDB)
- **Reviews**: Feedback + FeedbackReply, Review + ReviewReply (MongoDB)
- **Session / Cart / Queue**: Session, CartLine, Hot Counters (Redis)

---

## 1. Overview

| Layer | Technology | Role |
|-------|-----------|------|
| Primary DB | **MySQL 8.0** | Relational data, ACID transactions, financial records |
| Cache / Session | **Redis 7** | Session store, shopping cart, timeout queues, hot counters |
| Document Store | **MongoDB 7** | Append-only event logs, nested/dynamic content |

- **ORM**: TypeORM (via `@nestjs/typeorm`) for MySQL; `ioredis` for Redis; `@nestjs/mongoose` + Mongoose for MongoDB
- **Naming conventions**:
  - Tables: `PascalCase` (e.g. `ProductLine`, `ReturnRecord`)
  - Columns: `snake_case` (e.g. `created_at`, `product_line_id`)
  - Indexes: `idx_{table}_{column(s)}` (e.g. `idx_user_email`)
  - Redis keys: `{namespace}:{id}` (e.g. `session:{sessionId}`, `cart:{userId}`)
  - MongoDB collections: `snake_case_plural` (e.g. `order_tracking`, `feedbacks`)

---

## 2. Entities by Feature

### Feature: Authentication & Users

**`User`**
| Column | Type | Constraints |
|--------|------|-------------|
| user_id | INT | PK, AUTO_INCREMENT |
| name | VARCHAR(255) | NOT NULL |
| gender | VARCHAR(255) | nullable |
| dob | DATE | nullable |
| avatar | VARCHAR(2048) | nullable |
| username | VARCHAR(255) | UNIQUE, NOT NULL |
| password | VARCHAR(255) | nullable (NULL for OAuth-only users) |
| email | VARCHAR(255) | UNIQUE, NOT NULL |
| phone | VARCHAR(20) | nullable |
| gg_id | VARCHAR(255) | UNIQUE INDEX, nullable |
| fb_id | VARCHAR(255) | UNIQUE INDEX, nullable |
| is_deleted | TINYINT(1) | DEFAULT 0 — soft delete flag |
| is_change | TINYINT(1) | DEFAULT 0 — Redis→MySQL sync flag |
| is_verified | TINYINT(1) | DEFAULT 0 — email verification status |
| login_streak | INT | DEFAULT 0 — synced from Redis |
| last_login_at | DATETIME | nullable — synced from Redis |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL — auto-updated on any row change |

> Indexes: `idx_user_email`, `idx_user_username`, `idx_user_gg_id`, `idx_user_fb_id`

**`Admin`** — Internal accounts with role-based access control
| Column | Type | Constraints |
|--------|------|-------------|
| staff_id | INT | PK, AUTO_INCREMENT |
| name | VARCHAR(255) | NOT NULL |
| email | VARCHAR(255) | UNIQUE |
| password | VARCHAR(255) | Bcrypt |
| role | VARCHAR(50) | e.g. `ADMIN`, `STAFF` |
| created_at | DATETIME | NOT NULL |

**`Address`** — 1-N with User
| Column | Type | Constraints |
|--------|------|-------------|
| address_id | INT | PK |
| user_id | INT | FK → User.user_id |
| full_address | TEXT | NOT NULL |
| is_default | TINYINT(1) | DEFAULT 0 |

---

### Feature: Product Catalog

**`Category`**
| Column | Type | Constraints |
|--------|------|-------------|
| category_id | INT | PK |
| name | VARCHAR(255) | UNIQUE, NOT NULL |

**`ProductLine`** — Master catalog entry; hot counters synced from Redis
| Column | Type | Constraints |
|--------|------|-------------|
| product_line_id | INT | PK |
| category_id | INT | FK → Category |
| name | VARCHAR(255) | NOT NULL |
| description | TEXT | nullable |
| display_price | DECIMAL(12,2) | nullable |
| view_count | INT | DEFAULT 0 — periodically synced from Redis |
| total_sold | INT | DEFAULT 0 — periodically synced from Redis |
| rate_total | FLOAT | DEFAULT 0 — periodically synced from Redis |
| rate_count | INT | DEFAULT 0 — periodically synced from Redis |

**`Product`** — SKU-level, inventory, pricing (ACID-protected)
| Column | Type | Constraints |
|--------|------|-------------|
| product_id | INT | PK |
| product_line_id | INT | FK → ProductLine |
| sku | VARCHAR(100) | UNIQUE |
| image_url | VARCHAR(2048) | nullable |
| price | DECIMAL(12,2) | NOT NULL |
| stock | INT | NOT NULL, DEFAULT 0 |
| updated_at | DATETIME | NOT NULL — tracks price/stock mutations for audit |

**`ProductImage`**
| Column | Type | Constraints |
|--------|------|-------------|
| image_id | INT | PK |
| product_line_id | INT | FK → ProductLine |
| url | VARCHAR(2048) | NOT NULL |
| sort_order | INT | DEFAULT 0 |

---

### Feature: Orders & Checkout

**`Order`** — Core financial entity
| Column | Type | Constraints |
|--------|------|-------------|
| order_id | INT | PK |
| user_id | INT | FK → User |
| address_id | INT | FK → Address |
| shipping_type_id | INT | FK → ShippingType |
| voucher_id | INT | FK → Voucher, nullable |
| status | VARCHAR(50) | ENUM-like: CREATED / PAID / APPROVED / ... |
| total_price | DECIMAL(12,2) | NOT NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL — tracks every status transition for debug/audit |

**`ProductOrder`** — Line items; price locked at checkout time
| Column | Type | Constraints |
|--------|------|-------------|
| product_order_id | INT | PK |
| order_id | INT | FK → Order |
| product_id | INT | FK → Product |
| quantity | INT | NOT NULL |
| unit_price | DECIMAL(12,2) | Snapshot price at order time |

**`ShippingType`** — Static lookup
| Column | Type | Notes |
|--------|------|-------|
| shipping_type_id | INT | PK |
| name | VARCHAR(100) | e.g. `Standard`, `Express` |
| fee | DECIMAL(10,2) | |

**`Voucher`** — ACID-protected usage count
| Column | Type | Constraints |
|--------|------|-------------|
| voucher_id | INT | PK |
| code | VARCHAR(50) | UNIQUE |
| discount_value | DECIMAL(10,2) | |
| max_uses | INT | |
| used_count | INT | DEFAULT 0 |
| expires_at | DATETIME | |

---

### Feature: Payments & Returns

**`Transaction`** — Immutable VNPAY payment records
| Column | Type | Constraints |
|--------|------|-------------|
| transaction_id | INT | PK |
| order_id | INT | FK → Order |
| gateway_ref | VARCHAR(255) | VNPAY transaction ref |
| amount | DECIMAL(12,2) | |
| status | VARCHAR(50) | SUCCESS / FAILED / PENDING |
| created_at | DATETIME | |

**`ReturnRecord`** — Full audit trail for refunds
| Column | Type | Constraints |
|--------|------|-------------|
| return_id | INT | PK |
| order_id | INT | FK → Order |
| transaction_id | INT | FK → Transaction — links refund to the original payment transaction for reconciliation |
| reason_id | INT | FK → ReturnReason |
| status | VARCHAR(50) | |
| created_at | DATETIME | |
| updated_at | DATETIME | NOT NULL |

**`CancelReason`** / **`ReturnReason`** — Static dictionaries
| Column | Type |
|--------|------|
| id | INT PK |
| label | VARCHAR(255) |

---

### Feature: Revenue Reporting

**`ItemRevenue`** — Denormalized, batch-updated reporting table
| Column | Type | Notes |
|--------|------|-------|
| revenue_id | INT | PK |
| product_id | INT | FK → Product |
| period | DATE | e.g. month start date |
| total_revenue | DECIMAL(14,2) | |
| total_quantity | INT | |

---

### MongoDB Collections

**`order_tracking`** — Append-only event log per order
```json
{
  "_id": ObjectId,
  "order_id": Number,          // FK → Order.order_id (MySQL)
  "events": [
    { "status": "CREATED", "note": null, "changed_by": "user_42", "at": ISODate }
  ]
}
```
> Index: `{ order_id: 1 }` (unique)

**`feedbacks`** — Product reviews with embedded staff replies
```json
{
  "_id": ObjectId,
  "product_line_id": Number,   // FK → ProductLine (MySQL)
  "user_id": Number,
  "rate": Number,              // 1–5
  "headline": String,
  "content": String,
  "created_at": ISODate,
  "replies": [{ "staff_id": Number, "content": String, "created_at": ISODate }]
}
```
> Indexes: `{ product_line_id: 1, created_at: -1 }`, `{ user_id: 1 }`

**`reviews`** — System-level feedback with embedded admin replies
```json
{
  "_id": ObjectId,
  "user_id": Number,
  "content": String,
  "created_at": ISODate,
  "replies": [{ "admin_id": Number, "content": String, "created_at": ISODate }]
}
```

---

### Redis Key Groups

| Key Pattern | Type | TTL | Purpose |
|-------------|------|-----|---------|
| `session:{sessionId}` | STRING | 7 days (sliding) | Full user session object |
| `user-session:{userId}` | STRING | 7 days (sliding) | Reverse lookup: userId → sessionId |
| `cart:{userId}` | HASH | 30 days (reset on activity) | field=product_id, value=qty |
| `orders:unpaid` | ZSET | — | score = created_at + 2d; auto-cancel cron |
| `orders:delivered` | ZSET | — | score = delivered_at + 3d; auto-complete cron |
| `product:line:{id}:view_count` | STRING | — | INCR; synced to MySQL every 30 min |
| `product:line:{id}:total_sold` | STRING | — | INCRBY qty; synced to MySQL every 30 min |
| `product:line:{id}:rate_total` | STRING | — | INCRBYFLOAT; synced to MySQL every 30 min |
| `product:line:{id}:rate_count` | STRING | — | INCR; synced to MySQL every 30 min |
| `voucher:count:{code}` | STRING | Until expiry | Remaining uses cache — DECR before MySQL write; prevents race condition under high traffic |

---

## 3. Relationships

```mermaid
erDiagram
    User ||--o{ Address : has
    User ||--o{ Order : places
    Order ||--o{ ProductOrder : contains
    Order ||--o| Transaction : has
    Order ||--o| ReturnRecord : may_have
    ReturnRecord }o--|| Transaction : refunded_via
    Order }o--|| ShippingType : uses
    Order }o--o| Voucher : applies
    ProductOrder }o--|| Product : references
    Product }o--|| ProductLine : belongs_to
    ProductLine }o--|| Category : in
    ProductLine ||--o{ ProductImage : has
    ReturnRecord }o--|| ReturnReason : uses
    Admin ||--o{ Order : manages
```

**Cross-feature relationships (MySQL FK):**
- `Order.user_id` → `User.user_id`
- `ProductOrder.product_id` → `Product.product_id`
- `ReturnRecord.order_id` → `Order.order_id`
- `ReturnRecord.transaction_id` → `Transaction.transaction_id` — refund-to-payment reconciliation

**Cross-store references (soft FK — no DB-level constraint):**
- `order_tracking.order_id` → `Order.order_id` (MySQL)
- `feedbacks.product_line_id` → `ProductLine.product_line_id` (MySQL)
- `feedbacks.user_id` / `reviews.user_id` → `User.user_id` (MySQL)

---

## 4. Conventions

| Convention | Rule |
|-----------|------|
| **Primary Key** | `INT AUTO_INCREMENT` for all MySQL tables |
| **Soft Delete** | `is_deleted TINYINT(1) DEFAULT 0` on `User`; all queries use `WHERE is_deleted = 0` |
| **Timestamps** | `created_at DATETIME NOT NULL` on all tables; `updated_at DATETIME NOT NULL` required on all mutable tables (`User`, `Order`, `Product`, `ReturnRecord`, `Voucher`) — managed by TypeORM `@UpdateDateColumn()` |
| **Enum / Status** | Stored as `VARCHAR(50)`; validated at application layer (TypeScript enum) |
| **Price / Money** | `DECIMAL(12,2)` — never `FLOAT` for financial data |
| **Password** | Bcrypt hash only; `NULL` allowed for OAuth-only accounts |
| **OAuth IDs** | `gg_id`, `fb_id` — nullable with UNIQUE INDEX (allows multiple NULLs) |
| **Snapshot pricing** | `ProductOrder.unit_price` stores price at checkout time — not a FK to current price |

---

## 5. Data Sync Strategy

| Flow | Trigger | Frequency | Data |
|------|---------|-----------|------|
| Redis → MySQL (User) | `is_change = 1` | Cron every 30 min | `login_streak`, `last_login_at` |
| Redis → MySQL (ProductLine) | counter > 0 | Cron every 30 min | `view_count`, `total_sold`, `rate_total`, `rate_count` |
| MySQL → Redis (Session) | Login success | Real-time | Full user object |
| MySQL → MongoDB (Tracking) | Order status change | Real-time | Append event to `order_tracking` |
| MySQL → MongoDB (Feedback) | User submits review | Real-time | Insert new document into `feedbacks` |

> **GETDEL pattern**: Cron reads and deletes Redis counter atomically to avoid double-counting during sync.

---

## 6. Migration Rules

- **Naming format**: `{timestamp}_{short_description}` — e.g. `20260101120000_create_user_table`
- **Tooling**: TypeORM CLI migrations (`typeorm migration:generate`, `migration:run`)
- **Versioning**: One migration file per schema change; never edit a committed migration
- **Rollback policy**: Every migration must implement both `up()` and `down()`; test `down()` in staging before merging
- **Seed data**: Separate seed scripts for static tables (`CancelReason`, `ReturnReason`, `ShippingType`); not included in migration files

---

## 7. Security Notes

### Password Storage
- **All passwords** (both `User` and `Admin`) **must be hashed with Bcrypt** before persisting — plain-text storage is strictly forbidden
- `User.password` is `NULL` for OAuth-only accounts; never store a raw string as a password fallback
- Recommended work factor: `bcrypt.hash(password, 10)`

### Sensitive Field Exclusion in API Responses
Never expose the following columns in any API response. Use NestJS `ClassSerializerInterceptor` + `@Exclude()` from `class-transformer`:

| Table | Fields to exclude |
|-------|------------------|
| `User` | `password`, `gg_id`, `fb_id`, `is_change`, `is_deleted` |
| `Admin` | `password` |
| `Transaction` | `gateway_ref` (expose only to internal admin routes) |

```typescript
// user.entity.ts
import { Exclude } from 'class-transformer';

@Entity()
export class User {
  @Exclude() password: string;
  @Exclude() gg_id: string;
  @Exclude() fb_id: string;
}

// main.ts — enable globally
app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));
```

### Voucher Race Condition
- Before applying a voucher, **DECR** `voucher:count:{code}` in Redis atomically
- If result < 0, reject immediately — do **not** proceed to MySQL
- Sync Redis counter back to `Voucher.used_count` after successful order creation
- This prevents overselling under high concurrency without relying on MySQL row-level locks alone