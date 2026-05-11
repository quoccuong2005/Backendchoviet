import { Controller, Get, Query, Res, VERSION_NEUTRAL } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import * as ejs from 'ejs';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { Public } from '@/shared/decorators/public.decorator';
import { PaymentsService } from './payments.service';

@ApiTags('Payments')
@Controller({ path: 'vnp_return', version: VERSION_NEUTRAL })
export class PaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly configService: ConfigService,
  ) {}

  @ApiOperation({ summary: 'VNPay return URL — xử lý kết quả thanh toán' })
  @Public()
  @Get()
  async handleReturn(
    @Query() query: Record<string, string>,
    @Res() res: Response,
  ) {
    const result = await this.paymentsService.handleReturn(query);

    const frontendUrl =
      this.configService.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';

    const redirectUrl = result.orderId
      ? `${frontendUrl}/orders/${result.orderId}`
      : frontendUrl;

    const viewPath = join(process.cwd(), 'views', 'vnpay-return.ejs');

    const html = await ejs.renderFile(viewPath, {
      ...result,
      redirectUrl,
      redirectDelay: 5, // giây
    });

    res.send(html);
  }
}
