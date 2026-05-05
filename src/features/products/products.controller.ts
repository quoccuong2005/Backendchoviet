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
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';

@ApiTags('Products (SKU/Variants)')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard)
@Controller('admin/products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  // POST /admin/products/:id/variants — Thêm SKU mới cho ProductLine
  @ApiOperation({
    summary: 'Add a new SKU (variant) to a product line (Admin)',
  })
  @ResponseMessage('Product variant created successfully')
  @Post(':productLineId/variants')
  create(
    @Param('productLineId', ParseIntPipe) productLineId: number,
    @Body() dto: CreateProductDto,
  ) {
    return this.productsService.createProduct(productLineId, dto);
  }

  // GET /admin/products/variants/:id — Xem chi tiết một SKU
  @ApiOperation({ summary: 'Get product SKU detail (Admin)' })
  @ResponseMessage('Product variant retrieved successfully')
  @Get('variants/:id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.getProduct(id);
  }

  // PATCH /admin/products/variants/:id — Cập nhật SKU / stock / price
  @ApiOperation({ summary: 'Update SKU / stock / price (Admin)' })
  @ResponseMessage('Product variant updated successfully')
  @Patch('variants/:id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto) {
    return this.productsService.updateProduct(id, dto);
  }

  // DELETE /admin/products/variants/:id — Xóa mềm một SKU
  @ApiOperation({ summary: 'Delete product SKU (Admin)' })
  @ResponseMessage('Product variant deleted successfully')
  @HttpCode(HttpStatus.OK)
  @Delete('variants/:id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.deleteProduct(id);
  }
}
