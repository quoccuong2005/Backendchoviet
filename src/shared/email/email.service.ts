import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { renderFile } from 'ejs';
import nodemailer from 'nodemailer';
import { join } from 'path';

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

    const from =
      this.config.get<string>('mail.from') ||
      this.config.get<string>('mail.user');

    await this.transporter.sendMail({
      from,
      to: email,
      subject: 'Verify your email address',
      text,
      html,
    });

    this.logger.log(`OTP email sent to ${email}`);
  }

  private async renderTemplate(
    templateName: string,
    data: Record<string, string | number>,
  ): Promise<string> {
    const templatePath = join(process.cwd(), 'views', templateName);
    return renderFile(templatePath, data);
  }
}
