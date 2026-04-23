# Báo Cáo Phân Tích Kiến Trúc & Mẫu Thiết Kế (Backend NestJS)

Tài liệu này tổng hợp và phân tích kiến trúc phần mềm, các mẫu kiến trúc và mẫu thiết kế đang được áp dụng trực tiếp trong source code của dự án, nhằm phục vụ cho mục đích đối chiếu và kiểm tra tính đáp ứng đối với yêu cầu của bài tập lớn.

---

## I. Kiến trúc: Monolithic (Feature-based)

- **Phong cách đang áp dụng**: **Monolith** (Kiến trúc khối liền mạch).
- **Thiết kế tổ chức**: Feature-Based Modules (chứ không phải chia Layer mỏng).
- **📌 Minh chứng trong thư mục (Structure-proof)**: 
  - Toàn bộ ứng dụng được khởi chạy trên một server Node.js duy nhất (chạy file `src/main.ts`).
  - Mỗi một chức năng nghiệp vụ độc lập được gói gọn chặt chẽ thành một thư mục riêng trong `src/features/` (ví dụ: `src/features/users`, `src/features/orders`, `src/features/products`).
  - Khi chỉnh sửa tính năng `users`, bạn chỉ cần thao tác trong folder `users` mà không phải tìm ở các folder khác. Tuy nhiên, mọi thứ đều nằm chung một codebase và đẩy lên một môi trường duy nhất.

---

## II. Các Mẫu Kiến Trúc Bổ Trợ (Architecture Patterns)

Mặc dù tổng thể là Monolith, bên trong dự án kết hợp các mẫu kiến trúc kinh điển để duy trì độ "Sạch":

### 1. N-Layered Architecture (Kiến trúc N tầng)
- **Giải thích**: Hệ thống được chia nhiệm vụ chặt chẽ từ trên xuống dưới, giới hạn việc gọi vượt cấp. Mỗi lớp nhận request từ lớp trên và xử lý rồi trả về.
- **📌 Minh chứng trong file/code**: 
  - Request đi theo pipeline dọc: `HTTP Request` → `[Middlewares / Guards / Pipes]` → `Controller` → `Service` → `Repository` → `Database`. 
  - Các file đều tuân thủ tách lớp: Trong folder `features/users/`, có ba tầng rõ ràng: `users.controller.ts` (Tầng Web/Routing), `users.service.ts` (Tầng Nghiệp vụ), và `users.repository.ts` (Tầng Dữ liệu). Controller tuyệt đối không có lệnh Query SQL nào.

### 2. Dependency Injection (từ Clean Architecture principles)
- **Giải thích**: Thay vì một lớp tự đi khởi tạo instance (bằng lệnh `new`) của lớp cấp dưới, dependency được "tiêm" vào qua hàm khởi tạo (Constructor). Điều này giúp code lỏng lẻo (decoupled).
- **📌 Minh chứng trong file/code**: 
  - Trong `src/features/users/users.controller.ts`, Service được truyền thẳng vào qua constructor:
    ```typescript
    constructor(private readonly usersService: UsersService) {}
    ```
  - Cấu hình qua File `users.module.ts`: Khai báo `providers: [UsersService]` để báo cho Framework biết đem chích (inject) cái này đi khắp nơi. 

### 3. CQRS (Command Query Responsibility Segregation) - Mức độ cơ bản
- **Giải thích**: Tách biệt rõ ràng luồng Ghi dữ liệu (Commands - làm thay đổi hệ thống) và luồng Đọc dữ liệu (Queries - chỉ trả kết quả).
- **📌 Minh chứng trong code/routing**: 
  - Đọc (Queries): Đi qua Route dạng `@Get(/users)` → Controller -> chạy repo method lấy mảng và map ra DTO (không bao giờ có tác động side effect sinh lỗi).
  - Ghi/Cập nhật (Commands): Route dạng `@Post()`, `@Put()`. Thông thường ở dự án này còn bắn ra các event để xử lý bất đồng bộ sau đi ghi (phá kết nối trực tiếp với logic dài dòng).

