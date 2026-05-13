# SYSTEM_DESIGN — Products & Cart (PlantUML)

## 1. Scope
- Focus: Products + Cart features only.
- Sources: NestJS controllers/services/repos and current API contracts.

## 2. Architecture Overview
- Client (Web/App) calls NestJS REST APIs.
- MySQL stores product catalog (Category, ProductLine, Product, ProductImage).
- Redis stores cart state with sliding TTL.
- Feature modules follow Controller -> Service -> Repository pattern.

## 3. Functional Design (by feature)

### 3.1 Products
#### 3.1.1 Public APIs
| Function | Endpoint | Components | Notes |
|---|---|---|---|
| List product lines | GET /products | `ProductLinesController` -> `ProductLinesService` -> `ProductLinesRepository` | Filters: category_id, keyword, sort, order, pagination. Includes images. |
| Product line detail | GET /products/:id | `ProductLinesController` -> `ProductLinesService` -> `ProductLinesRepository` | Loads category, variants, images; increments view_count. |
| List categories | GET /categories | `CategoriesController` -> `CategoriesService` -> `CategoriesRepository` | Public, paginated. |

#### 3.1.2 Admin APIs (session required)
| Function | Endpoint | Components | Notes |
|---|---|---|---|
| Create product line | POST /products/admin | `ProductLinesController` -> `ProductLinesService` | Validates category_id and name uniqueness within category. |
| Update product line | PATCH /products/admin/:id | `ProductLinesController` -> `ProductLinesService` | Validates product line exists; optional category change. |
| Delete product line | DELETE /products/admin/:id | `ProductLinesController` -> `ProductLinesService` | Soft delete. |
| Create SKU (variant) | POST /admin/products/:productLineId/variants | `ProductsController` -> `ProductsService` -> `ProductsRepository` | SKU unique; product_line_id must exist. |
| Update SKU | PATCH /admin/products/variants/:id | `ProductsController` -> `ProductsService` -> `ProductsRepository` | Validates SKU uniqueness and product_line_id if changed. |
| Delete SKU | DELETE /admin/products/variants/:id | `ProductsController` -> `ProductsService` | Soft delete. |
| SKU detail | GET /admin/products/variants/:id | `ProductsController` -> `ProductsService` | Admin-only lookup. |

#### 3.1.3 Query params and pagination (GET /products)
- `page` (default 1), `limit` (default 10) -> `skip = (page - 1) * limit`
- `category_id` (optional)
- `keyword` (optional, matches name or description)
- `sort` in { id, created_at, view_count, total_sold } (default id)
- `order` in { ASC, DESC } (default DESC)

#### 3.1.4 DTOs and validation
- `CreateProductLineDto`: category_id (int, positive), name (string, required), description (optional), display_price (number >= 0)
- `UpdateProductLineDto`: category_id, name, description, display_price (all optional)
- `FilterProductLineDto`: category_id, keyword, sort, order, plus pagination fields
- `CreateProductDto`: name (required), sku (required), price (>= 0), image_url (optional), stock (int >= 0, optional)
- `UpdateProductDto`: product_line_id, sku, image_url, price, stock (all optional)
- `CreateCategoryDto` / `UpdateCategoryDto`: name (required on create), image_url (optional)

#### 3.1.5 Business rules
- Category name is unique (case-sensitive as stored in DB).
- Product line name is unique within the same category (case-insensitive compare in service).
- SKU (`Product.sku`) is unique across all products.
- Product line detail increments `view_count` by 1 per request.
- Soft delete is used for ProductLine and Product (records filtered by `deleted_at`).

#### 3.1.6 Response shape
- List: `{ statusCode, message, data: ProductLine[], meta: { page, limit, total, totalPages } }`
- Detail: Product line with `category`, `products` (variants), and `images` (url, sort_order)

