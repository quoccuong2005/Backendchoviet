# PROJECT-RULES.md — Backend (NestJS)

## 1. Feature Structure

```
src/features/[feature-name]/
├── [feature].module.ts         ← NestJS DI container
├── [feature].controller.ts     ← HTTP layer only
├── [feature].service.ts        ← Business logic
├── [feature].repository.ts     ← DB queries only
├── dto/
│   ├── create-[feature].dto.ts
│   └── update-[feature].dto.ts
├── entities/
│   └── [feature].entity.ts
├── types/                      ← Interfaces, enums
├── utils/                      ← Feature-specific helpers
├── tests/
│   └── [feature].service.spec.ts
└── context.md                  ← Feature documentation
```

> **Quick start:** `./scripts/create-feature.sh [feature-name]`

---

## 2. Naming Conventions

| Target | Convention | Example |
|---|---|---|
| Folders | kebab-case | `order-items/` |
| Files | `[name].[type].ts` | `orders.service.ts` |
| Classes | PascalCase | `OrdersService` |
| Variables | camelCase | `orderItems` |
| Constants | UPPER_SNAKE_CASE | `MAX_ORDER_LIMIT` |
| Interfaces | PascalCase + `I` prefix | `IOrderResponse` |
| Enums | PascalCase | `OrderStatus` |

---

## 3. Cross-feature Communication

**Priority order — use the highest priority that fits:**

### Priority 1 — SharedModule (stateless utilities)
```typescript
// ✅ DO: import from shared
import { hashPassword } from '@shared/utils/hash.util'

// ❌ DON'T: duplicate util inside feature
import { hashPassword } from '../users/utils/hash.util'
```

### Priority 2 — EventEmitter (async, no return needed)
```typescript
// ✅ DO: emit and forget
// orders.service.ts
this.eventEmitter.emit('order.placed', { orderId: order.id })

// notifications.listener.ts
@OnEvent('order.placed')
async handleOrderPlaced(payload) { ... }

// ❌ DON'T: import NotificationsService into OrdersService
```

### Priority 3 — Module Import (sync, return value needed)
```typescript
// ✅ DO: export from source module, import the MODULE
@Module({ exports: [UsersService] })   // users.module.ts
export class UsersModule {}

@Module({ imports: [UsersModule] })    // orders.module.ts
export class OrdersModule {}

// ❌ DON'T: import file directly
import { UsersService } from '../users/users.service'  // in orders.service.ts
```

> **Rule:** Max 1 level deep. Never A→B→C or circular A→B→A.

---

## 4. Shared Folder Structure

```
src/shared/
├── decorators/      ← @CurrentUser(), @Public()
├── filters/         ← GlobalExceptionFilter
├── guards/          ← JwtAuthGuard
├── interceptors/    ← ResponseTransformInterceptor
├── pipes/           ← GlobalValidationPipe
├── dto/             ← PaginationDto, BaseResponseDto
└── utils/           ← hash.util.ts, format.util.ts
```

---

## 5. Code Patterns (MUST follow)

### Error Handling
```typescript
// ✅ DO: throw NestJS built-in or custom exceptions
throw new NotFoundException(`Product #${id} not found`)
throw new BadRequestException('Insufficient stock')

// ❌ DON'T: return error as data
return { success: false, error: 'not found' }
```

### Validation
```typescript
// ✅ DO: use class-validator in DTOs
export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string

  @IsNumber()
  @Min(0)
  price: number
}
// GlobalValidationPipe handles the rest — no manual checks in service
```

### Guard
```typescript
// ✅ DO: apply at controller or route level
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrdersController {}

// Public routes — use @Public() decorator
@Public()
@Get('products')
findAll() {}
```

### Interceptor + Response Format
```typescript
// All responses follow this shape (handled by ResponseTransformInterceptor):
{
  "statusCode": 200,
  "message": "Success",
  "data": { ... }
}
```

### Logging
```typescript
// ✅ DO: use NestJS built-in Logger, not console.log
private readonly logger = new Logger(OrdersService.name)
this.logger.log(`Order created: ${order.id}`)
this.logger.error(`Failed to create order`, error.stack)
```

---

## 6. Anti-patterns (MUST NOT)

```typescript
// ❌ Business logic in Controller
@Post()
async create(@Body() dto: CreateOrderDto) {
  const total = dto.items.reduce(...)  // ← logic belongs in Service
}

// ❌ DB query outside Repository
@Injectable()
export class OrdersService {
  async findAll() {
    return this.dataSource.query('SELECT * FROM orders')  // ← use Repository
  }
}

// ❌ Hardcoded config
const secret = 'my-secret-key'  // ← use @nestjs/config + .env

// ❌ Direct cross-feature file import
import { UsersService } from '../users/users.service'  // in orders.service.ts
```

---

## 7. Git Workflow

**Branch naming:**
```
feature/[ticket-id]-short-description   → feature/ORD-12-create-order
fix/[ticket-id]-short-description       → fix/ORD-15-wrong-total-calc
chore/short-description                 → chore/update-dependencies
```

**Commit message (Conventional Commits):**
```
feat(orders): add create order endpoint
fix(products): correct price calculation
refactor(users): extract hash logic to shared
chore: upgrade NestJS to v11
```

**PR requirements:**
- Min 1 reviewer approved
- All tests pass (`npm run test`)
- No lint errors (`npm run lint`)
- Link to ticket in description

---

## 8. Testing

```
# Unit tests — live next to source
features/orders/tests/
├── orders.service.spec.ts
└── orders.repository.spec.ts

# E2E tests — root level
test/
└── orders.e2e-spec.ts
```

**Test structure (AAA pattern):**
```typescript
describe('OrdersService', () => {
  describe('createOrder', () => {
    it('should create order when user exists', async () => {
      // Arrange
      const dto = { userId: '1', items: [...] }
      mockUsersService.findById.mockResolvedValue({ id: '1' })

      // Act
      const result = await service.createOrder(dto)

      // Assert
      expect(result).toBeDefined()
      expect(mockOrderRepo.save).toHaveBeenCalledWith(expect.objectContaining({ userId: '1' }))
    })
  })
})
```

**Coverage target: 70% minimum**
```bash
npm run test:cov   # check coverage report
```