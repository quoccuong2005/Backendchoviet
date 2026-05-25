# Báo Cáo Phân Tích Kiến Trúc & Mẫu Thiết Kế (Backend NestJS)

Tài liệu này tổng hợp và phân tích kiến trúc phần mềm, các mẫu kiến trúc và mẫu thiết kế đang được áp dụng trực tiếp trong source code của dự án, nhằm phục vụ cho mục đích đối chiếu và kiểm tra tính đáp ứng đối với yêu cầu của bài tập lớn.

**Cập nhật lần cuối:** 2026-05-15 | **NestJS:** 11.0.1 | **TypeScript:** 5.7.3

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

5. **Template Method (Phương Thức Khuôn Mẫu)**
   - **Giải thích**: Lớp cha định nghĩa khung thuật toán (CRUD generic), lớp con kế thừa và override hook method theo nghiệp vụ riêng.
   - **📌 Minh chứng**:
     - `src/shared/base/base.abstract.repository.ts:18-69` — `BaseRepositoryAbstract<T>` cung cấp `create()`, `findOneById()`, `findAll()`, `update()`, `softDelete()`.
     - `src/shared/base/base.abstract.service.ts:9-40` — `BaseServiceAbstract<T>` delegate xuống repository.
     - `src/features/orders/orders.repository.ts:10-12` — `OrdersRepository extends BaseRepositoryAbstract` và bổ sung `findByUser()`, `findOneByIdWithItems()`, `findAllWithFilters()`.

6. **Adapter (Bộ Chuyển Đổi)**
   - **Giải thích**: Bọc SDK của bên thứ ba thành interface nội bộ thuần Nest — đổi provider chỉ cần sửa Adapter.
   - **📌 Minh chứng**:
     - `src/core/cloudinary/cloudinary.service.ts:1-32` — bọc `cloudinary.v2.uploader.upload_stream()` thành `uploadImage()` / `deleteImage()`.
     - `src/core/cloudinary/cloudinary.provider.ts:4-14` — `useFactory` adapt config từ `ConfigService` sang Cloudinary SDK config.
     - `src/features/payments/vnpay.service.ts` — adapt giao thức VNPay (build URL + checksum HMAC-SHA512) thành method `createPaymentUrl()`, `verifyReturn()`.
     - `src/shared/email/email.service.ts` — Nodemailer + EJS template render bọc thành `sendOrderConfirmation()`, `sendOtp()`.

7. **Proxy (Ủy Quyền)**
   - **Giải thích**: Interceptor đóng vai trò proxy bọc response stream, biến đổi đầu ra trước khi đến client.
   - **📌 Minh chứng**: `src/shared/interceptors/response-transform.interceptor.ts:19-40` — implement `NestInterceptor`, wrap response thành `{statusCode, message, data}` envelope.

8. **Builder (Người Xây Dựng)**
   - **Giải thích**: TypeORM QueryBuilder dạng fluent API, gọi `.where().orderBy().skip().take()` chain động theo filter DTO.
   - **📌 Minh chứng**:
     - `src/features/orders/orders.repository.ts:50-76` — `findAllWithFilters()` build query động từ `FilterOrderDto`.
     - `src/features/products/categories.repository.ts:28-50` — `createQueryBuilder('category').addOrderBy().skip().take().getManyAndCount()`.
     - `src/shared/dto/pagination.dto.ts:5-21` — `PaginationDto` có computed `get skip()` (builder-like transformation).

9. **Composite (Kết Hợp)**
   - **Giải thích**: Cấu trúc cây cha-con, mỗi nút có thể chứa nhiều nút con cùng kiểu.
   - **📌 Minh chứng**:
     - `src/features/products/entities/category.entity.ts:16-17` — `Category` `@OneToMany` → `ProductLine[]`.
     - `src/features/products/entities/product-line.entity.ts:45-46` — `ProductLine` `@OneToMany` → `Product[]`.
     - Hình thành tree `Category → ProductLine → Product`.