### 3.2 Cart
#### 3.2.1 Endpoints (user session required)
| Function | Endpoint | Components | Notes |
|---|---|---|---|
| Get cart | GET /cart | `CartController` -> `CartService` -> `CartRedisService` + `ProductsRepository` | Hydrates product data from MySQL; removes orphan items. |
| Add to cart (accumulate) | POST /cart | `CartController` -> `CartService` -> `CartRedisService` | Checks stock and merges quantity. |
| Update item quantity (overwrite) | PATCH /cart | `CartController` -> `CartService` -> `CartRedisService` | Rejects if item not in cart. |
| Remove one item | DELETE /cart/:productId | `CartController` -> `CartService` -> `CartRedisService` | Deletes Redis hash + index entry. |
| Clear cart | DELETE /cart | `CartController` -> `CartService` -> `CartRedisService` | Deletes index and all items. |

#### 3.2.2 DTOs and validation
- `AddToCartDto`: product_id (int, required), quantity (int, positive)
- `UpdateCartDto`: product_id (int, required), quantity (int, >= 1)

#### 3.2.3 Business rules
- Cart is stored in Redis only; MySQL is used to validate products and hydrate details.
- Add to cart is cumulative: `newQty = existingQty + dto.quantity`.
- Update cart overwrites quantity for an existing item only.
- Stock check uses `Product.stock` at time of request.
- Orphan cleanup: items that no longer exist in MySQL are removed from Redis on GET /cart.
- Ordering: items are sorted by `added_at` ASC (first added first).

#### 3.2.4 Response shape
```json
{
  "items": [
    {
      "product_id": 101,
      "name": "Product name",
      "image_url": "https://...",
      "price": 19990000,
      "quantity": 2,
      "subtotal": 39980000,
      "is_available": true
    }
  ],
  "total_price": 39980000
}
```

#### 3.2.5 Error cases
- `Product not found` if product_id does not exist.
- `Product #X is not in the cart` on PATCH when item is absent.
- `BadRequest` when requested quantity exceeds available stock.

## 4. Data Design

### 4.1 Class Diagram (Product + Cart)
```plantuml
@startuml
skinparam classAttributeIconSize 0
skinparam class {
  BackgroundColor White
  BorderColor #4A90D9
  HeaderBackgroundColor #4A90D9
  HeaderFontColor White
}

class BaseEntity {
  +number id
  +Date created_at
  +Date updated_at
  +number is_deleted
  +Date deleted_at
}

class Category {
  +string name
  +string image_url
}

class ProductLine {
  +number category_id
  +string name
  +string description
  +number display_price
  +number view_count
  +number total_sold
  +number rate_total
  +number rate_count
}

class Product {
  +number product_line_id
  +string sku
  +string name
  +string image_url
  +number price
  +number stock
}

class ProductImage {
  +number product_line_id
  +string url
  +number sort_order
}

class CartItemPayload {
  +number product_id
  +number quantity
  +number added_at
}

BaseEntity <|-- Category
BaseEntity <|-- ProductLine
BaseEntity <|-- Product
BaseEntity <|-- ProductImage

Category "1" --> "many" ProductLine : category_id
ProductLine "1" --> "many" Product : product_line_id
ProductLine "1" --> "many" ProductImage : product_line_id
CartItemPayload "many" --> "1" Product : product_id
@enduml
```

### 4.2 Redis Cart Schema
```plantuml
@startuml
skinparam rectangle {
  BackgroundColor #E8F4FD
  BorderColor #4A90D9
}
rectangle "cart:{userId}\n(SET of productId)" as CartIndex
rectangle "cart:{userId}:{productId}\n(HASH)" as CartItem
rectangle "product_id" as F1
rectangle "quantity" as F2
rectangle "added_at" as F3

CartIndex --> CartItem
CartItem --> F1
CartItem --> F2
CartItem --> F3

note bottom of CartItem
  TTL: 30 days sliding
  Ordering: added_at ASC
end note
@enduml
```

## 5. Sequence Diagrams

### 5.1 GET /products (list)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "ProductListView" as UI
participant "ProductLinesController" as Ctrl
participant "ProductLinesService" as Svc
participant "ProductLinesRepository" as Repo
participant "MySQL" as DB

