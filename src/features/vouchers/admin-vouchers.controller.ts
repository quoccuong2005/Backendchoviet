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
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { VouchersService } from './vouchers.service';
import { CreateVoucherDto } from './dto/create-voucher.dto';
import { UpdateVoucherDto } from './dto/update-voucher.dto';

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

  @ApiOperation({ summary: '[Admin] Get all vouchers' })
  @ResponseMessage('Vouchers retrieved successfully')
  @Get()
  async getAllVouchers() {
    return this.vouchersService.adminGetVouchers();
  }

  @ApiOperation({ summary: '[Admin] Create new voucher' })
  @ResponseMessage('Voucher created successfully')
  @HttpCode(HttpStatus.CREATED)
  @UseGuards(PermissionGuard)
  @Post()
  async createVoucher(@Body() dto: CreateVoucherDto) {
    return this.vouchersService.adminCreateVoucher(dto);
  }

  @ApiOperation({ summary: '[Admin] Update voucher' })
  @ResponseMessage('Voucher updated successfully')
  @UseGuards(PermissionGuard)
  @Patch(':id')
  async updateVoucher(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVoucherDto,
  ) {
    return this.vouchersService.adminUpdateVoucher(id, dto);
  }

  @ApiOperation({ summary: '[Admin] Delete voucher' })
  @ResponseMessage('Voucher deleted successfully')
  @HttpCode(HttpStatus.OK)
  @UseGuards(PermissionGuard)
  @Delete(':id')
  async deleteVoucher(@Param('id', ParseIntPipe) id: number) {
    await this.vouchersService.adminDeleteVoucher(id);
    return { message: 'Mã giảm giá đã bị xoá' };
  }
}
