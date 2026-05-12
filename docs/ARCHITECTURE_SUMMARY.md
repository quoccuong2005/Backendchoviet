# Báo Cáo Phân Tích Kiến Trúc & Mẫu Thiết Kế (Backend NestJS)

Tài liệu này tổng hợp và phân tích kiến trúc phần mềm, các mẫu kiến trúc và mẫu thiết kế đang được áp dụng trực tiếp trong source code của dự án, nhằm phục vụ cho mục đích đối chiếu và kiểm tra tính đáp ứng đối với yêu cầu của bài tập lớn.

**Cập nhật lần cuối:** 2026-05-11 | **NestJS:** 11.0.1 | **TypeScript:** 5.7.3

---

## I. Kiến trúc: Monolithic (Feature-based)

- **Phong cách đang áp dụng**: **Monolith** (Kiến trúc khối liền mạch).
- **Thiết kế tổ chức**: Feature-Based Modules (không chia Layer mỏng theo chiều ngang).
- **📌 Minh chứng trong thư mục (Structure-proof)**:
  - Toàn bộ ứng dụng được khởi chạy trên một server Node.js duy nhất (file `src/main.ts`).
  - Mỗi chức năng nghiệp vụ độc lập được gói gọn thành một thư mục riêng trong `src/features/` (ví dụ: `src/features/users`, `src/features/orders`, `src/features/products`).
  - Khi chỉnh sửa tính năng `users`, chỉ cần thao tác trong folder `users` mà không phải tìm ở các folder khác.

---

## II. Các Mẫu Kiến Trúc Bổ Trợ (Architecture Patterns)

Mặc dù tổng thể là Monolith, bên trong dự án kết hợp các mẫu kiến trúc kinh điển để duy trì độ "Sạch":

### 1. N-Layered Architecture (Kiến trúc N tầng)

- **Giải thích**: Hệ thống được chia nhiệm vụ chặt chẽ từ trên xuống dưới, giới hạn việc gọi vượt cấp.
- **📌 Minh chứng trong file/code**:
  - Request pipeline dọc: `HTTP Request` → `[Middlewares / Guards / Interceptors / Pipes]` → `Controller` → `Service` → `Repository` → `Database`.
  - Trong folder `features/users/`, có ba tầng rõ ràng: `users.controller.ts` (Tầng Web/Routing), `users.service.ts` (Tầng Nghiệp vụ), `users.repository.ts` (Tầng Dữ liệu). Controller tuyệt đối không có lệnh Query SQL nào.

### 2. Dependency Injection (từ Clean Architecture principles)

- **Giải thích**: Dependency được "tiêm" vào qua Constructor thay vì tự khởi tạo bằng `new`.
- **📌 Minh chứng trong file/code**:
  - `src/features/users/users.controller.ts`:
    ```typescript
    constructor(private readonly usersService: UsersService) {}
    ```
  - `users.module.ts` khai báo `providers: [UsersService]` để NestJS quản lý việc inject.

### 3. Repository Pattern (Data Abstraction)

- **Giải thích**: Tách biệt hoàn toàn code truy cập DB ra khỏi Business Logic. Mỗi feature có file `*.repository.ts` riêng.
- **📌 Minh chứng**: `BaseAbstractRepository` trong `src/shared/base/` cung cấp CRUD generic. Các repository con (vd: `products.repository.ts`) kế thừa và mở rộng theo nghiệp vụ đặc thù.

### 4. CQRS (Command Query Responsibility Segregation) — Mức độ cơ bản

- **Giải thích**: Tách biệt luồng Ghi dữ liệu (Commands) và luồng Đọc dữ liệu (Queries).
- **📌 Minh chứng trong routing**:
  - Đọc (Queries): Route `@Get()` → không có side effect.
  - Ghi (Commands): Route `@Post()`, `@Patch()`, `@Delete()` → bắn EventEmitter2 events xử lý bất đồng bộ sau khi ghi.

---

## III. Mẫu Thiết Kế (Design Patterns) — 3 Phân loại chính

### ❖ Nhóm Tạo Dựng (Creational Patterns)

1. **Singleton**
   - **📌 Minh chứng**: Tất cả Provider có `@Injectable()` trong `src/features/*/*.service.ts` mặc định ở chế độ Singleton — một instance duy nhất phục vụ mọi Request trong toàn bộ vòng đời server.

2. **Factory**
   - **📌 Minh chứng**: `src/core/database/mysql.module.ts` dùng `TypeOrmModule.forRootAsync()`. Config factory đọc biến môi trường `.env` để khởi tạo kết nối DB động (development vs production). Tương tự với `mongo.module.ts` và `redis.module.ts`.

### ❖ Nhóm Cấu Trúc (Structural Patterns)

