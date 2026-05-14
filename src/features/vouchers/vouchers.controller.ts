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
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { VouchersService } from './vouchers.service';
import { ApplyVoucherDto } from './dto/apply-voucher.dto';

@ApiTags('Vouchers')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@Controller('vouchers')
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @ApiOperation({
    summary: 'Danh sách mã giảm giá để thu thập',
    description:
      'Lấy danh sách tất cả mã giảm giá đang hoạt động có sẵn để người dùng thu thập (không bắt buộc đăng nhập)',
  })
  @ApiResponse({
    status: 200,
    description: 'Danh sách mã giảm giá công khai',
    example: {
      statusCode: 200,
      message: 'Vouchers retrieved successfully',
      data: [
        {
          id: 1,
          code: 'SUMMER2024',
          name: 'Mã giảm giá hè 2024',
          type: 'percent',
          discount_value: 15,
          min_order_amount: 100000,
          description: 'Giảm 15% cho đơn hàng từ 100K',
          is_collected: false,
          start_date: '2024-06-01T00:00:00.000Z',
          end_date: '2024-08-31T23:59:59.999Z',
        },
        {
          id: 2,
          code: 'TECH50K',
          name: 'Giảm 50K cho điện tử',
          type: 'fixed',
          discount_value: 50000,
          min_order_amount: 300000,
          description: 'Giảm 50K cho danh mục điện tử (tối thiểu 300K)',
          is_collected: true,
          start_date: '2024-05-15T00:00:00.000Z',
          end_date: '2024-12-31T23:59:59.999Z',
        },
      ],
    },
  })
  @ResponseMessage('Vouchers retrieved successfully')
  @Get()
  getPublicVouchers(@CurrentUser() user?: { id: number }) {
    return this.vouchersService.getPublicVouchers(user?.id);
  }

  @ApiOperation({
    summary: 'Thu thập mã giảm giá vào kho',
    description: 'Thêm mã giảm giá vào kho của người dùng (yêu cầu đăng nhập)',
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    required: true,
    description: 'ID của mã giảm giá cần thu thập',
    example: 1,
  })
  @ApiResponse({
    status: 201,
    description: 'Mã giảm giá đã được thu thập',
    example: {
      statusCode: 201,
      message: 'Voucher collected successfully',
      data: {
        id: 10,
        voucher_id: 1,
        user_id: 123,
        status: 'collected',
        collected_at: '2024-05-28T18:30:00.000Z',
        used_at: null,
        voucher: {
          id: 1,
          code: 'SUMMER2024',
          name: 'Mã giảm giá hè 2024',
          type: 'percent',
          discount_value: 15,
          min_order_amount: 100000,
          max_discount_amount: 50000,
        },
      },
    },
  })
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

  @ApiOperation({
    summary: 'Kho mã giảm giá của người dùng',
    description:
      'Xem danh sách tất cả mã giảm giá mà người dùng đã thu thập (bao gồm đã dùng, còn hạn và hết hạn)',
  })
  @ApiResponse({
    status: 200,
    description: 'Danh sách mã giảm giá của người dùng',
    example: {
      statusCode: 200,
      message: 'My vouchers retrieved successfully',
      data: [
        {
          id: 10,
          user_id: 123,
          voucher_id: 1,
          status: 'collected',
          collected_at: '2024-05-28T18:30:00.000Z',
          used_at: null,
          voucher: {
            id: 1,
            code: 'SUMMER2024',
            name: 'Mã giảm giá hè 2024',
            type: 'percent',
            discount_value: 15,
            min_order_amount: 100000,
            max_discount_amount: 50000,
            end_date: '2024-08-31T23:59:59.999Z',
          },
        },
        {
          id: 11,
          user_id: 123,
          voucher_id: 2,
          status: 'used',
          collected_at: '2024-05-20T10:00:00.000Z',
          used_at: '2024-05-25T14:30:00.000Z',
          voucher: {
            id: 2,
            code: 'TECH50K',
            name: 'Giảm 50K cho điện tử',
            type: 'fixed',
            discount_value: 50000,
            min_order_amount: 300000,
            end_date: '2024-12-31T23:59:59.999Z',
          },
        },
      ],
    },
  })
  @ResponseMessage('My vouchers retrieved successfully')
  @UseGuards(SessionAuthGuard)
  @Get('my')
  getMyVouchers(@CurrentUser() user: { id: number }) {
    return this.vouchersService.getMyVouchers(user.id);
  }

  @ApiOperation({
    summary: 'Mã giảm giá hợp lệ cho đơn hàng hiện tại',
    description:
      'Lấy danh sách mã giảm giá có sẵn trong kho mà áp dụng được cho đơn hàng hiện tại (dựa trên tổng tiền và danh mục sản phẩm)',
  })
  @ApiQuery({
    name: 'subtotal',
    type: 'string',
    required: true,
    description: 'Tổng tiền hàng (không tính shipping)',
    example: '500000',
  })
  @ApiQuery({
    name: 'category_ids',
    type: 'string',
    required: false,
    description: 'Danh sách ID danh mục (cách nhau bằng dấu phẩy)',
    example: '1,3,5',
  })
  @ApiResponse({
    status: 200,
    description: 'Danh sách mã giảm giá áp dụng được',
    example: {
      statusCode: 200,
      message: 'Applicable vouchers retrieved successfully',
      data: [
        {
          id: 10,
          user_id: 123,
          voucher_id: 1,
          status: 'collected',
          voucher: {
            id: 1,
            code: 'SUMMER2024',
            name: 'Mã giảm giá hè 2024',
            type: 'percent',
            discount_value: 15,
            min_order_amount: 100000,
            max_discount_amount: 50000,
            scope: 'all',
            estimatedDiscount: 75000,
            actualDiscount: 50000,
          },
        },
        {
          id: 11,
          user_id: 123,
          voucher_id: 2,
          status: 'collected',
          voucher: {
            id: 2,
            code: 'TECH50K',
            name: 'Giảm 50K cho điện tử',
            type: 'fixed',
            discount_value: 50000,
            min_order_amount: 300000,
            scope: 'category',
            category_id: 3,
            actualDiscount: 50000,
          },
        },
      ],
    },
  })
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
    return this.vouchersService.getApplicableVouchers(
      user.id,
      sub,
      categoryIds,
    );
  }

  @ApiOperation({
    summary: 'Xem trước mức giảm giá',
    description:
      'Tính toán và xem trước mức giảm giá của mã trước khi đặt hàng (không lưu vào cơ sở dữ liệu)',
  })
  @ApiBody({
    description: 'Thông tin để tính toán mức giảm giá',
    examples: {
      default: {
        value: {
          voucher_id: 1,
          subtotal: 500000,
          category_ids: [1, 3, 5],
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Mức giảm giá đã tính toán',
    example: {
      statusCode: 200,
      message: 'Discount calculated successfully',
      data: {
        voucher_id: 1,
        code: 'SUMMER2024',
        type: 'percent',
        discount_value: 15,
        subtotal: 500000,
        estimatedDiscount: 75000,
        maxDiscount: 50000,
        actualDiscount: 50000,
        finalTotal: 450000,
        details: {
          note: 'Mã giảm 15% nhưng tối đa giảm 50K',
          calculatedDiscount: 75000,
          cappedAt: 50000,
        },
      },
    },
  })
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
