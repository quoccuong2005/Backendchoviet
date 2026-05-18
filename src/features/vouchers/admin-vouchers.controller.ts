import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { VouchersService } from './vouchers.service';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { UpdateVoucherDto } from './dto/update-voucher.dto';
import { FilterVoucherDto } from './dto/filter-voucher.dto';
import { buildPaginationResponse } from '@/shared/utils/pagination.util';

@ApiTags('Admin / Vouchers')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Admin Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard)
@Controller('admin/vouchers')
export class AdminVouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @ApiOperation({
    summary: '[Admin] Danh sách tất cả voucher',
    description:
      'Lấy danh sách toàn bộ mã giảm giá (bao gồm cả mã đang hoạt động và không hoạt động)',
  })
  @ApiResponse({
    status: 200,
    description: 'Danh sách voucher',
    example: {
      statusCode: 200,
      message: 'Vouchers retrieved successfully',
      data: [
        {
          id: 1,
          code: 'SUMMER2024',
          name: 'Mã giảm giá hè 2024',
          type: 'percent',
          scope: 'all',
          category_id: null,
          discount_value: 15,
          min_order_amount: 100000,
          max_discount_amount: 50000,
          quantity: 500,
          used_quantity: 125,
          start_date: '2024-06-01T00:00:00.000Z',
          end_date: '2024-08-31T23:59:59.999Z',
          is_active: true,
          created_at: '2024-05-20T10:30:00.000Z',
          updated_at: '2024-05-28T15:45:00.000Z',
        },
        {
          id: 2,
          code: 'FIXED100K',
          name: 'Mã cố định 100K',
          type: 'fixed',
          scope: 'category',
          category_id: 5,
          discount_value: 100000,
          min_order_amount: 500000,
          max_discount_amount: null,
          quantity: 200,
          used_quantity: 45,
          start_date: '2024-05-01T00:00:00.000Z',
          end_date: '2024-12-31T23:59:59.999Z',
          is_active: true,
          created_at: '2024-04-15T08:20:00.000Z',
          updated_at: '2024-05-25T09:15:00.000Z',
        },
      ],
    },
  })
  @ResponseMessage('Vouchers retrieved successfully')
  @Get()
  async getAllVouchers(@Query() filters: FilterVoucherDto) {
    const { data, total } =
      await this.vouchersService.adminGetVouchers(filters);
    return buildPaginationResponse(filters, { items: data, count: total });
  }

  @ApiOperation({
    summary: '[Admin] Chi tiết mã giảm giá',
    description: 'Lấy thông tin chi tiết của một mã giảm giá theo ID',
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    required: true,
    description: 'ID của mã giảm giá cần lấy chi tiết',
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Thông tin chi tiết voucher',
  })
  @ResponseMessage('Voucher retrieved successfully')
  @Get(':id')
  async getVoucherDetail(@Param('id', ParseIntPipe) id: number) {
    return this.vouchersService.adminGetVoucherDetail(id);
  }

  @ApiOperation({
    summary: '[Admin] Tạo mã giảm giá mới',
    description:
      'Tạo mới một mã giảm giá. Nếu scope là "category" thì category_id bắt buộc',
  })
  @ApiBody({
    description: 'Dữ liệu tạo mã giảm giá',
    examples: {
      percentVoucher: {
        summary: 'Mã giảm giá theo phần trăm (áp dụng cho tất cả)',
        value: {
          code: 'SUMMER2024',
          name: 'Mã giảm giá hè 2024',
          type: 'percent',
          scope: 'all',
          discount_value: 15,
          min_order_amount: 100000,
          max_discount_amount: 50000,
          quantity: 500,
          start_date: '2024-06-01T00:00:00Z',
          end_date: '2024-08-31T23:59:59Z',
        },
      },
      fixedCategoryVoucher: {
        summary: 'Mã giảm giá cố định (áp dụng cho một danh mục)',
        value: {
          code: 'TECH50K',
          name: 'Giảm 50K cho điện tử',
          type: 'fixed',
          scope: 'category',
          category_id: 3,
          discount_value: 50000,
          min_order_amount: 300000,
          quantity: 300,
          start_date: '2024-05-15T00:00:00Z',
          end_date: '2024-12-31T23:59:59Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Mã giảm giá đã được tạo',
    example: {
      statusCode: 201,
      message: 'Voucher created successfully',
      data: {
        id: 5,
        code: 'SUMMER2024',
        name: 'Mã giảm giá hè 2024',
        type: 'percent',
        scope: 'all',
        category_id: null,
        discount_value: 15,
        min_order_amount: 100000,
        max_discount_amount: 50000,
        quantity: 500,
        used_quantity: 0,
        start_date: '2024-06-01T00:00:00.000Z',
        end_date: '2024-08-31T23:59:59.999Z',
        is_active: true,
        created_at: '2024-05-28T16:20:00.000Z',
        updated_at: '2024-05-28T16:20:00.000Z',
      },
    },
  })
  @ResponseMessage('Voucher created successfully')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(PermissionGuard)
  @Post()
  async createVoucher(@Body() dto: CreateVoucherDto) {
    return this.vouchersService.adminCreateVoucher(dto);
  }

  @ApiOperation({
    summary: '[Admin] Cập nhật mã giảm giá',
    description:
      'Cập nhật thông tin mã giảm giá (số lượng, ngày kết thúc, trạng thái hoạt động)',
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    required: true,
    description: 'ID của mã giảm giá cần cập nhật',
    example: 1,
  })
  @ApiBody({
    description: 'Dữ liệu cần cập nhật (tất cả field đều optional)',
    examples: {
      updateQuantityExample: {
        summary: 'Cập nhật số lượng và ngày kết thúc',
        value: {
          quantity: 1000,
          end_date: '2024-12-31T23:59:59Z',
        },
      },
      deactivateExample: {
        summary: 'Vô hiệu hoá mã giảm giá',
        value: {
          is_active: false,
        },
      },
      extendDateExample: {
        summary: 'Kéo dài thời gian hiệu lực',
        value: {
          end_date: '2025-06-30T23:59:59Z',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Mã giảm giá đã được cập nhật',
    example: {
      statusCode: 200,
      message: 'Voucher updated successfully',
      data: {
        id: 1,
        code: 'SUMMER2024',
        name: 'Mã giảm giá hè 2024',
        type: 'percent',
        scope: 'all',
        category_id: null,
        discount_value: 15,
        min_order_amount: 100000,
        max_discount_amount: 50000,
        quantity: 1000,
        used_quantity: 125,
        start_date: '2024-06-01T00:00:00.000Z',
        end_date: '2024-12-31T23:59:59.999Z',
        is_active: true,
        created_at: '2024-05-20T10:30:00.000Z',
        updated_at: '2024-05-28T17:00:00.000Z',
      },
    },
  })
  @ResponseMessage('Voucher updated successfully')
  @UseGuards(PermissionGuard)
  @Patch(':id')
  async updateVoucher(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVoucherDto,
  ) {
    return this.vouchersService.adminUpdateVoucher(id, dto);
  }

  @ApiOperation({
    summary: '[Admin] Xoá mã giảm giá',
    description:
      'Xoá hoàn toàn mã giảm giá khỏi hệ thống. Lưu ý: Không thể khôi phục sau khi xoá',
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    required: true,
    description: 'ID của mã giảm giá cần xoá',
    example: 5,
  })
  @ApiResponse({
    status: 200,
    description: 'Mã giảm giá đã được xoá',
    example: {
      statusCode: 200,
      message: 'Voucher deleted successfully',
      data: {
        message: 'Mã giảm giá đã bị xoá',
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Mã giảm giá không tìm thấy',
    example: {
      statusCode: 404,
      message: 'Voucher not found',
    },
  })
  @ResponseMessage('Voucher deleted successfully')
  @HttpCode(HttpStatus.OK)
  @UseGuards(PermissionGuard)
  @Delete(':id')
  async deleteVoucher(@Param('id', ParseIntPipe) id: number) {
    await this.vouchersService.adminDeleteVoucher(id);
    return { message: 'Mã giảm giá đã bị xoá' };
  }
}