Customer -> UI: Open products page
UI -> Ctrl ++: GET /products?filters
Ctrl -> Svc ++: getListWithFilters(filters)
Svc -> Repo ++: findAllWithFilters(filters)
Repo -> DB ++: SELECT ProductLine + images + count
DB --> Repo --: rows + total
Repo --> Svc --: { data, total }
Svc --> Ctrl --: buildPaginationResponse
Ctrl --> UI --: 200 { data, meta }
UI --> Customer: Render list
@enduml
```

### 5.2 GET /products/:id (detail)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "ProductDetailView" as UI
participant "ProductLinesController" as Ctrl
participant "ProductLinesService" as Svc
participant "ProductLinesRepository" as Repo
participant "MySQL" as DB

Customer -> UI: Open product detail
UI -> Ctrl ++: GET /products/:id
Ctrl -> Svc ++: getProductLineDetail(id)
Svc -> Repo ++: findByIdWithRelations(id)
Repo -> DB ++: SELECT ProductLine + category + images + variants
DB --> Repo --: productLine or null
Repo --> Svc --: productLine
Svc -> Repo ++: incrementViewCount(id)
Repo -> DB ++: UPDATE view_count += 1
DB --> Repo --: OK
Repo --> Svc --: done
Svc --> Ctrl --: productLine detail
Ctrl --> UI --: 200 { data }
UI --> Customer: Render detail
@enduml
```

### 5.3 POST /cart (add or accumulate)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "ProductDetailView" as UI
participant "CartController" as Ctrl
participant "CartService" as Svc
participant "ProductsRepository" as ProdRepo
participant "CartRedisService" as CartRedis
participant "MySQL" as DB
participant "Redis" as Redis

Customer -> UI: Add to cart
UI -> Ctrl ++: POST /cart { product_id, quantity }
Ctrl -> Svc ++: addToCart(userId, dto)
Svc -> ProdRepo ++: findOneById(product_id)
ProdRepo -> DB ++: SELECT Product
DB --> ProdRepo --: Product or null
ProdRepo --> Svc --: Product
Svc -> CartRedis ++: getItemQuantity(userId, product_id)
CartRedis -> Redis ++: HGET quantity
Redis --> CartRedis --: quantity
CartRedis --> Svc --: existingQty
Svc -> CartRedis ++: setItem(userId, product_id, newQty)
CartRedis -> Redis ++: SADD index + HSET fields + EXPIRE
Redis --> CartRedis --: OK
CartRedis --> Svc --: done
Svc --> Ctrl --: done
Ctrl --> UI --: 200
UI --> Customer: Show cart updated
@enduml
```

### 5.4 GET /cart (hydrate from Redis + MySQL)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "CartView" as UI
participant "CartController" as Ctrl
participant "CartService" as Svc
participant "CartRedisService" as CartRedis
participant "ProductsRepository" as ProdRepo
participant "Redis" as Redis
participant "MySQL" as DB

Customer -> UI: Open cart
UI -> Ctrl ++: GET /cart
Ctrl -> Svc ++: getCart(userId)
Svc -> CartRedis ++: getAll(userId)
CartRedis -> Redis ++: SMEMBERS + HGETALL (each item)
Redis --> CartRedis --: cart items
CartRedis --> Svc --: redisItems
Svc -> ProdRepo ++: findByIds(productIds)
ProdRepo -> DB ++: SELECT Product WHERE id IN (...)
DB --> ProdRepo --: products
ProdRepo --> Svc --: products
Svc -> CartRedis ++: removeItems(userId, orphanIds)
CartRedis -> Redis ++: DEL + SREM (orphans)
Redis --> CartRedis --: OK
CartRedis --> Svc --: done
Svc --> Ctrl --: { items, total_price }
Ctrl --> UI --: 200 { items, total_price }
UI --> Customer: Render cart
@enduml
```

### 5.5 PATCH /cart (overwrite quantity)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "CartView" as UI
participant "CartController" as Ctrl
participant "CartService" as Svc
participant "CartRedisService" as CartRedis
participant "ProductsRepository" as ProdRepo
participant "Redis" as Redis
participant "MySQL" as DB

