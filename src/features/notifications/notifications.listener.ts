import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { EVENTS, NOTIFICATION_TYPE } from '@/shared/constants';
import { ORDER_STATUS } from '@/shared/constants/app.constant';
import { NotificationsService } from './notifications.service';
import { NotificationsGateway } from './notifications.gateway';
import type {
  OrderPlacedEvent,
  OrderStatusChangedEvent,
  ProductCreatedEvent,
  VoucherCreatedEvent,
} from './interfaces/events.interface';

// Mapping ORDER_STATUS → (emoji + tiêu đề noti) cho luồng status change
const ORDER_STATUS_NOTI_LABEL: Record<string, { title: string; verb: string }> = {
  [ORDER_STATUS.CONFIRMED]: { title: 'Đơn hàng đã xác nhận', verb: 'đã được xác nhận' },
  [ORDER_STATUS.SHIPPING]: { title: 'Đơn hàng đang giao', verb: 'đang được giao tới bạn' },
  [ORDER_STATUS.DELIVERED]: { title: 'Đơn hàng đã giao', verb: 'đã giao thành công — vui lòng xác nhận đã nhận' },
  [ORDER_STATUS.COMPLETED]: { title: 'Đơn hàng hoàn tất', verb: 'đã hoàn tất. Cảm ơn bạn đã mua sắm!' },
  [ORDER_STATUS.CANCELLED]: { title: 'Đơn hàng đã hủy', verb: 'đã bị hủy' },
};

/**
 * Bridge giữa domain service (Order/Voucher/Product) và notification system.
 *
 * Quan trọng:
 * - Mọi handler bọc try/catch → listener fail KHÔNG kill flow domain
 *   (đặt đơn vẫn thành công kể cả khi noti fail)
 * - Domain service KHÔNG biết NotificationsService tồn tại — loose coupling
 */
@Injectable()
export class NotificationsListener {
  private readonly logger = new Logger(NotificationsListener.name);

  constructor(
    private readonly notiService: NotificationsService,
    private readonly gateway: NotificationsGateway,
  ) {}

  @OnEvent(EVENTS.ORDER_PLACED)
  async handleOrderPlaced(payload: OrderPlacedEvent): Promise<void> {
    try {
      const noti = await this.notiService.createForUser({
        type: NOTIFICATION_TYPE.ORDER_PLACED,
        target_user_id: payload.userId,
        title: 'Đặt hàng thành công',
        message: `Đơn hàng #${payload.orderId} đã được tạo, tổng ${this.formatVnd(payload.total)}`,
        data: { orderId: payload.orderId, total: payload.total },
      });
      this.gateway.pushToUser(payload.userId, noti);
    } catch (err) {
      this.logger.error('Failed to handle order.placed', err);
    }
  }

  @OnEvent(EVENTS.VOUCHER_CREATED)
  async handleVoucherCreated(payload: VoucherCreatedEvent): Promise<void> {
    try {
      const noti = await this.notiService.createBroadcast({
        type: NOTIFICATION_TYPE.VOUCHER_NEW,
        title: 'Voucher mới',
        message: `Voucher ${payload.voucherCode} đang chờ bạn — giảm ${payload.discountValue}`,
        data: {
          voucherId: payload.voucherId,
          voucherCode: payload.voucherCode,
          discountValue: payload.discountValue,
        },
      });
      this.gateway.pushBroadcast(noti);
    } catch (err) {
      this.logger.error('Failed to handle voucher.created', err);
    }
  }

  @OnEvent(EVENTS.ORDER_CONFIRMED)
  async handleOrderConfirmed(payload: OrderStatusChangedEvent): Promise<void> {
    await this.notifyOrderStatusChange(payload);
  }

  @OnEvent(EVENTS.ORDER_SHIPPED)
  async handleOrderShipped(payload: OrderStatusChangedEvent): Promise<void> {
    await this.notifyOrderStatusChange(payload);
  }

  @OnEvent(EVENTS.ORDER_DELIVERED)
  async handleOrderDelivered(payload: OrderStatusChangedEvent): Promise<void> {
    await this.notifyOrderStatusChange(payload);
  }

  @OnEvent(EVENTS.ORDER_COMPLETED)
  async handleOrderCompleted(payload: OrderStatusChangedEvent): Promise<void> {
    await this.notifyOrderStatusChange(payload);
  }

  @OnEvent(EVENTS.ORDER_CANCELLED)
  async handleOrderCancelled(payload: OrderStatusChangedEvent): Promise<void> {
    await this.notifyOrderStatusChange(payload);
  }

  /**
   * Helper chung cho 5 status change event — tạo noti ORDER_STATUS_CHANGED.
   * Title + message thay đổi theo status, type duy nhất → FE chỉ cần 1 icon.
   */
  private async notifyOrderStatusChange(
    payload: OrderStatusChangedEvent,
  ): Promise<void> {
    try {
      this.logger.log(
        `📨 Order status changed: order=${payload.orderId} user=${payload.userId} → ${payload.status}`,
      );
      const label = ORDER_STATUS_NOTI_LABEL[payload.status];
      if (!label) {
        this.logger.warn(`No noti label for status: ${payload.status}`);
        return;
      }
      const reasonSuffix = payload.cancelReason
        ? ` (Lý do: ${payload.cancelReason})`
        : '';
      const noti = await this.notiService.createForUser({
        type: NOTIFICATION_TYPE.ORDER_STATUS_CHANGED,
        target_user_id: payload.userId,
        title: label.title,
        message: `Đơn hàng #${payload.orderId} ${label.verb}${reasonSuffix}`,
        data: {
          orderId: payload.orderId,
          status: payload.status,
        },
      });
      this.gateway.pushToUser(payload.userId, noti);
      this.logger.log(
        `✅ Pushed noti #${noti.id} to user ${payload.userId} (online tabs: ${this.gateway.totalConnections()})`,
      );
    } catch (err) {
      this.logger.error(
        `Failed to handle order status change to ${payload.status}`,
        err,
      );
    }
  }

  @OnEvent(EVENTS.PRODUCT_CREATED)
  async handleProductCreated(payload: ProductCreatedEvent): Promise<void> {
    try {
      const noti = await this.notiService.createBroadcast({
        type: NOTIFICATION_TYPE.PRODUCT_NEW,
        title: 'Sản phẩm mới vừa lên kệ',
        message: payload.name,
        data: { productId: payload.productId, name: payload.name },
      });
      this.gateway.pushBroadcast(noti);
    } catch (err) {
      this.logger.error('Failed to handle product.created', err);
    }
  }

  private formatVnd(amount: number): string {
    return amount.toLocaleString('vi-VN') + 'đ';
  }
}
