import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { renderFile } from 'ejs';
import nodemailer from 'nodemailer';
import { join } from 'path';

export interface OrderConfirmationData {
  email: string;
  orderId: number;
  recipientName: string;
  items: { product_name: string; sku: string; unit_price: number; quantity: number; subtotal: number }[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMethod: string;
  address: string;
  createdAt: string;
}

export interface PaymentSuccessData {
  email: string;
  orderId: number;
  recipientName: string;
  amount: number;
  transactionNo: string;
  bankCode: string;
  payDate: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: nodemailer.Transporter;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('mail.host');
    const port = this.config.get<number>('mail.port');
    const user = this.config.get<string>('mail.user');
    const password = this.config.get<string>('mail.password');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass: password,
      },
    });
  }

  async sendOtpEmail(
    email: string,
    otp: string,
    expiresInMinutes = 5,
  ): Promise<void> {
    const html = await this.renderTemplate('otp-email.ejs', {
      otp,
      expiresInMinutes,
    });
    const text = `Your verification code is ${otp}. It expires in ${expiresInMinutes} minutes.`;

    const from = this.config.get<string>('mail.from') || this.config.get<string>('mail.user');

    await this.transporter.sendMail({
      from,
      to: email,
      subject: 'Verify your email address',
      text,
      html,
    });

    this.logger.log(`OTP email sent to ${email}`);
  }

  async sendOrderConfirmationEmail(data: OrderConfirmationData): Promise<void> {
    const html = await this.renderTemplate('order-confirmation-email.ejs', data as unknown as Record<string, unknown>);
    const from = this.config.get<string>('mail.from') || this.config.get<string>('mail.user');

    await this.transporter.sendMail({
      from,
      to: data.email,
      subject: `Đặt hàng thành công - Đơn hàng #${data.orderId}`,
      text: `Đơn hàng #${data.orderId} của bạn đã được đặt thành công. Tổng tiền: ${data.totalAmount.toLocaleString('vi-VN')}đ.`,
      html,
    });

    this.logger.log(`Order confirmation email sent to ${data.email} for order #${data.orderId}`);
  }

  async sendPaymentSuccessEmail(data: PaymentSuccessData): Promise<void> {
    const html = await this.renderTemplate('payment-success-email.ejs', data as unknown as Record<string, unknown>);
    const from = this.config.get<string>('mail.from') || this.config.get<string>('mail.user');

    await this.transporter.sendMail({
      from,
      to: data.email,
      subject: `Thanh toán thành công - Đơn hàng #${data.orderId}`,
      text: `Thanh toán đơn hàng #${data.orderId} thành công. Số tiền: ${data.amount.toLocaleString('vi-VN')}đ. Mã giao dịch: ${data.transactionNo}.`,
      html,
    });

    this.logger.log(`Payment success email sent to ${data.email} for order #${data.orderId}`);
  }

  private async renderTemplate(
    templateName: string,
    data: Record<string, unknown>,
  ): Promise<string> {
    const templatePath = join(process.cwd(), 'views', templateName);
    return renderFile(templatePath, data);
  }
}