Customer -> UI: Change quantity
UI -> Ctrl ++: PATCH /cart { product_id, quantity }
Ctrl -> Svc ++: updateCartItem(userId, dto)
Svc -> CartRedis ++: getItemQuantity(userId, product_id)
CartRedis -> Redis ++: HGET quantity
Redis --> CartRedis --: quantity
CartRedis --> Svc --: existingQty
Svc -> ProdRepo ++: findOneById(product_id)
ProdRepo -> DB ++: SELECT Product
DB --> ProdRepo --: Product
ProdRepo --> Svc --: Product
Svc -> CartRedis ++: setItem(userId, product_id, quantity)
CartRedis -> Redis ++: SADD index + HSET fields + EXPIRE
Redis --> CartRedis --: OK
CartRedis --> Svc --: done
Svc --> Ctrl --: done
Ctrl --> UI --: 200
UI --> Customer: Render updated cart
@enduml
```

### 5.6 DELETE /cart/:productId (remove item)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "CartView" as UI
participant "CartController" as Ctrl
participant "CartService" as Svc
participant "CartRedisService" as CartRedis
participant "Redis" as Redis

Customer -> UI: Remove item
UI -> Ctrl ++: DELETE /cart/:productId
Ctrl -> Svc ++: removeItem(userId, productId)
Svc -> CartRedis ++: removeItem(userId, productId)
CartRedis -> Redis ++: DEL item + SREM index
Redis --> CartRedis --: OK
CartRedis --> Svc --: done
Svc --> Ctrl --: done
Ctrl --> UI --: 200
UI --> Customer: Render updated cart
@enduml
```

### 5.7 DELETE /cart (clear)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "CartView" as UI
participant "CartController" as Ctrl
participant "CartService" as Svc
participant "CartRedisService" as CartRedis
participant "Redis" as Redis

Customer -> UI: Clear cart
UI -> Ctrl ++: DELETE /cart
Ctrl -> Svc ++: clearCart(userId)
Svc -> CartRedis ++: clear(userId)
CartRedis -> Redis ++: SMEMBERS index
Redis --> CartRedis --: productIds
CartRedis -> Redis ++: DEL all item keys + DEL index
Redis --> CartRedis --: OK
CartRedis --> Svc --: done
Svc --> Ctrl --: done
Ctrl --> UI --: 200
UI --> Customer: Show empty cart
@enduml
```

### 5.8 GET /categories (list)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Customer
participant "CategoryListView" as UI
participant "CategoriesController" as Ctrl
participant "CategoriesService" as Svc
participant "CategoriesRepository" as Repo
participant "MySQL" as DB

Customer -> UI: Open categories
UI -> Ctrl ++: GET /categories?page&limit
Ctrl -> Svc ++: findAll(undefined, pagination)
Svc -> Repo ++: findAll({ skip, take, order })
Repo -> DB ++: SELECT Category ORDER BY id ASC
DB --> Repo --: rows + total
Repo --> Svc --: { items, count }
Svc --> Ctrl --: result
Ctrl --> UI --: 200 { data, meta }
UI --> Customer: Render categories
@enduml
```

### 5.9 Admin manage category (create / update / delete)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminCategoryView" as UI
participant "CategoriesController" as Ctrl
participant "CategoriesService" as Svc
participant "CategoriesRepository" as Repo
participant "MySQL" as DB

alt POST /categories (create)
  Admin -> UI: Create category
  UI -> Ctrl ++: POST /categories { name, image_url }
  Ctrl -> Svc ++: createCategory(dto)
  Svc -> Repo ++: findByName(dto.name)
  Repo -> DB ++: SELECT Category WHERE name
  DB --> Repo --: existing or null
  Repo --> Svc --: existing
  Svc -> Repo ++: create(dto)
  Repo -> DB ++: INSERT Category
  DB --> Repo --: created row
  Repo --> Svc --: Category
  Svc --> Ctrl --: Category
  Ctrl --> UI --: 201
  UI --> Admin: Show result
else PATCH /categories/:id (update)
  Admin -> UI: Update category
  UI -> Ctrl ++: PATCH /categories/:id { name?, image_url? }
  Ctrl -> Svc ++: updateCategory(id, dto)
  Svc -> Repo ++: findOneById(id)
  Repo -> DB ++: SELECT Category WHERE id
  DB --> Repo --: Category or null
  Repo --> Svc --: Category
  Svc -> Repo ++: findByName(dto.name)
  Repo -> DB ++: SELECT Category WHERE name
  DB --> Repo --: existing or null
  Repo --> Svc --: existing
  Svc -> Repo ++: update(id, dto)
  Repo -> DB ++: UPDATE Category
  DB --> Repo --: updated row
  Repo --> Svc --: Category
  Svc --> Ctrl --: Category
  Ctrl --> UI --: 200
  UI --> Admin: Show result
