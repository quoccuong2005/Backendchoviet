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
import { CreateWishlistDto } from './dto/create-wishlist.dto';
import { RenameWishlistDto } from './dto/rename-wishlist.dto';
import { WishlistQueryDto } from './dto/wishlist-query.dto';

@ApiTags('Wishlist')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID (user_xxx)',
  required: true,
})
@UseGuards(UserSessionAuthGuard)
@Controller('wishlist')
export class WishlistsController {
  constructor(private readonly wishlistsService: WishlistsService) {}

  // ─── GET /wishlist ───────────────────────────────────────────────────────
  @ApiOperation({ summary: 'Lấy danh sách tất cả wishlist của user' })
  @ResponseMessage('Wishlists retrieved successfully')
  @Get()
  getMyWishlists(@CurrentUser() user: { id: number }) {
    return this.wishlistsService.getMyWishlists(user.id);
  }

  // ─── POST /wishlist ──────────────────────────────────────────────────────
  @ApiOperation({ summary: 'Tạo wishlist phụ mới' })
  @ResponseMessage('Đã tạo danh sách yêu thích mới')
  @Post()
  createWishlist(
    @CurrentUser() user: { id: number },
    @Body() dto: CreateWishlistDto,
  ) {
    return this.wishlistsService.createWishlist(user.id, dto);
  }

  // ─── PATCH /wishlist/:id/name ────────────────────────────────────────────
  @ApiOperation({ summary: 'Đổi tên wishlist' })
  @ApiParam({ name: 'id', description: 'Wishlist ID' })
  @ResponseMessage('Đã đổi tên danh sách')
  @Patch(':id/name')
  renameWishlist(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: RenameWishlistDto,
  ) {
    return this.wishlistsService.renameWishlist(user.id, id, dto);
  }

  // ─── DELETE /wishlist/:id ────────────────────────────────────────────────
  @ApiOperation({ summary: 'Xóa wishlist (không thể xóa danh sách mặc định)' })
  @ApiParam({ name: 'id', description: 'Wishlist ID' })
  @ResponseMessage('Đã xóa danh sách')
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  deleteWishlist(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.wishlistsService.deleteWishlist(user.id, id);
  }

  // ─── GET /wishlist/:id/items ─────────────────────────────────────────────
  @ApiOperation({
    summary: 'Lấy items của một wishlist (có phân trang + sort)',
  })
  @ApiParam({ name: 'id', description: 'Wishlist ID' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'sort',
    required: false,
    enum: ['newest', 'oldest', 'price_asc', 'price_desc'],
  })
  @ResponseMessage('Wishlist items retrieved successfully')
  @Get(':id/items')
  getWishlistItems(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
    @Query() query: WishlistQueryDto,
  ) {
    return this.wishlistsService.getWishlistItems(user.id, id, query);
  }

  // ─── POST /wishlist/:id/share ────────────────────────────────────────────
  @ApiOperation({ summary: 'Tạo link chia sẻ công khai cho wishlist' })
  @ApiParam({ name: 'id', description: 'Wishlist ID' })
  @ResponseMessage('Đã tạo link chia sẻ')
  @Post(':id/share')
  generateShareLink(
    @CurrentUser() user: { id: number },
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.wishlistsService.generateShareLink(user.id, id);
  }
}
