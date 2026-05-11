import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { OrdersService } from './orders.service';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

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

  @ApiOperation({ summary: '[Admin] Get all orders' })
  @ResponseMessage('Orders retrieved successfully')
  @Get()
  getAllOrders() {
    return this.ordersService.findAll();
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
