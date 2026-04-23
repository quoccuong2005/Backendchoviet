# DOCKER.md — udu-ecommerce

Hướng dẫn setup môi trường local bằng Docker cho toàn team.  
Mọi thành viên chạy cùng version DB → tránh lỗi "máy tao chạy được mà máy mày không chạy".

---

## 1. Yêu cầu

| Tool | Version | Link |
|------|---------|------|
| Docker Desktop | ≥ 4.x | https://www.docker.com/products/docker-desktop |
| Docker Compose | ≥ 2.x (bundled với Docker Desktop) | — |

> **Kiểm tra sau khi cài:**
> ```bash
> docker --version        # Docker version 24.x.x
> docker compose version  # Docker Compose version v2.x.x
> ```

---

## 2. Cấu trúc file

```
project-root/
├── docker-compose.yml       ← định nghĩa toàn bộ services
├── .env                     ← biến môi trường (gitignored)
├── .env.example             ← template commit lên git
└── docker/
    ├── mysql/
    │   └── init.sql         ← script tạo DB + user khi container khởi tạo lần đầu
    ├── mongo/
    │   └── init.js          ← script tạo collection + indexes lần đầu
    └── redis/
        └── redis.conf       ← cấu hình Redis (optional, có thể bỏ qua)
```

---

## 3. File `.env.example`

Copy file này thành `.env` trước khi chạy:

```bash
cp .env.example .env
```

```dotenv
# ── Docker: MySQL container init ─────────────────────
# Dùng bởi docker-compose để khởi tạo MySQL container lần đầu
MYSQL_ROOT_PASSWORD=root_password
MYSQL_DATABASE=udu_ecommerce
MYSQL_USER=app_user
MYSQL_PASSWORD=app_password
MYSQL_PORT=3306

# ── Docker: MongoDB container init ───────────────────
# Dùng bởi docker-compose để khởi tạo MongoDB container lần đầu
MONGO_INITDB_ROOT_USERNAME=root
MONGO_INITDB_ROOT_PASSWORD=root_password
MONGO_INITDB_DATABASE=udu_ecommerce
MONGO_PORT=27017

# ── Docker: Redis container init ─────────────────────
REDIS_PASSWORD=redis_password
REDIS_PORT=6379

# ── App: NestJS (đọc bởi @nestjs/config + Joi) ───────
# Tất cả biến dưới đây bắt buộc — app crash nếu thiếu
APP_PORT=3000

MYSQL_HOST=localhost
# MYSQL_PORT, MYSQL_DATABASE, MYSQL_USER, MYSQL_PASSWORD → dùng lại từ phần Docker ở trên

MONGODB_URI=mongodb://root:root_password@localhost:27017/udu_ecommerce?authSource=admin
REDIS_URL=redis://:redis_password@localhost:6379

# Tối thiểu 32 ký tự — app crash nếu ngắn hơn (Joi validation)
JWT_SECRET=your_super_secret_key_at_least_32_chars_long
```

---

## 4. `docker-compose.yml`

```yaml
version: '3.9'

services:

  # ── MySQL 8.0 ─────────────────────────────────────────────────────────────
  mysql:
    image: mysql:8.0
    container_name: udu_mysql
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: ${MYSQL_ROOT_PASSWORD}
      MYSQL_DATABASE: ${MYSQL_DATABASE}
      MYSQL_USER: ${MYSQL_USER}
      MYSQL_PASSWORD: ${MYSQL_PASSWORD}
    ports:
      - '${MYSQL_PORT}:3306'
    volumes:
      - mysql_data:/var/lib/mysql              # data persistent qua lần restart
      - ./docker/mysql/init.sql:/docker-entrypoint-initdb.d/init.sql
    healthcheck:
      test: ['CMD', 'mysqladmin', 'ping', '-h', 'localhost']
      interval: 10s
      timeout: 5s
      retries: 5

  # ── MongoDB 7 ─────────────────────────────────────────────────────────────
  mongodb:
    image: mongo:7.0
    container_name: udu_mongo
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: ${MONGO_INITDB_ROOT_USERNAME}
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_INITDB_ROOT_PASSWORD}
      MONGO_INITDB_DATABASE: ${MONGO_INITDB_DATABASE}
    ports:
      - '${MONGO_PORT}:27017'
    volumes:
      - mongo_data:/data/db
      - ./docker/mongo/init.js:/docker-entrypoint-initdb.d/init.js
    healthcheck:
      test: ['CMD', 'mongosh', '--eval', "db.adminCommand('ping')"]
      interval: 10s
      timeout: 5s
      retries: 5

  # ── Redis 7 ───────────────────────────────────────────────────────────────
  redis:
    image: redis:7-alpine
    container_name: udu_redis
    restart: unless-stopped
    command: redis-server --requirepass ${REDIS_PASSWORD}
    ports:
      - '${REDIS_PORT}:6379'
    volumes:
      - redis_data:/data
    healthcheck:
      test: ['CMD', 'redis-cli', '-a', '${REDIS_PASSWORD}', 'ping']
      interval: 10s
      timeout: 5s
      retries: 5

# ── Volumes (persistent data) ─────────────────────────────────────────────
volumes:
  mysql_data:
  mongo_data:
  redis_data:
```

