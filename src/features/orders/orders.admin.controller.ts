import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { OrdersService } from './orders.service';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { FilterOrderDto } from './dto/filter-order.dto';
import { buildPaginationResponse } from '@/shared/utils/pagination.util';

@ApiTags('Admin / Orders')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Admin Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard, PermissionGuard)
@Controller('admin/orders')
export class OrdersAdminController {
  constructor(private readonly ordersService: OrdersService) {}

  @ApiOperation({ summary: '[Admin] Get all orders with filter & pagination' })
  @ResponseMessage('Orders retrieved successfully')
  @Get()
  async getAllOrders(@Query() filters: FilterOrderDto) {
    const { data, total } =
      await this.ordersService.getListWithFilters(filters);
    return buildPaginationResponse(filters, { items: data, count: total });
  }

  @ApiOperation({ summary: '[Admin] Get order detail with items' })
  @ResponseMessage('Order retrieved successfully')
  @Get(':id')
  getOrderDetail(@Param('id', ParseIntPipe) id: number) {
    return this.ordersService.findOneByIdWithItems(id);
  }

  @ApiOperation({ summary: '[Admin] Update order status' })
  @ResponseMessage('Order status updated successfully')
  @Patch(':id/status')
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatusByAdmin(id, dto);
  }
}
