# API_SPEC.md — udu-ecommerce (Backend)

---

## 1. Overview

| Item | Value |
|------|-------|
| Base URL | `https://api.udu-ecommerce.com/v1` |
| API Versioning | URI-based — `/v1/...` (bump to `/v2/` for breaking changes) |
| Content-Type | `application/json` for all requests & responses |
| Charset | UTF-8 |

---

## 2. Authentication

### Method: Session-based (stored in Redis)

```
Login → server tạo sessionId → lưu Redis session:{sessionId} → trả về sessionId
Mỗi request gửi kèm header: x-auth-signature: {sessionId}
```

| Header | Format | Required |
|--------|--------|----------|
| `x-auth-signature` | `{sessionId}` | Tất cả protected routes |

**Session flow:**
```
POST /v1/auth/login
  → 200 { data: { sessionId, user } }
  → Client lưu sessionId (cookie / localStorage)

Subsequent requests:
  → Header: x-auth-signature: <sessionId>
  → Server: GET session:{sessionId} từ Redis → xác thực → gia hạn TTL (sliding 7 ngày)
```

**OAuth (Google / Facebook):**
```
GET /v1/auth/google          → redirect đến Google OAuth
GET /v1/auth/google/callback → xử lý callback → tạo session → redirect FE
GET /v1/auth/facebook        → tương tự
```

**Auth errors:**

| Tình huống | HTTP | Message |
|-----------|------|---------|
| Thiếu header | 401 | `UNAUTHORIZED` |
| Session hết hạn / không tồn tại | 401 | `SESSION_EXPIRED` |
| Không đủ quyền (role) | 403 | `FORBIDDEN` |

---

## 3. Request Conventions

### Pagination (GET list endpoints)

```
GET /v1/products?page=1&limit=20&sort=created_at&order=desc
```

| Param | Default | Note |
|-------|---------|------|
| `page` | `1` | Trang hiện tại |
| `limit` | `20` | Max `100` |
| `sort` | `created_at` | Tên column |
| `order` | `desc` | `asc` hoặc `desc` |

### Filtering

```
GET /v1/products?category_id=3&min_price=100000&max_price=500000
GET /v1/orders?status=PAID&from=2026-01-01&to=2026-03-31
```

### File Upload

```
Content-Type: multipart/form-data
Field name: file (single) | files (multiple)
Max size: 5MB per file
Accepted: image/jpeg, image/png, image/webp
```

---

## 4. Response Format

### Success

```json
{
  "statusCode": 200,
  "message": "Success",
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8
  }
}
```
> `meta` chỉ xuất hiện ở các endpoint trả về danh sách (GET list).

### Error

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "email must be a valid email" }
  ]
}
```

---

## 5. Error Codes

| HTTP Status | Ý nghĩa | Ví dụ |
|-------------|---------|-------|
| `400` | Bad Request — validation fail, business rule vi phạm | Stock không đủ |
| `401` | Unauthorized — chưa đăng nhập / session hết hạn | |
| `403` | Forbidden — không đủ quyền | User gọi admin route |
| `404` | Not Found | Product không tồn tại |
| `409` | Conflict | Email đã được đăng ký |
| `422` | Unprocessable — dữ liệu hợp lệ nhưng không xử lý được | Voucher đã hết lượt |
| `500` | Internal Server Error | Lỗi DB, lỗi hệ thống |

---

## 6. Endpoints by Feature

### Auth
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/auth/register` | Đăng ký tài khoản mới | ✗ |
| POST | `/auth/login` | Đăng nhập, trả về sessionId | ✗ |
| POST | `/auth/logout` | Xoá session khỏi Redis | ✓ |
| GET | `/auth/google` | Khởi tạo OAuth Google | ✗ |
| GET | `/auth/google/callback` | Callback xử lý Google OAuth | ✗ |
| GET | `/auth/facebook` | Khởi tạo OAuth Facebook | ✗ |
| GET | `/auth/facebook/callback` | Callback xử lý Facebook OAuth | ✗ |

### Users
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/users/me` | Lấy thông tin cá nhân | ✓ |
| PATCH | `/users/me` | Cập nhật profile | ✓ |
| PATCH | `/users/me/password` | Đổi mật khẩu | ✓ |
| GET | `/users/me/addresses` | Danh sách địa chỉ | ✓ |
| POST | `/users/me/addresses` | Thêm địa chỉ | ✓ |
| PATCH | `/users/me/addresses/:id` | Cập nhật địa chỉ | ✓ |
| DELETE | `/users/me/addresses/:id` | Xoá địa chỉ | ✓ |

### Products
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/products` | Danh sách ProductLine (filter, sort, paginate) | ✗ |
| GET | `/products/:id` | Chi tiết ProductLine + variants + images | ✗ |
| GET | `/categories` | Danh sách Category | ✗ |
| POST | `/admin/products` | Tạo ProductLine mới | Admin |
| PATCH | `/admin/products/:id` | Cập nhật ProductLine | Admin |
| DELETE | `/admin/products/:id` | Xoá ProductLine | Admin |
| POST | `/admin/products/:id/variants` | Thêm Product (SKU) | Admin |
| PATCH | `/admin/products/variants/:id` | Cập nhật SKU / stock / price | Admin |