10. **Data Mapper / DTO**
    - **Giải thích**: DTO tách input/output khỏi entity; `@Exclude()` lọc field nhạy cảm khi serialize.
    - **📌 Minh chứng**:
      - `src/shared/dto/base-response.dto.ts:1-11` — envelope DTO chuẩn hóa response.
      - `src/features/products/dto/create-product.dto.ts:1-58` — input DTO validate + transform.
      - `src/features/admins/entities/admin.entity.ts:17-18` — `@Exclude()` ẩn `password` khi gửi ra client (qua `ClassSerializerInterceptor`).

11. **Producer-Consumer (Hàng Đợi Tác Vụ)**
    - **Giải thích**: Service đóng vai trò Producer đẩy job vào BullMQ queue (Redis); Worker process riêng đóng vai trò Consumer xử lý async — decoupled hoàn toàn về thời gian và tiến trình.
    - **📌 Minh chứng**:
      - `src/features/orders/orders.service.ts:226-254` — `emailOrderQueue.add(job, payload, {attempts: 3, backoff: exponential})`.
      - `src/workers/email-order.worker.ts:19-39` — Worker lắng nghe queue `EMAIL_ORDER`, dispatch theo `job.name`.
      - `src/shared/constants/queue.constant.ts:1-6` — định nghĩa queue `EMAIL_OTP`, `EMAIL_ORDER`.

12. **Command (Mệnh Lệnh) — qua BullMQ Job**
    - **Giải thích**: Mỗi job BullMQ là một command đóng gói `name + payload`; Consumer dispatch theo tên command (giống Command Dispatcher).
    - **📌 Minh chứng**: `src/workers/email-order.worker.ts:19-39` — `switch(job.name)` xử lý `ORDER_CONFIRMATION_JOB` / `PAYMENT_SUCCESS_JOB`.

13. **Mediator (Trung Gian Pub-Sub)**
    - **Giải thích**: `EventEmitter2` là trung tâm trung gian giải khớp các module — module A emit event, các module B/C/D listen, không gọi trực tiếp lẫn nhau.
    - **📌 Minh chứng**:
      - `src/shared/constants/events.constant.ts:1-31` — khai báo 12+ event types.
      - `src/features/orders/orders.service.ts:193-197` — emit `ORDER_PLACED`.
      - `src/features/notifications/notifications.listener.ts:40-98` — `@OnEvent()` bắt 5 events khác nhau, fire-and-forget.

14. **Memento (Snapshot Trạng Thái)**
    - **Giải thích**: Khi tạo đơn, sao chép giá trị địa chỉ và thông tin sản phẩm vào `Order` / `OrderItem` thay vì FK — bảo toàn trạng thái tại thời điểm checkout dù dữ liệu gốc thay đổi sau này.
    - **📌 Minh chứng**:
      - `src/features/orders/entities/order.entity.ts:29-46` — Order lưu trực tiếp `recipient_name`, `phone`, `province`, `district`, `ward`, `street` (không FK Address).
      - `src/features/orders/entities/order-item.entity.ts:26-40` — OrderItem snapshot `product_name`, `sku`, `unit_price`.
      - `src/features/orders/orders.service.ts:125-175` — `createOrder()` copy dữ liệu vào columns.

15. **Specification / Query Object**
    - **Giải thích**: DTO encapsulate tiêu chí filter, Repository biến thành WHERE clause động.
    - **📌 Minh chứng**:
      - `src/features/orders/dto/filter-order.dto.ts:18-50` — `FilterOrderDto` (status, user_id, sort, order).
      - `src/features/orders/orders.repository.ts:50-76` — đọc DTO → build `andWhere()` từng nhánh.

16. **Iterator / Pagination**
    - **Giải thích**: Offset-limit pagination util tính `total_pages`, `has_next`, `has_prev` cho client lặp duyệt trang.
    - **📌 Minh chứng**:
      - `src/shared/utils/pagination.util.ts:18-37` — `buildPaginationResponse()`.
      - `src/features/orders/orders.repository.ts:71` — `query.skip(filters.skip).take(filters.limit)`.

