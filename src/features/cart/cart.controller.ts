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
import {
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ResponseMessage } from '@/shared/decorators/customize';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartDto } from './dto/update-cart.dto';

@ApiTags('Cart')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID (user_xxx)',
  required: true,
})
@UseGuards(UserSessionAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  // GET /cart — Lấy giỏ hàng hiện tại
  @ApiOperation({ summary: 'Lấy giỏ hàng hiện tại của user đang đăng nhập' })
  @ResponseMessage('Cart retrieved successfully')
  @Get()
  getCart(@CurrentUser() user: { id: number }) {
    return this.cartService.getCart(user.id);
  }

  // POST /cart — Thêm / cộng dồn sản phẩm vào giỏ
  @ApiOperation({ summary: 'Thêm sản phẩm vào giỏ (số lượng cộng dồn)' })
  @ResponseMessage('Đã thêm vào giỏ hàng')
  @Post()
  addToCart(@CurrentUser() user: { id: number }, @Body() dto: AddToCartDto) {
    return this.cartService.addToCart(user.id, dto);
  }

  // PATCH /cart — Ghi đè số lượng một sản phẩm
  @ApiOperation({ summary: 'Cập nhật số lượng sản phẩm trong giỏ (ghi đè)' })
  @ResponseMessage('Đã cập nhật giỏ hàng')
  @Patch()
  updateCart(@CurrentUser() user: { id: number }, @Body() dto: UpdateCartDto) {
    return this.cartService.updateCartItem(user.id, dto);
  }

  // DELETE /cart/:productId — Xóa 1 sản phẩm khỏi giỏ
  @ApiOperation({ summary: 'Xóa một sản phẩm khỏi giỏ hàng' })
  @ApiParam({ name: 'productId', description: 'ID của Product (SKU)' })
  @ResponseMessage('Đã xóa sản phẩm khỏi giỏ hàng')
  @HttpCode(HttpStatus.OK)
  @Delete(':productId')
  removeItem(
    @CurrentUser() user: { id: number },
    @Param('productId', ParseIntPipe) productId: number,
  ) {
    return this.cartService.removeItem(user.id, productId);
  }

  // DELETE /cart — Xóa toàn bộ giỏ hàng
  @ApiOperation({ summary: 'Xóa toàn bộ giỏ hàng' })
  @ResponseMessage('Đã xóa toàn bộ giỏ hàng')
  @HttpCode(HttpStatus.OK)
  @Delete()
  clearCart(@CurrentUser() user: { id: number }) {
    return this.cartService.clearCart(user.id);
  }
}
