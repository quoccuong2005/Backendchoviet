import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Ip,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { OrdersService } from './orders.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { CancelOrderDto } from './dto/cancel-order.dto';

@ApiTags('Orders')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(SessionAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @ApiOperation({ summary: 'Create a new order' })
  @ResponseMessage('Order created successfully')
  @HttpCode(HttpStatus.CREATED)
  @Post()
  createOrder(
    @CurrentUser() user: { id: number },
    @Body() dto: CreateOrderDto,
    @Ip() ip: string,
  ) {
    return this.ordersService.createOrder(user.id, dto, ip);
  }

  @ApiOperation({ summary: 'Get my orders' })
  @ResponseMessage('Orders retrieved successfully')
  @Get()
  getMyOrders(@CurrentUser() user: { id: number }) {
    return this.ordersService.getMyOrders(user.id);
  }

  @ApiOperation({ summary: 'Get order detail' })
  @ResponseMessage('Order retrieved successfully')
  @Get(':id')
  getOrderDetail(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
  ) {
    return this.ordersService.getOrderDetail(id, user.id);
  }

  @ApiOperation({ summary: 'Cancel order (only PENDING_PAYMENT)' })
  @ResponseMessage('Order cancelled successfully')
  @Post(':id/cancel')
  cancelOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
    @Body() dto: CancelOrderDto,
  ) {
    return this.ordersService.cancelByUser(id, user.id, dto);
  }

  @ApiOperation({ summary: 'Complete order (only DELIVERED)' })
  @ResponseMessage('Order completed successfully')
  @Post(':id/complete')
  completeOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: { id: number },
  ) {
    return this.ordersService.completeByUser(id, user.id);
  }
}
