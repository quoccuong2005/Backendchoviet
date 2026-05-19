import { Inject, Injectable } from '@nestjs/common';
import { Queue } from 'bullmq';
import { VnpayService } from './vnpay.service';
import { OrdersService } from '@/features/orders/orders.service';
import { ORDER_STATUS } from '@/shared/constants/app.constant';
import {
  EMAIL_ORDER_QUEUE,
  PAYMENT_SUCCESS_JOB,
} from '@/shared/constants/order.constants';

export interface VnpayReturnResult {
  valid: boolean;
  success: boolean;
  orderId: number | null;
  amount: number | null;
  responseCode: string;
  message: string;
  transactionNo: string;
  payDate: string;
  bankCode: string;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly vnpayService: VnpayService,
    private readonly ordersService: OrdersService,
    @Inject(EMAIL_ORDER_QUEUE) private readonly emailOrderQueue: Queue,
  ) {}

  async handleReturn(
    query: Record<string, string>,
  ): Promise<VnpayReturnResult> {
    const responseCode = query.vnp_ResponseCode ?? '99';
    const txnRef = query.vnp_TxnRef ?? '';
    const transactionNo = query.vnp_TransactionNo ?? '';
    const payDate = query.vnp_PayDate ?? '';
    const bankCode = query.vnp_BankCode ?? '';
    const rawAmount = Number(query.vnp_Amount ?? 0);
    const amount = rawAmount / 100; // VNPay gửi amount * 100

    // 1. Verify checksum
    const valid = this.vnpayService.verifyChecksum(query);
    if (!valid) {
      return {
        valid: false,
        success: false,
        orderId: null,
        amount: null,
        responseCode,
        message: 'Chữ ký không hợp lệ — yêu cầu bị từ chối',
        transactionNo,
        payDate,
        bankCode,
      };
    }

    // 2. Lấy orderId từ txnRef (format: orderId_timestamp)
    const orderId = parseInt(txnRef.split('_')[0], 10);
    if (!orderId || isNaN(orderId)) {
      return {
        valid: true,
        success: false,
        orderId: null,
        amount,
        responseCode,
        message: 'Mã đơn hàng không hợp lệ',
        transactionNo,
        payDate,
        bankCode,
      };
    }

    // 3. Load order để kiểm tra idempotency
    try {
      const order = await this.ordersService.findOneByIdWithItems(orderId);

      // Idempotency: đơn đã được xử lý rồi → trả về trạng thái hiện tại
      if (order.status !== ORDER_STATUS.PENDING_PAYMENT) {
        const alreadyPaid = order.status !== ORDER_STATUS.CANCELLED;
        return {
          valid: true,
          success: alreadyPaid,
          orderId,
          amount,
          responseCode,
          message: alreadyPaid
            ? 'Đơn hàng đã được thanh toán trước đó'
            : 'Đơn hàng đã bị hủy',
          transactionNo,
          payDate,
          bankCode,
        };
      }

      // 4. Cập nhật DB theo kết quả VNPay
      const success = this.vnpayService.isSuccess(responseCode);
      const message = this.vnpayService.getResponseMessage(responseCode);

      if (success) {
        await this.ordersService.markPaid(orderId, new Date());

        // 5. Enqueue email thông báo thanh toán thành công
        if (order.user?.email) {
          const formattedPayDate = payDate.length === 14
            ? `${payDate.slice(6, 8)}/${payDate.slice(4, 6)}/${payDate.slice(0, 4)} ${payDate.slice(8, 10)}:${payDate.slice(10, 12)}:${payDate.slice(12, 14)}`
            : payDate;

          await this.emailOrderQueue.add(
            PAYMENT_SUCCESS_JOB,
            {
              email: order.user.email,
              orderId: order.id,
              recipientName: order.recipient_name,
              amount,
              transactionNo,
              bankCode,
              payDate: formattedPayDate,
            },
            {
              attempts: 3,
              backoff: { type: 'exponential', delay: 1000 },
              removeOnComplete: true,
              removeOnFail: true,
            },
          );
        }
      } else {
        await this.ordersService.markCancelledBySystem(
          orderId,
          `Thanh toán thất bại: ${message} (${responseCode})`,
        );
      }

      return {
        valid: true,
        success,
        orderId,
        amount,
        responseCode,
        message,
        transactionNo,
        payDate,
        bankCode,
      };
    } catch {
      return {
        valid: true,
        success: false,
        orderId,
        amount,
        responseCode,
        message: 'Không tìm thấy đơn hàng',
        transactionNo,
        payDate,
        bankCode,
      };
    }
  }
}