else DELETE /categories/:id (delete)
  Admin -> UI: Delete category
  UI -> Ctrl ++: DELETE /categories/:id
  Ctrl -> Svc ++: deleteCategory(id)
  Svc -> Repo ++: findOneById(id)
  Repo -> DB ++: SELECT Category WHERE id
  DB --> Repo --: Category or null
  Repo --> Svc --: Category
  Svc -> Repo ++: softDelete(id)
  Repo -> DB ++: UPDATE deleted_at
  DB --> Repo --: OK
  Repo --> Svc --: done
  Svc --> Ctrl --: done
  Ctrl --> UI --: 200
  UI --> Admin: Show result
end
@enduml
```

### 5.10 Admin create product line (POST /products/admin)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminProductLineView" as UI
participant "ProductLinesController" as Ctrl
participant "ProductLinesService" as Svc
participant "CategoriesRepository" as CatRepo
participant "ProductLinesRepository" as PLRepo
participant "MySQL" as DB

Admin -> UI: Create product line
UI -> Ctrl ++: POST /products/admin { category_id, name, ... }
Ctrl -> Svc ++: createProductLine(dto)
Svc -> CatRepo ++: findOneById(category_id)
CatRepo -> DB ++: SELECT Category WHERE id
DB --> CatRepo --: Category or null
CatRepo --> Svc --: Category
Svc -> PLRepo ++: findByCategoryId(category_id)
PLRepo -> DB ++: SELECT ProductLine WHERE category_id
DB --> PLRepo --: rows
PLRepo --> Svc --: rows
Svc -> PLRepo ++: create(dto)
PLRepo -> DB ++: INSERT ProductLine
DB --> PLRepo --: created row
PLRepo --> Svc --: ProductLine
Svc --> Ctrl --: ProductLine
Ctrl --> UI --: 201
UI --> Admin: Show result
@enduml
```

### 5.11 Admin update product line (PATCH /products/admin/:id)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminProductLineView" as UI
participant "ProductLinesController" as Ctrl
participant "ProductLinesService" as Svc
participant "ProductLinesRepository" as PLRepo
participant "CategoriesRepository" as CatRepo
participant "MySQL" as DB

Admin -> UI: Update product line
UI -> Ctrl ++: PATCH /products/admin/:id { category_id?, ... }
Ctrl -> Svc ++: updateProductLine(id, dto)
Svc -> PLRepo ++: findOneById(id)
PLRepo -> DB ++: SELECT ProductLine WHERE id
DB --> PLRepo --: ProductLine or null
PLRepo --> Svc --: ProductLine
Svc -> CatRepo ++: findOneById(category_id)
CatRepo -> DB ++: SELECT Category WHERE id
DB --> CatRepo --: Category or null
CatRepo --> Svc --: Category
Svc -> PLRepo ++: update(id, dto)
PLRepo -> DB ++: UPDATE ProductLine
DB --> PLRepo --: updated row
PLRepo --> Svc --: ProductLine
Svc --> Ctrl --: ProductLine
Ctrl --> UI --: 200
UI --> Admin: Show result
@enduml
```

### 5.12 Admin delete product line (DELETE /products/admin/:id)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminProductLineView" as UI
participant "ProductLinesController" as Ctrl
participant "ProductLinesService" as Svc
participant "ProductLinesRepository" as PLRepo
participant "MySQL" as DB

Admin -> UI: Delete product line
UI -> Ctrl ++: DELETE /products/admin/:id
Ctrl -> Svc ++: deleteProductLine(id)
Svc -> PLRepo ++: findOneById(id)
PLRepo -> DB ++: SELECT ProductLine WHERE id
DB --> PLRepo --: ProductLine or null
PLRepo --> Svc --: ProductLine
Svc -> PLRepo ++: softDelete(id)
PLRepo -> DB ++: UPDATE deleted_at
DB --> PLRepo --: OK
PLRepo --> Svc --: done
Svc --> Ctrl --: done
Ctrl --> UI --: 200
UI --> Admin: Show result
@enduml
```