1. **Decorator (Trang trí)**
   - **📌 Minh chứng**: Ngập tràn trong toàn dự án — `@Controller()`, `@Get()`, `@UseGuards()`, `@Injectable()`. Custom decorators trong `src/shared/decorators/`: `@CurrentUser()` (extract user từ session), `@Public()` (bỏ qua auth).

2. **Repository**
   - **📌 Minh chứng**: Các file `*.repository.ts` (ví dụ: `src/features/products/products.repository.ts`) bọc toàn bộ code TypeORM/Query. Đổi từ MySQL sang Postgres thì chỉ sửa bên trong Repository, layer trên không biết.

3. **Facade**
   - **📌 Minh chứng**: Tầng Service là "mặt tiền" đơn giản hóa. Ví dụ `orders.service.ts` khi tạo đơn hàng: xác thực cart, gọi các repository, tính toán giá, tích hợp VNPay, bắn event audit — Controller chỉ gọi một dòng `ordersService.create()`.

### ❖ Nhóm Hành Vi (Behavioral Patterns)

1. **Chain of Responsibility (Chuỗi Trách Nhiệm)**
   - **📌 Minh chứng**: Request Filter Cycle của NestJS. Pipeline thực tế:
     ```
     Request
       → CORS Middleware
       → SessionAuthGuard / AdminSessionAuthGuard (kiểm tra Redis session)
       → RolesGuard (kiểm tra role)
       → PermissionGuard (kiểm tra permission)
       → ValidationPipe (validate DTO)
       → Controller
     ```
     Mỗi Guard tự quyết `pass` hay trả về `401/403`.

2. **Observer (Pub-Sub)**
   - **📌 Minh chứng**: `EventEmitter2` tại `src/shared/constants/events.constant.ts`. Ví dụ: `orders.service.ts` bắn `order.placed` event → module audit MongoDB lắng nghe và ghi log bất đồng bộ (fire-and-forget, không block response).

3. **Strategy (Chiến lược)**
   - **📌 Minh chứng**: Guards hệ thống triển khai Strategy pattern — `SessionAuthGuard` (kiểm tra Redis session user), `AdminSessionAuthGuard` (session admin), `RolesGuard` (so khớp Role), `PermissionGuard` (so khớp Permission). Mỗi Guard là một chiến lược xác thực độc lập, có thể cắm rút.

4. **State Machine (Máy Trạng Thái)**
   - **📌 Minh chứng**: `src/features/orders/utils/order-state-machine.ts`. Đơn hàng có các trạng thái xác định (PENDING → CONFIRMED → SHIPPING → DELIVERED / CANCELLED) với transition rules nghiêm ngặt. Service không thể nhảy trạng thái tùy tiện.

---

## IV. Thực Trạng Features (Feature Inventory)

### Đã triển khai đầy đủ (9 modules)

| Module | Path | Nội dung chính |
|--------|------|----------------|
| **Users** | `src/features/users/` | CRUD user, đổi mật khẩu, profile |
| **Auth** | `src/features/auth/` | Đăng nhập/đăng ký, tạo session Redis |
| **Admins** | `src/features/admins/` | Quản lý admin (tách biệt với Users) |
| **Products** | `src/features/products/` | Sản phẩm, danh mục, biến thể (ProductLine), hình ảnh Cloudinary |
| **Cart** | `src/features/cart/` | Giỏ hàng Redis Hash, TTL 30 ngày |
| **Orders** | `src/features/orders/` | Đặt hàng, State Machine, admin order management |
| **Addresses** | `src/features/addresses/` | Địa chỉ giao hàng CRUD |
| **Payments** | `src/features/payments/` | Tích hợp VNPay (sandbox) |
| **Roles & Permissions** | `src/features/roles/`, `src/features/permissions/` | RBAC đầy đủ — entity, repo, service, guard |

### Đã tạo skeleton, chưa triển khai (5 modules)

| Module | Path | Kế hoạch |
|--------|------|-----------|
| **Vouchers** | `src/features/vouchers/` | Mã giảm giá, atomic Redis để tránh race condition |
| **Reviews** | `src/features/reviews/` | Đánh giá sản phẩm (MongoDB) |
| **Returns** | `src/features/returns/` | Quy trình hoàn trả hàng |
| **Cron** | `src/features/cron/` | Đồng bộ hot counters Redis → MySQL mỗi 30 phút |

---

## V. Kiến Trúc Xác Thực (Authentication Architecture)

Dự án dùng **Redis Session-based Authentication** (không phải JWT thuần).

```
Đăng nhập:
  Client POST /auth/login → AuthService xác thực → Tạo sessionId → Lưu vào Redis (key: session:{sessionId}) → Trả sessionId về client

Request tiếp theo:
  Client gửi sessionId trong header x-auth-signature
  → SessionAuthGuard đọc Redis → Nếu hết hạn/không tồn tại → 401
  → Nếu hợp lệ → attach user vào request → tiếp tục pipeline
```