---

## III. Mẫu Thiết Kế (Design Patterns) - 3 Phân loại chính

Framework NestJS và codebase hiện tại bắt buộc phải tuân theo nhiều pattern một cách nghiêm túc.

### ❖ Nhóm Tạo Dựng (Creational Patterns)
Liên quan tới cách các đối tượng (Objects) được hệ thống sinh ra từ Class.
1. **Singleton (Đơn bản)**
   - **📌 Minh chứng**: Tất cả các Provider thêm `@Injectable()` trong thư mục `src/features/*/*.service.ts` (như `UsersService`) đều mặc định ở chế độ Singleton (chỉ có duy nhất 1 bộ nhớ phục vụ mọi Request trong toàn bộ dòng đời Server).
2. **Factory (Công xưởng)**
   - **📌 Minh chứng**: Việc kết nối hệ DB. File `src/core/database/mysql.module.ts` dùng hàm `TypeOrmModule.forRootAsync()`. Trợ thủ cấu hình động ở đây đóng vai trò là một nhà máy (Factory), dựa vào biến môi trường `.env` mới bắt đầu rẽ nhánh để 'factory' ra một kết nối DB tương ứng.

### ❖ Nhóm Cấu Trúc (Structural Patterns)
Liên kết các object với nhau thành cấu trúc lớn mạnh mẽ hơn.
1. **Decorator (Trang trí)**
   - **📌 Minh chứng**: Ngập tràn trong dự án. Node.js và NestJS trang trí thêm tính năng trên các function mà không làm thay đổi core của function đó. Bất kỳ Controller nào cũng có `@Controller()`, route dùng `@Get()`, bảo vệ quyền dùng `@UseGuards()`. 
2. **Repository**
   - **📌 Minh chứng**: Có hẳn các file `*.repository.ts` riêng (ví dụ: `src/features/products/products.repository.ts`). Nhiệm vụ của nó bọc toàn bộ code TypeORM / Query. Ở ngoài truyền filter vào, DB đổi từ MySQL qua Postgres thì file cấu trúc bên trong thay đổi nhưng bên ngoài chả biết gì.
3. **Facade**
   - **📌 Minh chứng**: Tầng Service (ví dụ `orders.service.ts`). Giả sử ta gọi hàm `ordersService.create()`. Ở ngầm bên trong, "mặt tiền Facade" này đi gọi DB để tạo Transaction giỏ hàng, đi gọi Repository lấy thông tin người dùng, rồi đá Notification. Người gọi nó (Controller) thấy vô cùng đơn giản.

### ❖ Nhóm Hành Vi (Behavioral Patterns)
Quy định cách các Class/Object giao tiếp dữ liệu / chuyển đổi trạng thái với nhau.
1. **Chain of Responsibility (Chuỗi Trách Nhiệm)**
   - **📌 Minh chứng**: Request Filter Cycle của NestJS. Thể hiện khi Request đến: 
     Request → Middleware (VD ghi Log) → Guard (`JwtAuthGuard` trong `shared/guards`) kiểm tra Token → Interceptor biến đổi output. Tại mỗi điểm dừng, object hiện tại tự quyết tiếp tục xử lý hay reject thẳng ra lỗi `Unauthorized`.
2. **Observer (Quan sát viên / Pub-Sub)**
   - **📌 Minh chứng**: Mục Liên lạc Cross-module (`Cross-feature Communication`). Dự án sử dụng `EventEmitter2` để bắn sự kiện (`emit`). Ở `orders.service.ts` có dòng báo: `this.eventEmitter.emit('order.placed')`. Hệ thống Email đang đứng rình lỏng lẻo ở class khác vội lấy Data và chạy ngầm (Observer).
