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
import { ResponseMessage } from '@/shared/decorators/customize';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { Public } from '@/shared/decorators/public.decorator';
import { ProductImagesService } from './product-images.service';
import { CreateProductImageDto } from './dto/create-product-image.dto';
import { UpdateProductImageDto } from './dto/update-product-image.dto';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';

@ApiTags('Product Images')
@Controller('product-images')
export class ProductImagesController {
  constructor(private readonly productImagesService: ProductImagesService) {}

  // ─────────────────────────────────────────────────────────────
  // PUBLIC ROUTES
  // ─────────────────────────────────────────────────────────────

  // GET /product-images/by-product-line/:productLineId — Lấy tất cả ảnh của một ProductLine
  @ApiOperation({ summary: 'Get all images of a product line' })
  @ResponseMessage('Product images retrieved successfully')
  @Public()
  @Get('by-product-line/:productLineId')
  findByProductLine(
    @Param('productLineId', ParseIntPipe) productLineId: number,
  ) {
    return this.productImagesService.getImagesByProductLine(productLineId);
  }

  // GET /product-images/:id — Lấy chi tiết một ảnh
  @ApiOperation({ summary: 'Get product image by ID' })
  @ResponseMessage('Product image retrieved successfully')
  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productImagesService.getImage(id);
  }

  // ─────────────────────────────────────────────────────────────
  // ADMIN ROUTES — Yêu cầu session hợp lệ
  // ─────────────────────────────────────────────────────────────

  // POST /product-images — Upload ảnh mới cho ProductLine
  @ApiOperation({ summary: 'Add image to product line (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Product image added successfully')
  @UseGuards(AdminSessionAuthGuard)
  @Post()
  create(@Body() dto: CreateProductImageDto) {
    return this.productImagesService.createImage(dto);
  }

  // PATCH /product-images/:id — Cập nhật url / sort_order
  @ApiOperation({ summary: 'Update product image (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Product image updated successfully')
  @UseGuards(AdminSessionAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductImageDto,
  ) {
    return this.productImagesService.updateImage(id, dto);
  }

  // DELETE /product-images/:id — Xóa mềm một ảnh
  @ApiOperation({ summary: 'Delete product image (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Product image deleted successfully')
  @UseGuards(AdminSessionAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productImagesService.deleteImage(id);
  }
}
