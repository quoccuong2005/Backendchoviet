import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { VouchersService } from './vouchers.service';
import { ApplyVoucherDto } from './dto/apply-voucher.dto';

@ApiTags('Vouchers')
@ApiHeader({ name: 'x-auth-signature', description: 'Session ID', required: true })
@Controller('vouchers')
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @ApiOperation({ summary: 'Danh sách voucher public (trang collect)' })
  @ResponseMessage('Vouchers retrieved successfully')
  @Get()
  getPublicVouchers(@CurrentUser() user?: { id: number }) {
    return this.vouchersService.getPublicVouchers(user?.id);
  }

  @ApiOperation({ summary: 'Thu thập voucher vào kho' })
  @ResponseMessage('Voucher collected successfully')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(SessionAuthGuard)
  @Post(':id/collect')
  collectVoucher(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
  ) {
    return this.vouchersService.collectVoucher(user.id, id);
  }

  @ApiOperation({ summary: 'Kho voucher của user' })
  @ResponseMessage('My vouchers retrieved successfully')
  @UseGuards(SessionAuthGuard)
  @Get('my')
  getMyVouchers(@CurrentUser() user: { id: number }) {
    return this.vouchersService.getMyVouchers(user.id);
  }

  @ApiOperation({ summary: 'Voucher hợp lệ cho đơn hàng hiện tại' })
  @ResponseMessage('Applicable vouchers retrieved successfully')
  @UseGuards(SessionAuthGuard)
  @Get('my/applicable')
  getApplicableVouchers(
    @CurrentUser() user: { id: number },
    @Query('subtotal') subtotal: string,
    @Query('category_ids') categoryIdsRaw: string,
  ) {
    const sub = parseFloat(subtotal ?? '0');
    const categoryIds = categoryIdsRaw
      ? categoryIdsRaw.split(',').map(Number).filter(Boolean)
      : [];
    return this.vouchersService.getApplicableVouchers(user.id, sub, categoryIds);
  }

  @ApiOperation({ summary: 'Preview discount trước khi đặt hàng (không ghi DB)' })
  @ResponseMessage('Discount calculated successfully')
  @UseGuards(SessionAuthGuard)
  @Post('apply')
  previewDiscount(
    @CurrentUser() user: { id: number },
    @Body() dto: ApplyVoucherDto,
  ) {
    return this.vouchersService.previewDiscount(
      user.id,
      dto.voucher_id,
      dto.subtotal,
      dto.category_ids,
    );
  }
}