3. **Strategy (Chiến lược)**
   - **📌 Minh chứng**: Nằm ở Passport Auth cho việc chia chiến lược verify login. Thường đi kèm các class là `LocalStrategy` (chiến lược username/password) hoặc `JwtStrategy` (chiến lược kiểm tra chuỗi JWT). Ta dễ dàng cắm rút chiến lược kiểm tra.

---

## IV. Cấu Trúc C4 Model Đề Xuất (System Context & Container)

Để hoàn thiện bài phân tích (Document cho assignment), đây là sơ đồ mã Mermaid cho thiết kế của dự án, dùng cho C4 Model:

### 1. Level 1: System Context
Quy mô toàn cảnh, xem ứng dụng là cái hộp đen kết nối với thế giới.

```mermaid
C4Context
  title System Context - Ecommerce System
  
  Person(customer, "Khách Hàng", "Người mua sắp online trên Website/App di động")
  Person(admin, "Quản trị viên", "Quản lý sản phẩm, đơn vặt, và thống kê doanh thu")
  
  System(ecommerce, "Hệ Thống Ecommerce", "Cho phép user duyệt sản phẩm, mua sắm và thanh toán")
  
  System_Ext(mailServer, "Email System (SMPT)", "Hệ thống Server gửi Notification")
  System_Ext(vnpay, "Payment Gateway (VNPay)", "Thanh toán giao dịch bên thứ 3")

  Rel(customer, ecommerce, "Xem, tìm hàng, đặt đơn", "HTTPS")
  Rel(admin, ecommerce, "Đăng sản phẩm, xử lý đơn", "HTTPS")
  Rel(ecommerce, mailServer, "Gửi Mail hóa đơn & tài khoản", "API")
  Rel(ecommerce, vnpay, "Xác minh biên lai thanh toán", "API")
```

### 2. Level 2: Container (Vào chi tiết bên trong)
Tách Hộp đen của Ecommerce System ra thành các container mạng.

```mermaid
C4Container
  title Container Context - Ecommerce System
  
  Person(customer, "Khách Hàng", "Browser / Mobile")
  
  System_Ext(mailServer, "Email System (SMPT)")
  System_Ext(vnpay, "VNPay Gateway")

  System_Boundary(c1, "Ecommerce System") {
    Container(webapp, "Web App", "Next.js", "Render HTML, giao tiếp API, và Server Actions")
    Container(backendApi, "Backend API", "NestJS (Node.js)", "Biz Logic, Auth, Routing, N-layer Modules")
    
    ContainerDb(mysql_db, "Relational DB", "MySQL 8", "Lưu Data: Users, Orders, Products...")
    ContainerDb(redis_db, "Cache / Session DB", "Redis 7", "Lưu Cache API, Caching, Streak counters")
    ContainerDb(mongo_db, "NoSQL DB", "MongoDB 7", "Tracking người dùng và Log review")
  }
  
  Rel(customer, webapp, "Truy cập URL", "HTTPS")
  Rel(webapp, backendApi, "Gọi API REST JSON/GraphQL", "HTTPS")
  
  Rel(backendApi, mysql_db, "Đọc/Ghi dữ liệu lõi", "TCP/IP TypeORM")
  Rel(backendApi, redis_db, "I/O Cache nhanh", "TCP/IP Redis-client")
  Rel(backendApi, mongo_db, "Log Tracking", "Mongo Driver")
  
  Rel(backendApi, mailServer, "Dispatch emails", "Node Mailer")
  Rel(backendApi, vnpay, "Xử lý Redirect Thanh toán", "HTTPS")
```
> **Định dạng file:** Markdown tiêu chuẩn. Sơ đồ Mermaid tương thích với hầu hết các bộ render Markdown có hỗ trợ C4 (kể cả GitHub, Notion). Mở file trên GitHub hoặc VSCode Preview với plugin Mermaid để xem kết xuất của biểu đồ đồ họa này.
