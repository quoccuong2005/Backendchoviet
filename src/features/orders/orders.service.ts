import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DataSource } from 'typeorm';
import { Queue } from 'bullmq';
import { BaseServiceAbstract } from '@/shared/base/base.abstract.service';
import {
  ORDER_STATUS,
  OrderStatus,
  PAYMENT_METHOD,
  USER_VOUCHER_STATUS,
} from '@/shared/constants/app.constant';
import { ERROR_CODES } from '@/shared/constants/error-codes.constant';
import { EVENTS } from '@/shared/constants/events.constant';
import { AddressesService } from '@/features/addresses/addresses.service';
import { ProductsService } from '@/features/products/products.service';
import { VouchersService } from '@/features/vouchers/vouchers.service';
import { VnpayService } from '@/features/payments/vnpay.service';
import { Product } from '@/features/products/entities/product.entity';
import { UserVoucher } from '@/features/vouchers/entities/user-voucher.entity';
import {
  EMAIL_ORDER_QUEUE,
  ORDER_CONFIRMATION_JOB,
} from '@/shared/constants/order.constants';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import type { OrdersRepositoryInterface } from './interfaces/orders.repository.interface';
import { CreateOrderDto } from './dto/create-order.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';

// Map ORDER_STATUS → tên event tương ứng. Status không có trong map (vd
// pending_payment, paid, returned, ...) sẽ không emit noti — chỉ 5 status
// mà buyer cần biết: confirmed, shipping, delivered, completed, cancelled.
const ORDER_STATUS_TO_EVENT: Partial<Record<OrderStatus, string>> = {
  [ORDER_STATUS.CONFIRMED]: EVENTS.ORDER_CONFIRMED,
  [ORDER_STATUS.SHIPPING]: EVENTS.ORDER_SHIPPED,
  [ORDER_STATUS.DELIVERED]: EVENTS.ORDER_DELIVERED,
  [ORDER_STATUS.COMPLETED]: EVENTS.ORDER_COMPLETED,
  [ORDER_STATUS.CANCELLED]: EVENTS.ORDER_CANCELLED,
};
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { FilterOrderDto } from './dto/filter-order.dto';
import { assertTransition } from './utils/order-state-machine';

@Injectable()
export class OrdersService extends BaseServiceAbstract<Order> {
  constructor(
    @Inject('OrdersRepositoryInterface')
    private readonly orders_repository: OrdersRepositoryInterface,
    private readonly addressesService: AddressesService,
    private readonly productsService: ProductsService,
    private readonly vouchersService: VouchersService,
    private readonly vnpayService: VnpayService,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly eventEmitter: EventEmitter2,
    @Inject(EMAIL_ORDER_QUEUE) private readonly emailOrderQueue: Queue,
  ) {
    super(orders_repository);
  }