### 5.13 Admin create SKU (POST /admin/products/:productLineId/variants)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminSkuView" as UI
participant "ProductsController" as Ctrl
participant "ProductsService" as Svc
participant "ProductLinesRepository" as PLRepo
participant "ProductsRepository" as ProdRepo
participant "MySQL" as DB

Admin -> UI: Create SKU
UI -> Ctrl ++: POST /admin/products/:productLineId/variants { sku, name, price, ... }
Ctrl -> Svc ++: createProduct(productLineId, dto)
Svc -> PLRepo ++: findOneById(productLineId)
PLRepo -> DB ++: SELECT ProductLine WHERE id
DB --> PLRepo --: ProductLine or null
PLRepo --> Svc --: ProductLine
Svc -> ProdRepo ++: findBySku(dto.sku)
ProdRepo -> DB ++: SELECT Product WHERE sku
DB --> ProdRepo --: existing or null
ProdRepo --> Svc --: existing
Svc -> ProdRepo ++: create({ ...dto, product_line_id })
ProdRepo -> DB ++: INSERT Product
DB --> ProdRepo --: created row
ProdRepo --> Svc --: Product
Svc --> Ctrl --: Product
Ctrl --> UI --: 201
UI --> Admin: Show result
@enduml
```

### 5.14 Admin update SKU (PATCH /admin/products/variants/:id)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminSkuView" as UI
participant "ProductsController" as Ctrl
participant "ProductsService" as Svc
participant "ProductLinesRepository" as PLRepo
participant "ProductsRepository" as ProdRepo
participant "MySQL" as DB

Admin -> UI: Update SKU
UI -> Ctrl ++: PATCH /admin/products/variants/:id { sku?, product_line_id?, ... }
Ctrl -> Svc ++: updateProduct(id, dto)
Svc -> ProdRepo ++: findOneById(id)
ProdRepo -> DB ++: SELECT Product WHERE id
DB --> ProdRepo --: Product or null
ProdRepo --> Svc --: Product
Svc -> PLRepo ++: findOneById(dto.product_line_id)
PLRepo -> DB ++: SELECT ProductLine WHERE id
DB --> PLRepo --: ProductLine or null
PLRepo --> Svc --: ProductLine
Svc -> ProdRepo ++: findBySku(dto.sku)
ProdRepo -> DB ++: SELECT Product WHERE sku
DB --> ProdRepo --: existing or null
ProdRepo --> Svc --: existing
Svc -> ProdRepo ++: update(id, dto)
ProdRepo -> DB ++: UPDATE Product
DB --> ProdRepo --: updated row
ProdRepo --> Svc --: Product
Svc --> Ctrl --: Product
Ctrl --> UI --: 200
UI --> Admin: Show result
@enduml
```

### 5.15 Admin delete SKU (DELETE /admin/products/variants/:id)
```plantuml
@startuml
skinparam sequence {
  ArrowColor #2C7BB6
  ActorBorderColor #2C7BB6
  LifeLineBorderColor #2C7BB6
  ParticipantBackgroundColor #D6EAF8
  ParticipantBorderColor #2C7BB6
}
autonumber

actor Admin
participant "AdminSkuView" as UI
participant "ProductsController" as Ctrl
participant "ProductsService" as Svc
participant "ProductsRepository" as ProdRepo
participant "MySQL" as DB

Admin -> UI: Delete SKU
UI -> Ctrl ++: DELETE /admin/products/variants/:id
Ctrl -> Svc ++: deleteProduct(id)
Svc -> ProdRepo ++: findOneById(id)
ProdRepo -> DB ++: SELECT Product WHERE id
DB --> ProdRepo --: Product or null
ProdRepo --> Svc --: Product
Svc -> ProdRepo ++: softDelete(id)
ProdRepo -> DB ++: UPDATE deleted_at
DB --> ProdRepo --: OK
ProdRepo --> Svc --: done
Svc --> Ctrl --: done
Ctrl --> UI --: 200
UI --> Admin: Show result
@enduml
```
