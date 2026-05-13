import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import qs from 'qs';
import { sortObject, signData } from './vnpay.helper';

@Injectable()
export class VnpayService {
  private readonly hashSecret: string;

  constructor(private readonly configService: ConfigService) {
    this.hashSecret = this.configService.get<string>('VNP_SECRET_KEY') ?? '';
  }

  /**
   * Xác minh chữ ký HMAC-SHA512 từ VNPay.
   * Loại bỏ vnp_SecureHash + vnp_SecureHashType → sort alphabetically → HMAC-SHA512.
   */
  verifyChecksum(query: Record<string, string>): boolean {
    const { vnp_SecureHash, vnp_SecureHashType, ...params } = query;
    if (!vnp_SecureHash) return false;

    const vnpOnly = Object.fromEntries(
      Object.entries(params).filter(([k]) => k.startsWith('vnp_')),
    ) as Record<string, string>;
    const sorted = sortObject(vnpOnly);
    const computed = signData(
      qs.stringify(sorted, { encode: false }),
      this.hashSecret,
    );

    return computed.toLowerCase() === vnp_SecureHash.toLowerCase();
  }

  /** '00' = thành công, còn lại = thất bại */
  isSuccess(responseCode: string): boolean {
    return responseCode === '00';
  }

  createPaymentUrl(params: {
    orderId: number;
    amount: number;
    ipAddr: string;
    orderInfo?: string;
  }): string {
    const { orderId, amount, ipAddr, orderInfo } = params;

    // VNPay yêu cầu ngày giờ theo múi giờ UTC+7
    const now = new Date();
    const utc7 = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const toVnpDate = (d: Date) =>
      d
        .toISOString()
        .replace(/[-T:.Z]/g, '')
        .slice(0, 14);
    const createDate = toVnpDate(utc7);
    const expireDate = toVnpDate(new Date(utc7.getTime() + 15 * 60 * 1000)); // +15 phút

    const vnpParams: Record<string, string> = {
      vnp_Version: this.configService.get<string>('VNP_VERSION') ?? '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: this.configService.get<string>('VNP_TERMINAL_ID') ?? '',
      vnp_Amount: String(Math.round(Number(amount)) * 100),
      vnp_CreateDate: createDate,
      vnp_CurrCode: 'VND',
      vnp_ExpireDate: expireDate,
      vnp_IpAddr: ipAddr,
      vnp_Locale: 'vn',
      vnp_OrderInfo: orderInfo ?? `Thanh toan don hang ${orderId}`,
      vnp_OrderType: 'other',
      vnp_ReturnUrl: this.configService.get<string>('VNP_RETURN_URL') ?? '',
      vnp_TxnRef: `${orderId}_${Date.now()}`,
    };

    const sorted = sortObject(vnpParams);
    const secureHash = signData(
      qs.stringify(sorted, { encode: false }),
      this.hashSecret,
    );

    const baseUrl = this.configService.get<string>('VNP_URL') ?? '';
    const vnpUrl =
      baseUrl +
      '?' +
      qs.stringify(
        { ...sorted, vnp_SecureHash: secureHash },
        { encode: false },
      );
    console.log('URL thanh toán:', vnpUrl);
    return vnpUrl;
  }

  /** Map mã phản hồi VNPay sang message tiếng Việt */
  getResponseMessage(code: string): string {
    const messages: Record<string, string> = {
      '00': 'Giao dịch thành công',
      '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường)',
      '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking',
      '10': 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
      '11': 'Đã hết hạn chờ thanh toán',
      '12': 'Thẻ/Tài khoản bị khóa',
      '13': 'OTP nhập không đúng',
      '24': 'Giao dịch bị hủy',
      '51': 'Tài khoản không đủ số dư',
      '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
      '75': 'Ngân hàng thanh toán đang bảo trì',
      '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định',
      '99': 'Lỗi không xác định',
    };
    return messages[code] ?? `Lỗi không xác định (mã ${code})`;
  }
}