17. **Retry / Backoff (Resilience)**
    - **Giải thích**: BullMQ job config retry 3 lần với exponential backoff tránh dồn dập external service khi lỗi tạm thời.
    - **📌 Minh chứng**:
      - `src/features/orders/orders.service.ts:249-253` — `{attempts: 3, backoff: {type:'exponential', delay:1000}}`.
      - `src/features/auth/auth.service.ts:204-206` — config tương tự cho OTP email.

18. **Pessimistic Lock (Đồng Bộ Tương Tranh)**
    - **Giải thích**: Khi nhiều user collect voucher cùng lúc, dùng MySQL transaction + `setLock('pessimistic_write')` kết hợp Redis lock key TTL 30s để khoá row, tránh oversell.
    - **📌 Minh chứng**:
      - `src/features/vouchers/vouchers.service.ts:129-150` — `dataSource.transaction()` + `setLock('pessimistic_write')` trước khi check `collected_count`.
      - `src/shared/constants/redis-keys.constant.ts:20-21` — `VOUCHER_LOCK(voucherId)`, TTL 30s.

19. **Idempotency / Rate Limit qua Redis Counter**
    - **Giải thích**: OTP resend bị giới hạn 1 phút/lần, attempts đếm trong 5 phút — ngăn brute-force và lạm dụng.
    - **📌 Minh chứng**:
      - `src/shared/constants/redis-keys.constant.ts:5-6` — `EMAIL_OTP_ATTEMPTS` (5 min), `EMAIL_OTP_RESEND` (1 min).
      - `src/features/auth/auth.service.ts:145-223` — `incrementOtpAttempts()` chặn khi vượt `MAX_ATTEMPTS`.

---

## III-bis. Các Mẫu Kiến Trúc Bổ Sung (Bổ sung sau khi scout)

1. **Polyglot Persistence (Đa Loại Lưu Trữ)**
   - **Giải thích**: Mỗi loại dữ liệu được phân bổ đúng store: giao dịch → MySQL, audit log/contents → MongoDB, session/cart/counter → Redis.
   - **📌 Minh chứng**: `src/core/database/mysql.module.ts:1-24`, `mongo.module.ts:1-16`, `redis.module.ts:1-27`.

2. **Event-Driven Architecture (Trong-Tiến-Trình + Liên-Tiến-Trình)**
   - **Giải thích**: Hai tầng event — EventEmitter2 cho domain event trong tiến trình; BullMQ qua Redis queue cho job liên tiến trình (worker riêng).
   - **📌 Minh chứng**: `src/shared/constants/events.constant.ts:1-31`, `src/workers/all.worker.ts:1-74`.

3. **Background Job / Worker Process**
   - **Giải thích**: `src/workers/` chạy như Node process độc lập, không chia tài nguyên CPU/memory với main API server.
   - **📌 Minh chứng**: `src/workers/all.worker.ts`, `email-order.worker.ts`, `email-otp.worker.ts`.

4. **Cache-Aside**
   - **Giải thích**: Đọc Redis trước, miss → DB → ghi lại Redis; voucher remaining count, hot counter view/sold đều theo mẫu này.
   - **📌 Minh chứng**: `src/features/vouchers/vouchers.service.ts:152-158`, `src/core/cache/cache.service.ts`.

5. **Sliding Window TTL Session**
   - **Giải thích**: Mỗi request hợp lệ gia hạn TTL session trong Redis — user active không bị logout.
   - **📌 Minh chứng**: `src/shared/guards/session-auth.guard.ts:55-62` — `await expire(session_key, REDIS_TTL.SESSION)`.

6. **Hexagonal-lite / Ports & Adapters qua String Token DI**
   - **Giải thích**: Service inject `@Inject('XxxRepositoryInterface')` thay vì concrete class → cho phép swap implementation (mock test, đổi DB) mà không sửa service.
   - **📌 Minh chứng**: `src/features/vouchers/vouchers.module.ts:28-36` — `{provide: 'VouchersRepositoryInterface', useClass: VouchersRepository}`; `src/features/vouchers/vouchers.service.ts:25-26` — `@Inject('VouchersRepositoryInterface')`.