---

## 5. Init Scripts

### `docker/mysql/init.sql`
Chạy tự động lần đầu container MySQL khởi tạo:

```sql
-- Đảm bảo đúng DB và encoding
CREATE DATABASE IF NOT EXISTS `udu_ecommerce`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Cấp quyền cho app_user
GRANT ALL PRIVILEGES ON `udu_ecommerce`.* TO 'app_user'@'%';
FLUSH PRIVILEGES;
```

> Schema thực tế (tables) sẽ được tạo bởi **TypeORM migration**, không viết vào file này.

### `docker/mongo/init.js`
Chạy tự động lần đầu container MongoDB khởi tạo:

```javascript
// Tạo indexes cho các collections dùng trong dự án
db = db.getSiblingDB('udu_ecommerce');

db.createCollection('order_tracking');
db.order_tracking.createIndex({ order_id: 1 }, { unique: true });

db.createCollection('feedbacks');
db.feedbacks.createIndex({ product_line_id: 1, created_at: -1 });
db.feedbacks.createIndex({ user_id: 1 });

db.createCollection('reviews');
db.reviews.createIndex({ user_id: 1 });
```

---

## 6. Lệnh thường dùng

### Khởi động

```bash
# Lần đầu hoặc sau khi thay đổi docker-compose.yml
docker compose up -d

# Xem trạng thái các container
docker compose ps

# Xem log realtime
docker compose logs -f

# Xem log của 1 service cụ thể
docker compose logs -f mysql
docker compose logs -f mongodb
docker compose logs -f redis
```

### Dừng / Xoá

```bash
# Dừng (giữ nguyên data)
docker compose stop

# Dừng và xoá container (giữ nguyên data trong volumes)
docker compose down

# Dừng và xoá TOÀN BỘ (kể cả data) — dùng khi muốn reset sạch
docker compose down -v
```

### Kết nối vào container để debug

```bash
# MySQL
docker exec -it udu_mysql mysql -u app_user -p
# nhập MYSQL_PASSWORD khi được hỏi

# MongoDB
docker exec -it udu_mongo mongosh \
  -u root -p root_password --authenticationDatabase admin

# Redis
docker exec -it udu_redis redis-cli -a redis_password
```

---

## 7. Chạy TypeORM Migration

Sau khi Docker đã up, chạy migration để tạo schema MySQL:

```bash
# Trong thư mục backend (NestJS)
npm run migration:run

# Tạo migration mới (sau khi thay đổi entity)
npm run migration:generate -- src/migrations/TenMigration

# Rollback migration gần nhất
npm run migration:revert
```

> Đảm bảo file `.env` đã có đủ các biến sau trước khi chạy:  
> `MYSQL_HOST` · `MYSQL_PORT` · `MYSQL_DATABASE` · `MYSQL_USER` · `MYSQL_PASSWORD` · `JWT_SECRET`

---

## 8. Kiểm tra kết nối

```bash
# MySQL — kiểm tra ping
docker exec udu_mysql mysqladmin ping -h localhost -u app_user -p

# MongoDB — kiểm tra ping
docker exec udu_mongo mongosh --eval "db.adminCommand('ping')" \
  -u root -p root_password --authenticationDatabase admin

# Redis — kiểm tra ping
docker exec udu_redis redis-cli -a redis_password ping
# Expected: PONG
```

---

## 9. GUI Tools (tuỳ chọn)

Không bắt buộc, nhưng giúp debug dữ liệu dễ hơn:

| Tool | DB | Link |
|------|----|------|
| TablePlus | MySQL / MongoDB / Redis | https://tableplus.com |
| DBeaver | MySQL | https://dbeaver.io |
| MongoDB Compass | MongoDB | https://www.mongodb.com/products/compass |
| RedisInsight | Redis | https://redis.io/insight |

**Thông tin kết nối GUI:**

```
MySQL:   host=localhost  port=3306   user=app_user   pass=app_password   db=udu_ecommerce
MongoDB: mongodb://root:root_password@localhost:27017/udu_ecommerce?authSource=admin
Redis:   host=localhost  port=6379   password=redis_password
```

---

## 10. Troubleshooting

| Lỗi | Nguyên nhân | Cách fix |
|-----|------------|---------|
| `port is already allocated` | Port đang bị chiếm bởi process khác | Đổi port trong `.env` hoặc kill process đang dùng port đó |
| `Container exits immediately` | Sai biến môi trường | Kiểm tra file `.env`, chạy `docker compose logs <service>` |
| `Access denied for user` | Sai password hoặc chưa grant quyền | Chạy `docker compose down -v` rồi `up -d` lại để reset |
| `Connection refused` | Container chưa healthy | Chờ vài giây, kiểm tra `docker compose ps` cột `Status` |
| Migration lỗi `Unknown database` | DB chưa tạo | Đảm bảo `init.sql` đã chạy, kiểm tra log MySQL |
| App crash khi boot: `JWT_SECRET` | Thiếu biến hoặc < 32 ký tự | Kiểm tra `.env`, `JWT_SECRET` phải ≥ 32 ký tự (Joi bắt buộc) |