### Cart
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/cart` | Lấy giỏ hàng hiện tại (từ Redis) | ✓ |
| POST | `/cart` | Thêm / cập nhật sản phẩm vào giỏ | ✓ |
| DELETE | `/cart/:productId` | Xoá 1 sản phẩm khỏi giỏ | ✓ |
| DELETE | `/cart` | Xoá toàn bộ giỏ hàng | ✓ |

### Orders
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/orders` | Tạo đơn hàng từ giỏ hàng | ✓ |
| GET | `/orders` | Danh sách đơn hàng của user | ✓ |
| GET | `/orders/:id` | Chi tiết đơn hàng | ✓ |
| GET | `/orders/:id/tracking` | Lịch sử trạng thái đơn (MongoDB) | ✓ |
| POST | `/orders/:id/cancel` | User huỷ đơn (CREATED only) | ✓ |
| GET | `/admin/orders` | Danh sách tất cả đơn hàng | Admin |
| PATCH | `/admin/orders/:id/status` | Cập nhật trạng thái đơn | Admin |

### Payments
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/payments/vnpay/create` | Tạo URL thanh toán VNPay | ✓ |
| GET | `/payments/vnpay/callback` | VNPay IPN callback (webhook) | ✗ |
| GET | `/payments/vnpay/return` | Redirect sau thanh toán | ✗ |

### Returns
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/returns` | Tạo yêu cầu hoàn hàng | ✓ |
| GET | `/returns/:id` | Chi tiết yêu cầu hoàn hàng | ✓ |
| GET | `/admin/returns` | Danh sách yêu cầu hoàn hàng | Admin |
| PATCH | `/admin/returns/:id/status` | Xử lý yêu cầu hoàn hàng | Admin |

### Vouchers
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/vouchers/validate` | Kiểm tra mã voucher (check Redis trước) | ✓ |
| GET | `/admin/vouchers` | Danh sách voucher | Admin |
| POST | `/admin/vouchers` | Tạo voucher mới | Admin |
| PATCH | `/admin/vouchers/:id` | Cập nhật voucher | Admin |

### Reviews & Feedbacks
| Method | Path | Description | Auth |
|--------|------|-------------|------|
| GET | `/products/:id/feedbacks` | Danh sách đánh giá sản phẩm (MongoDB) | ✗ |
| POST | `/products/:id/feedbacks` | Gửi đánh giá sản phẩm | ✓ |
| POST | `/admin/feedbacks/:id/reply` | Staff phản hồi đánh giá | Admin |
| GET | `/reviews` | Danh sách review hệ thống | ✗ |
| POST | `/reviews` | Gửi review hệ thống | ✓ |
| POST | `/admin/reviews/:id/reply` | Admin phản hồi review | Admin |

---

## 7. Endpoint Details (Complex Endpoints)

### POST `/orders` — Tạo đơn hàng

**Request:**
```json
{
  "address_id": 5,
  "shipping_type_id": 1,
  "voucher_code": "SALE10",
  "note": "Giao giờ hành chính"
}
```

**Flow nội bộ:**
```
1. Lấy cart:{userId} từ Redis
2. Validate stock từng Product trong MySQL (transaction)
3. DECR voucher:count:{code} trong Redis (nếu có)
4. INSERT Order + ProductOrder vào MySQL (ACID transaction)
5. Trừ stock từng Product
6. DEL cart:{userId} khỏi Redis
7. ZADD orders:unpaid (score = now + 2 ngày)
8. Emit order.placed → MongoDB append CREATED event
```

**Response:**
```json
{
  "statusCode": 201,
  "message": "Order created successfully",
  "data": {
    "order_id": 106,
    "status": "CREATED",
    "total_price": 450000,
    "created_at": "2026-04-13T10:00:00Z"
  }
}
```

**Error cases:**

| Case | HTTP | Message |
|------|------|---------|
| Giỏ hàng trống | 400 | `Cart is empty` |
| Sản phẩm hết hàng | 400 | `Product #X out of stock` |
| Voucher hết lượt | 422 | `Voucher has no remaining uses` |
| Voucher hết hạn | 422 | `Voucher has expired` |

---

### POST `/payments/vnpay/create` — Tạo link thanh toán

**Request:**
```json
{ "order_id": 106 }
```

**Response:**
```json
{
  "statusCode": 200,
  "message": "Success",
  "data": {
    "payment_url": "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?..."
  }
}
```

---

### GET `/products` — Danh sách sản phẩm

**Query params:**
```
GET /v1/products?category_id=2&min_price=50000&max_price=300000
               &sort=total_sold&order=desc&page=1&limit=20
```

**Response:**
```json
{
  "statusCode": 200,
  "message": "Success",
  "data": [
    {
      "product_line_id": 12,
      "name": "Kem chống nắng Anessa",
      "category": "Chống nắng",
      "min_price": 150000,
      "max_price": 250000,
      "total_sold": 3200,
      "rate_avg": 4.8,
      "thumbnail": "https://..."
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 85, "totalPages": 5 }
}
```