7. **API Versioning (URI-Based)**
   - **Giải thích**: `enableVersioning({type: VersioningType.URI, defaultVersion: '1'})` — route mặc định `/api/v1/*`, hỗ trợ `@Version('2')` cho breaking change tương lai.
   - **📌 Minh chứng**: `src/main.ts:51-55`.

8. **Real-Time Push qua SSE Gateway**
   - **Giải thích**: `NotificationsGateway` duy trì `Map<userId, Subject[]>` in-memory; listener emit → `subject.next()` → SSE stream tới browser. (Single-node only).
   - **📌 Minh chứng**: `src/features/notifications/notifications.sse.controller.ts:39-53`, `notifications.gateway.ts`.

9. **Scheduled Job / Cron**
   - **Giải thích**: `@Cron()` chạy task định kỳ (đánh dấu voucher hết hạn 00:00 mỗi ngày, đồng bộ hot counter mỗi 30 phút).
   - **📌 Minh chứng**: `src/features/cron/voucher-expiry.cron.ts:16` — `@Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)`.

10. **Soft-Delete Universal**
    - **Giải thích**: Mọi entity kế thừa `BaseEntity` đều có `deleted_at` + `is_deleted` — repository CRUD generic mặc định filter `is_deleted: 0`.
    - **📌 Minh chứng**: `src/shared/base/base.entity.ts:36-37` — `@DeleteDateColumn() deleted_at`; `src/shared/base/base.abstract.repository.ts` filter mặc định.

11. **Response Envelope**
    - **Giải thích**: Mọi response API đều được wrap thành `{statusCode, message, data}` qua interceptor global — frontend nhận format thống nhất.
    - **📌 Minh chứng**: `src/shared/interceptors/response-transform.interceptor.ts:19-40`.

---

## IV. Thực Trạng Features (Feature Inventory)

### Đã triển khai đầy đủ (9 modules)

| Module                  | Path                                               | Nội dung chính                                                  |
| ----------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| **Users**               | `src/features/users/`                              | CRUD user, đổi mật khẩu, profile                                |
| **Auth**                | `src/features/auth/`                               | Đăng nhập/đăng ký, tạo session Redis                            |
| **Admins**              | `src/features/admins/`                             | Quản lý admin (tách biệt với Users)                             |
| **Products**            | `src/features/products/`                           | Sản phẩm, danh mục, biến thể (ProductLine), hình ảnh Cloudinary |
| **Cart**                | `src/features/cart/`                               | Giỏ hàng Redis Hash, TTL 30 ngày                                |
| **Orders**              | `src/features/orders/`                             | Đặt hàng, State Machine, admin order management                 |
| **Addresses**           | `src/features/addresses/`                          | Địa chỉ giao hàng CRUD                                          |
| **Payments**            | `src/features/payments/`                           | Tích hợp VNPay (sandbox)                                        |
| **Roles & Permissions** | `src/features/roles/`, `src/features/permissions/` | RBAC đầy đủ — entity, repo, service, guard                      |

### Đã tạo skeleton, chưa triển khai (5 modules)

| Module       | Path                     | Kế hoạch                                          |
| ------------ | ------------------------ | ------------------------------------------------- |
| **Vouchers** | `src/features/vouchers/` | Mã giảm giá, atomic Redis để tránh race condition |
| **Reviews**  | `src/features/reviews/`  | Đánh giá sản phẩm (MongoDB)                       |
| **Returns**  | `src/features/returns/`  | Quy trình hoàn trả hàng                           |
| **Cron**     | `src/features/cron/`     | Đồng bộ hot counters Redis → MySQL mỗi 30 phút    |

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

| Key Pattern                 | Mục đích              | TTL          |
| --------------------------- | --------------------- | ------------ |
| `session:{sessionId}`       | User session          | Configurable |
| `admin_session:{sessionId}` | Admin session         | Configurable |
| `cart:{userId}`             | Giỏ hàng (Redis Hash) | 30 ngày      |
| `products:view_count:*`     | Hot view counter      | 30 phút sync |
| `orders:total_sold:*`       | Hot sold counter      | 30 phút sync |
| Generic KV                  | Cache API response    | Per-use      |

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