**Guards phân cấp:**
```
SessionAuthGuard        → Validate user session (src/shared/guards/session-auth.guard.ts)
AdminSessionAuthGuard   → Validate admin session (src/shared/guards/admin-session-auth.guard.ts)
RolesGuard              → Kiểm tra role của user (src/shared/guards/roles.guard.ts)
PermissionGuard         → Kiểm tra permission cụ thể (src/shared/guards/permission.guard.ts)
```

---

## VI. Kiến Trúc Lưu Trữ (Storage Architecture)

### MySQL 8 (TypeORM) — Dữ liệu giao dịch

Lưu: Users, Admins, Products, Categories, ProductLines, ProductImages, Orders, OrderItems, Addresses, Roles, Permissions

- Soft delete: `deleted_at` column trong `BaseEntity` (`@DeleteDateColumn`)
- Relationships: Users ↔ Orders, Products ↔ Categories, Roles ↔ Permissions

### MongoDB 7 (Mongoose) — Audit Trail / Event Log

Lưu: Order audit trail (append-only logs) — ghi qua EventEmitter2 (eventual consistency, không block).

### Redis 7 (ioredis) — Cache & Temporary Data

| Key Pattern | Mục đích | TTL |
|-------------|----------|-----|
| `session:{sessionId}` | User session | Configurable |
| `admin_session:{sessionId}` | Admin session | Configurable |
| `cart:{userId}` | Giỏ hàng (Redis Hash) | 30 ngày |
| `products:view_count:*` | Hot view counter | 30 phút sync |
| `orders:total_sold:*` | Hot sold counter | 30 phút sync |
| Generic KV | Cache API response | Per-use |

---

## VII. Request Pipeline (chi tiết từ main.ts)

```
HTTP Request
  ↓
CORS (tất cả origin trong dev)
  ↓
Global prefix /api (exclude /vnp_return)
  ↓
API Versioning URI-based (default v1: /api/v1/...)
  ↓
ValidationPipe (whitelist: true, forbidNonWhitelisted: true, transform: true)
  ↓
GlobalExceptionFilter (src/shared/filters/global-exception.filter.ts)
  ↓
ResponseTransformInterceptor (src/shared/interceptors/response-transform.interceptor.ts)
  ↓
ClassSerializerInterceptor (áp dụng @Exclude decorators trên DTO)
  ↓
Guard Chain (Session → Role → Permission)
  ↓
Controller → Service → Repository → Database
  ↓
EventEmitter2 (async fire-and-forget sau khi xử lý)
  ↓
Transformed Response
```

---

## VIII. Cấu Trúc C4 Model

### Level 1: System Context

```mermaid
C4Context
  title System Context - Ecommerce System

  Person(customer, "Khách Hàng", "Người mua sắm online qua Website/App di động")
  Person(admin, "Quản trị viên", "Quản lý sản phẩm, đơn hàng, và thống kê")

  System(ecommerce, "Hệ Thống Ecommerce", "Cho phép user duyệt sản phẩm, mua sắm và thanh toán")

  System_Ext(mailServer, "Email System (SMTP)", "Gửi email xác nhận và thông báo")
  System_Ext(vnpay, "Payment Gateway (VNPay)", "Xử lý thanh toán trực tuyến")
  System_Ext(cloudinary, "Cloudinary CDN", "Lưu trữ và phân phối hình ảnh sản phẩm")

  Rel(customer, ecommerce, "Xem, tìm hàng, đặt đơn", "HTTPS")
  Rel(admin, ecommerce, "Đăng sản phẩm, xử lý đơn", "HTTPS")
  Rel(ecommerce, mailServer, "Gửi mail hóa đơn & tài khoản", "SMTP")
  Rel(ecommerce, vnpay, "Redirect thanh toán & xác minh", "HTTPS")
  Rel(ecommerce, cloudinary, "Upload & phân phối hình ảnh", "HTTPS API")
```

### Level 2: Container

