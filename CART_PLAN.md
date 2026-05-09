# Bản Kế Hoạch Triển Khai Tính Năng Cart (Giỏ Hàng)

Dựa trên tài liệu `API_SPEC.md` và `DATABASE.md`, tính năng giỏ hàng sẽ được xây dựng hoàn toàn dựa trên **Redis** để đảm bảo hiệu suất cao, giảm tải truy xuất đọc/ghi liên tục cho MySQL.

---

## 1. Kiến Trúc Dữ Liệu (Redis)

### 1.1. Lựa chọn cấu trúc: `HASH`
Mỗi user sẽ có một giỏ hàng riêng biệt lưu dưới dạng Hash trong Redis.
- **Key Format:** `cart:{userId}` (Ví dụ: `cart:42`)
- **Field:** `product_id` (ID của sản phẩm trong MySQL)
- **Value:** `quantity` (Số lượng - kiểu số nguyên)

*Ví dụ dữ liệu trong Redis:*
```redis
HSET cart:42 101 2
HSET cart:42 105 1
```
*(User ID 42 đang có 2 sản phẩm ID 101 và 1 sản phẩm ID 105 trong giỏ)*

### 1.2. Chính sách vòng đời (TTL)
- **Hạn sử dụng:** 30 ngày (2,592,000 giây)
- **Cơ chế gia hạn:** Mọi thao tác tương tác với giỏ hàng (`GET`, `POST`, `DELETE`) đều phải đính kèm lệnh `EXPIRE cart:{userId} 2592000` để reset lại bộ đếm 30 ngày. Điều này đảm bảo giỏ hàng chỉ tự huỷ khi user không hoạt động trong 1 tháng.

---

## 2. Kiến Trúc Mã Nguồn (NestJS)

Khởi tạo một module mới: `src/features/cart`

```text
src/features/cart/
├── cart.module.ts
├── cart.controller.ts
├── cart.service.ts
└── dto/
    ├── add-to-cart.dto.ts
    └── update-cart.dto.ts
```

### Dependency Injection
- `CartModule` cần import `RedisModule` (để gọi `ioredis`) và `ProductsModule` (để truy vấn chi tiết giá cả, hình ảnh từ MySQL).

---

## 3. Luồng Xử Lý API Chi Tiết

### 3.1. Thêm / Cập nhật sản phẩm vào giỏ
- **Endpoint:** `POST /cart`
- **Auth:** Require Token -> Extract `userId`
- **Body:**
  ```typescript
  {
    "product_id": number,
    "quantity": number // Số lượng muốn thêm (hoặc tổng số lượng mới tuỳ logic)
  }
  ```
- **Luồng xử lý:**
  1. Gọi `ProductsService` kiểm tra `product_id` có tồn tại không.
  2. Kiểm tra `stock` (tồn kho) của sản phẩm có >= `quantity` không.
  3. Nếu không hợp lệ -> Ném lỗi `400 BadRequest`.
  4. Nếu hợp lệ -> Gọi Redis `HINCRBY cart:{userId} {product_id} {quantity}` (Cộng dồn số lượng) hoặc `HSET` (Ghi đè số lượng).
  5. Gọi Redis `EXPIRE cart:{userId} 2592000`.
  6. Trả về Response Message "Đã thêm vào giỏ hàng".

### 3.2. Lấy danh sách giỏ hàng
- **Endpoint:** `GET /cart`
- **Auth:** Require Token -> Extract `userId`
- **Luồng xử lý:**
  1. Gọi Redis `HGETALL cart:{userId}`. Kết quả: `{ "101": "2", "105": "1" }`.
  2. Gọi Redis `EXPIRE cart:{userId} 2592000`.
  3. Extract mảng keys `[101, 105]`.
  4. Gọi `ProductsRepository` query MySQL với `WHERE product_id IN (101, 105)`, join kèm `ProductLine` và `ProductImage` để lấy tên, hình ảnh, giá bán (`price`).
  5. **Map dữ liệu:** Duyệt qua danh sách product lấy từ MySQL, gắn `quantity` tương ứng từ Redis vào.
  6. **Tính toán:** Tính tổng tiền `total_price = sum(price * quantity)`.
  7. Lọc các sản phẩm không còn tồn tại hoặc hết hàng (`is_available = false`) để báo cho FE.
- **Response:**
  ```json
  {
    "items": [
      {
        "product_id": 101,
        "name": "Áo thun Eco",
        "image_url": "https://...",
        "price": 150000,
        "quantity": 2,
        "subtotal": 300000,
        "is_available": true
      }
    ],
    "total_price": 300000
  }
  ```

### 3.3. Xoá 1 sản phẩm khỏi giỏ
- **Endpoint:** `DELETE /cart/:productId`
- **Auth:** Require Token -> Extract `userId`
- **Luồng xử lý:**
  1. Gọi Redis `HDEL cart:{userId} {productId}`.
  2. Gọi Redis `EXPIRE cart:{userId} 2592000`.
  3. Trả về `HttpStatus.OK`.

### 3.4. Xoá toàn bộ giỏ hàng
- **Endpoint:** `DELETE /cart`
- **Auth:** Require Token -> Extract `userId`
- **Luồng xử lý:**
  1. Gọi Redis `DEL cart:{userId}`.
  2. (Không cần gia hạn TTL).
  3. Trả về `HttpStatus.OK`.
  *(API này cũng sẽ được gọi nội bộ bởi `OrdersService` sau khi user thanh toán thành công để dọn dẹp giỏ hàng).*

---

## 4. Xử Lý Các Edge Cases (Trường Hợp Ngoại Lệ)

1. **Sai Lệch Tồn Kho (Race Condition):**
   - Giỏ hàng chỉ mang tính "nháp". Việc bỏ vào giỏ **không** làm giảm số lượng `stock` trong MySQL.
   - Khi tiến hành Checkout (Tạo Order), hệ thống bắt buộc phải double-check lại `stock` trong MySQL một lần nữa. Nếu một user khác đã mua hết hàng, API tạo Order sẽ phải báo lỗi "Sản phẩm X trong giỏ của bạn vừa hết hàng".

2. **Dữ liệu mồ côi (Orphaned Data):**
   - Admin lỡ tay xoá sản phẩm (hoặc soft-delete) trong lúc sản phẩm vẫn nằm trong giỏ hàng (Redis) của người dùng.
   - **Xử lý:** Khi `GET /cart`, MySQL sẽ không trả về `product_id` bị xoá. Backend tự phát hiện `product_id` này có trong Redis nhưng không có trong MySQL -> Backend chủ động gọi `HDEL` xoá item mồ côi này khỏi Redis ngay lập tức, và không trả về cho FE.

3. **Guest Cart (Chưa đăng nhập):**
   - Tài liệu hiện tại yêu cầu Auth (`✓`) cho tất cả API giỏ hàng, tức là hệ thống bắt buộc phải đăng nhập mới cho mua hàng. Tạm thời bỏ qua kịch bản đồng bộ LocalStorage -> Redis. Nếu sau này cần tính năng này, Front-end sẽ đảm nhiệm việc ném LocalStorage data lên `POST /cart` sau khi login thành công.
