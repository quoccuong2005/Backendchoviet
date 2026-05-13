import {
  Body,
  Controller,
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
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { ResponseMessage } from '@/shared/decorators/customize';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { UserSessionAuthGuard } from '@/shared/guards/user-session-auth.guard';
import { WishlistsService } from './wishlists.service';
import { ToggleWishlistItemDto } from './dto/toggle-wishlist-item.dto';
import { UpdateWishlistItemNoteDto } from './dto/update-wishlist-item-note.dto';
import { WishlistQueryDto } from './dto/wishlist-query.dto';

// ── Public sub-controller cho trang chia sẻ (không cần auth) ─────────────────
@ApiTags('Wishlist Public')
@Controller('wishlist/public')
export class WishlistPublicController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  /**
   * GET /wishlist/public/:token
   * Xem wishlist được chia sẻ — không yêu cầu đăng nhập.
   */
  @ApiOperation({ summary: 'Xem trang wishlist chia sẻ công khai (read-only)' })
  @ApiParam({ name: 'token', description: 'Share token' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: ['newest', 'oldest', 'price_asc', 'price_desc'],
  })
  @ResponseMessage('Public wishlist retrieved successfully')
  @Get(':token')
  getPublicWishlist(
    @Param('token') token: string,
    @Query() query: WishlistQueryDto,
  ) {
    return this.wishlistsService.getPublicWishlist(token, query);
  }
}

// ── Authenticated items controller ────────────────────────────────────────────
@ApiTags('Wishlist Items')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID (user_xxx)',
  required: true,
})
@UseGuards(UserSessionAuthGuard)
@Controller('wishlist/items')
export class WishlistItemsController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  // ─── POST /wishlist/items/toggle ─────────────────────────────────────────
  @ApiOperation({
    summary:
      'Toggle item vào/ra wishlist (tim). Thêm nếu chưa có, xóa nếu đã có.',
  })
  @ResponseMessage('Đã cập nhật danh sách yêu thích')
  @HttpCode(HttpStatus.OK)
  @Post('toggle')
  toggleWishlistItem(
    @CurrentUser() user: { id: number },
    @Body() dto: ToggleWishlistItemDto,
  ) {
    return this.wishlistsService.toggleWishlistItem(user.id, dto);
  }

  // ─── POST /wishlist/items/:id/move-to-cart ────────────────────────────────
  @ApiOperation({ summary: 'Chuyển item từ wishlist sang giỏ hàng' })
  @ApiParam({ name: 'id', description: 'WishlistItem ID' })
  @ResponseMessage('Đã chuyển sang giỏ hàng')
  @HttpCode(HttpStatus.OK)
  @Post(':id/move-to-cart')
  moveToCart(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.wishlistsService.moveToCart(user.id, id);
  }

  // ─── PATCH /wishlist/items/:id/note ──────────────────────────────────────
  @ApiOperation({ summary: 'Cập nhật ghi chú cho item trong wishlist' })
  @ApiParam({ name: 'id', description: 'WishlistItem ID' })
  @ResponseMessage('Đã cập nhật ghi chú')
  @Patch(':id/note')
  updateItemNote(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateWishlistItemNoteDto,
  ) {
    return this.wishlistsService.updateItemNote(user.id, id, dto);
  }

  // ─── PATCH /wishlist/items/:id/price-alert ───────────────────────────────
  @ApiOperation({ summary: 'Bật/tắt thông báo giảm giá cho item' })
  @ApiParam({ name: 'id', description: 'WishlistItem ID' })
  @ResponseMessage('Đã cập nhật thông báo giảm giá')
  @Patch(':id/price-alert')
  togglePriceAlert(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.wishlistsService.togglePriceAlert(user.id, id);
  }

  // ─── PATCH /wishlist/items/:id/stock-alert ───────────────────────────────
  @ApiOperation({ summary: 'Bật/tắt thông báo có hàng lại cho item' })
  @ApiParam({ name: 'id', description: 'WishlistItem ID' })
  @ResponseMessage('Đã cập nhật thông báo có hàng lại')
  @Patch(':id/stock-alert')
  toggleStockAlert(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.wishlistsService.toggleStockAlert(user.id, id);
  }
}