```mermaid
C4Container
  title Container Context - Ecommerce System

  Person(customer, "Khách Hàng", "Browser / Mobile App")
  Person(admin, "Quản trị viên", "Browser")

  System_Ext(mailServer, "Email System (SMTP)")
  System_Ext(vnpay, "VNPay Gateway")
  System_Ext(cloudinary, "Cloudinary CDN")

  System_Boundary(c1, "Ecommerce System") {
    Container(webapp, "Web App", "Next.js", "Render HTML, giao tiếp API, Server Actions")
    Container(backendApi, "Backend API", "NestJS 11 / Node.js", "Biz Logic, Auth, Routing, N-layer Modules")

    ContainerDb(mysql_db, "Relational DB", "MySQL 8", "Users, Orders, Products, Roles, Permissions...")
    ContainerDb(redis_db, "Cache / Session DB", "Redis 7", "Sessions, Cart, Hot Counters, Cache")
    ContainerDb(mongo_db, "Audit Log DB", "MongoDB 7", "Order audit trail (event log)")
  }

  Rel(customer, webapp, "Truy cập URL", "HTTPS")
  Rel(admin, webapp, "Truy cập admin panel", "HTTPS")
  Rel(webapp, backendApi, "Gọi REST API", "HTTPS/JSON")

  Rel(backendApi, mysql_db, "Đọc/Ghi dữ liệu giao dịch", "TCP TypeORM")
  Rel(backendApi, redis_db, "Session & Cache I/O", "TCP ioredis")
  Rel(backendApi, mongo_db, "Ghi audit log", "TCP Mongoose")

  Rel(backendApi, mailServer, "Dispatch notification emails", "SMTP Nodemailer")
  Rel(backendApi, vnpay, "Tạo URL thanh toán & verify IPN", "HTTPS")
  Rel(backendApi, cloudinary, "Upload product images", "HTTPS SDK")
```

### Level 3: Component (Backend API — src/ structure)

```mermaid
C4Component
  title Component - Backend API (NestJS)

  Container_Boundary(api, "Backend API") {
    Component(core, "Core Infrastructure", "mysql.module, mongo.module, redis.module, cloudinary", "Kết nối DB, Cache, File storage")
    Component(shared, "Shared Layer", "Guards, Filters, Interceptors, Base classes", "Cross-cutting concerns")

    Component(auth, "Auth Module", "auth.controller, auth.service", "Login, Register, Session management")
    Component(users, "Users Module", "users.controller/service/repository", "CRUD user profile")
    Component(admins, "Admins Module", "admins.service/repository", "Admin user management")
    Component(products, "Products Module", "Products/Categories/ProductLines/Images", "Catalog management")
    Component(cart, "Cart Module", "cart-redis.service", "Redis Hash-based cart")
    Component(orders, "Orders Module", "orders.service, order-state-machine", "Order lifecycle")
    Component(payments, "Payments Module", "vnpay.service", "VNPay integration")
    Component(addresses, "Addresses Module", "addresses CRUD", "Shipping addresses")
    Component(rbac, "RBAC Module", "roles + permissions", "Role-based access control")
  }

  Rel(auth, shared, "Dùng Guards, Filters")
  Rel(orders, cart, "Đọc cart → tạo order")
  Rel(orders, payments, "Tạo payment URL")
  Rel(products, core, "Cloudinary upload")
```

---

## IX. Danh Sách File Cấu Trúc Dự Án

```
src/
├── main.ts                         # Entry point, global config
├── app.module.ts                   # Root module
├── config/
│   ├── database.config.ts          # MySQL config (Joi validated)
│   ├── mongo.config.ts             # MongoDB config
│   ├── redis.config.ts             # Redis config
│   └── jwt.config.ts               # JWT config (legacy/reference)
├── core/
│   ├── database/                   # mysql, mongo, redis modules
│   ├── cloudinary/                 # File upload module
│   └── cache/cache.service.ts      # Redis wrapper
├── features/
│   ├── auth/                       # Authentication
│   ├── users/                      # User management
│   ├── admins/                     # Admin management
│   ├── products/                   # Product catalog (complex)
│   ├── cart/                       # Redis cart
│   ├── orders/                     # Order + state machine
│   ├── addresses/                  # Shipping addresses
│   ├── payments/                   # VNPay
│   ├── roles/                      # RBAC roles
│   ├── permissions/                # RBAC permissions
│   ├── vouchers/                   # [skeleton]
│   ├── reviews/                    # [skeleton]
│   ├── returns/                    # [skeleton]
│   └── cron/                       # [skeleton]
└── shared/
    ├── base/                       # BaseEntity, BaseRepository, BaseService
    ├── constants/                  # Enums, error codes, event names, Redis keys
    ├── decorators/                 # @CurrentUser(), @Public()
    ├── dto/                        # BaseResponse, Pagination DTOs
    ├── filters/                    # GlobalExceptionFilter
    ├── guards/                     # Session, Admin, Roles, Permission guards
    ├── interceptors/               # ResponseTransformInterceptor
    ├── seeds/                      # Database seeder
    └── utils/                      # hash, format, pagination helpers
```

---

> **Định dạng file:** Markdown tiêu chuẩn. Sơ đồ Mermaid tương thích với GitHub, Notion, VSCode Preview (Mermaid plugin). Mở file trên GitHub hoặc dùng VSCode + Mermaid Preview để xem biểu đồ đồ họa.