  async createOrder(
    userId: number,
    dto: CreateOrderDto,
    ipAddr: string,
  ): Promise<{ order: Order; paymentUrl?: string }> {
    // 1. Validate địa chỉ — throws 404/403 nếu không hợp lệ
    const address = await this.addressesService.findOneByUser(
      dto.address_id,
      userId,
    );

    // 2. Load và validate sản phẩm
    const productIds = dto.items.map((i) => i.product_id);
    const products = await this.productsService.findByIds(productIds);

    // Kiểm tra tất cả product_id đều tồn tại
    for (const item of dto.items) {
      const product = products.find((p) => p.id === item.product_id);
      if (!product) {
        throw new NotFoundException(`Product #${item.product_id} not found`);
      }
      if (product.stock < item.quantity) {
        throw new BadRequestException({
          message: `Product "${product.name}" không đủ hàng (còn ${product.stock}, cần ${item.quantity})`,
          error: ERROR_CODES.PRODUCT_INSUFFICIENT_STOCK,
        });
      }
    }

    // 3. Transaction: tạo Order + OrderItems + trừ stock
    const order = await this.dataSource.transaction(async (manager) => {
      // Tính tiền
      const subtotal = dto.items.reduce((sum, item) => {
        const product = products.find((p) => p.id === item.product_id)!;
        return sum + Number(product.price) * item.quantity;
      }, 0);

      // Voucher discount — optional
      let discount_amount = 0;
      if (dto.voucher_id) {
        // Lấy category_ids từ các sản phẩm trong đơn để validate scope=category
        const categoryIds = products
          .filter((p) => dto.items.some((i) => i.product_id === p.id))
          .map((p) => p.product_line?.category_id)
          .filter((id): id is number => !!id);

        const voucher = await this.vouchersService.validateVoucherForOrder(
          dto.voucher_id,
          userId,
          subtotal,
          categoryIds,
        );
        discount_amount = this.vouchersService.calculateDiscount(
          voucher,
          subtotal,
        );
      }

      // Tạo Order (snapshot địa chỉ)
      const newOrder = manager.create(Order, {
        user_id: userId,
        status: ORDER_STATUS.PENDING_PAYMENT,
        subtotal,
        shipping_fee: 0,
        total_amount: subtotal - discount_amount,
        voucher_id: dto.voucher_id ?? undefined,
        discount_amount,
        recipient_name: address.recipient_name,
        phone: address.phone,
        province: address.province,
        district: address.district,
        ward: address.ward,
        street: address.street,
        payment_method: dto.payment_method,
      });
      const savedOrder = await manager.save(Order, newOrder);

      // Mark voucher as used if provided
      if (dto.voucher_id) {
        await manager.update(
          UserVoucher,
          { user_id: userId, voucher_id: dto.voucher_id },
          {
            status: USER_VOUCHER_STATUS.USED,
            used_at: new Date(),
            order_id: savedOrder.id,
          },
        );
      }

      // Tạo OrderItems (snapshot giá + tên + sku + ảnh)
      const orderItems = dto.items.map((item) => {
        const product = products.find((p) => p.id === item.product_id)!;
        // Snapshot tên đầy đủ: ProductLine Name (Product Name)
        // Ví dụ: Áo sơ mi nam (Size L)
        const fullName = product.product_line
          ? `${product.product_line.name} (${product.name})`
          : product.name;

        return manager.create(OrderItem, {
          order_id: savedOrder.id,
          product_id: product.id,
          product_name: fullName,
          sku: product.sku,
          unit_price: Number(product.price),
          quantity: item.quantity,
          subtotal: Number(product.price) * item.quantity,
        });
      });
      await manager.save(OrderItem, orderItems);

      // Trừ stock từng sản phẩm
      for (const item of dto.items) {
        await manager.decrement(
          Product,
          { id: item.product_id },
          'stock',
          item.quantity,
        );
      }

      return savedOrder;
    });

    // Emit event sau khi transaction commit thành công. Listener (NotificationsListener)
    // xử lý INSERT noti + push SSE — async, không ảnh hưởng order flow nếu fail.
    this.eventEmitter.emit(EVENTS.ORDER_PLACED, {
      orderId: order.id,
      userId,
      total: Number(order.total_amount),
    });

    // 4. Load lại order kèm items để trả về
    // 4. Load lại order kèm items + user để gửi email
    const fullOrder = await this.orders_repository.findOneByIdWithItems(
      order.id,
    );

    // 5. Sinh payment URL nếu thanh toán online
    let paymentUrl: string | undefined;
    if (dto.payment_method === PAYMENT_METHOD.VNPAY) {
      paymentUrl = this.vnpayService.createPaymentUrl({
        orderId: order.id,
        amount: order.total_amount,
        ipAddr,
      });
    }

    // 6. Enqueue email xác nhận đặt hàng (COD hoặc VNPay đều gửi)
    if (fullOrder?.user?.email) {
      const addressStr = [
        fullOrder.street,
        fullOrder.ward,
        fullOrder.district,
        fullOrder.province,
      ]
        .filter(Boolean)
        .join(', ');

      await this.emailOrderQueue.add(
        ORDER_CONFIRMATION_JOB,
        {
          email: fullOrder.user.email,
          orderId: fullOrder.id,
          recipientName: fullOrder.recipient_name,
          items: (fullOrder.items ?? []).map((item) => ({
            product_name: item.product_name,
            sku: item.sku,
            unit_price: Number(item.unit_price),
            quantity: item.quantity,
            subtotal: Number(item.subtotal),
          })),
          subtotal: Number(fullOrder.subtotal),
          discountAmount: Number(fullOrder.discount_amount),
          totalAmount: Number(fullOrder.total_amount),
          paymentMethod: fullOrder.payment_method,
          address: addressStr,
          createdAt: new Date(fullOrder.created_at).toLocaleString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
          }),
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: true,
          removeOnFail: true,
        },
      );
    }

    return { order: fullOrder as Order, paymentUrl };
  }

  async findOneByIdWithItems(id: number): Promise<Order> {
    const order = await this.orders_repository.findOneByIdWithItems(id);
    if (!order) throw new NotFoundException(`Order #${id} not found`);
    return order;
  }

  async getMyOrders(userId: number): Promise<Order[]> {
    return this.orders_repository.findByUser(userId);
  }

  async getOrderDetail(id: number, userId: number): Promise<Order> {
    const order = await this.orders_repository.findOneByIdWithItems(id);
    if (!order) throw new NotFoundException(`Order #${id} not found`);
    if (order.user_id !== userId) throw new ForbiddenException();
    return order;
  }

  async cancelByUser(
    id: number,
    userId: number,
    dto: CancelOrderDto,
  ): Promise<Order> {
    const order = await this.orders_repository.findOneById(id);
    if (!order) throw new NotFoundException(`Order #${id} not found`);
    if (order.user_id !== userId) throw new ForbiddenException();

    assertTransition(order.status, ORDER_STATUS.CANCELLED);

    // Hoàn stock
    const items =
      (await this.orders_repository.findOneByIdWithItems(id))?.items ?? [];
    await this.dataSource.transaction(async (manager) => {
      for (const item of items) {
        await manager.increment(
          Product,
          { id: item.product_id },
          'stock',
          item.quantity,
        );
      }
      await manager.update(Order, id, {
        status: ORDER_STATUS.CANCELLED,
        cancel_reason: dto.cancel_reason,
      });
    });

    // Hoàn lại voucher nếu đơn có dùng
    if (order.voucher_id) {
      await this.vouchersService.refundVoucher(order.id);
    }

    return this.orders_repository.findOneById(id) as Promise<Order>;
  }

  async completeByUser(id: number, userId: number): Promise<Order> {
    const order = await this.orders_repository.findOneById(id);
    if (!order) throw new NotFoundException(`Order #${id} not found`);
    if (order.user_id !== userId) throw new ForbiddenException();

    assertTransition(order.status, ORDER_STATUS.COMPLETED);

    return this.orders_repository.update(id, {
      status: ORDER_STATUS.COMPLETED,
      completed_at: new Date(),
    } as Partial<Order>);
  }

  async markPaid(orderId: number, paidAt: Date): Promise<void> {
    const order = await this.orders_repository.findOneById(orderId);
    if (!order) throw new NotFoundException(`Order #${orderId} not found`);

    assertTransition(order.status, ORDER_STATUS.PAID);

    await this.orders_repository.update(orderId, {
      status: ORDER_STATUS.PAID,
      paid_at: paidAt,
    } as Partial<Order>);
  }

  async markCancelledBySystem(orderId: number, reason: string): Promise<void> {
    const order = await this.orders_repository.findOneByIdWithItems(orderId);
    if (!order) return;
    if (order.status !== ORDER_STATUS.PENDING_PAYMENT) return;

    await this.dataSource.transaction(async (manager) => {
      for (const item of order.items ?? []) {
        await manager.increment(
          Product,
          { id: item.product_id },
          'stock',
          item.quantity,
        );
      }
      await manager.update(Order, orderId, {
        status: ORDER_STATUS.CANCELLED,
        cancel_reason: reason,
      });
    });
  }

  async updateStatusByAdmin(
    id: number,
    dto: UpdateOrderStatusDto,
  ): Promise<Order> {
    const order = await this.orders_repository.findOneById(id);
    if (!order) throw new NotFoundException(`Order #${id} not found`);

    const newStatus = dto.status as OrderStatus;
    assertTransition(order.status, newStatus);

    const update: Partial<Order> = { status: newStatus };

    if (dto.cancel_reason) update.cancel_reason = dto.cancel_reason;
    if (newStatus === ORDER_STATUS.DELIVERED) update.delivered_at = new Date();
    if (newStatus === ORDER_STATUS.COMPLETED) update.completed_at = new Date();

    const updated = await this.orders_repository.update(id, update);

    // Emit event tương ứng với status mới. Listener (NotificationsListener)
    // sẽ tạo noti ORDER_STATUS_CHANGED và push SSE tới buyer.
    const eventName = ORDER_STATUS_TO_EVENT[newStatus];
    if (eventName) {
      this.eventEmitter.emit(eventName, {
        orderId: id,
        userId: order.user_id,
        status: newStatus,
        cancelReason: dto.cancel_reason,
      });
    }

    return updated;
  }

  async getListWithFilters(filters: FilterOrderDto) {
    return this.orders_repository.findAllWithFilters(filters);
  }
}
