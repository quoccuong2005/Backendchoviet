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
import { ApiHeader, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '@/shared/decorators/customize';
import { Public } from '@/shared/decorators/public.decorator';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { buildPaginationResponse } from '@/shared/utils/pagination.util';
import { ProductLinesService } from './product-lines.service';
import { CreateProductLineDto } from './dto/create-product-line.dto';
import { UpdateProductLineDto } from './dto/update-product-line.dto';
import { FilterProductLineDto } from './dto/filter-product-line.dto';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';

@ApiTags('Product Lines')
@Controller('products')
export class ProductLinesController {
  constructor(private readonly productLinesService: ProductLinesService) {}

  // ─────────────────────────────────────────────────────────────
  // PUBLIC ROUTES — Không cần xác thực
  // ─────────────────────────────────────────────────────────────

  // GET /products?page=1&limit=20&sort=total_sold&order=desc
  @ApiOperation({
    summary: 'Get list of product lines with filter & pagination',
  })
  @ApiQuery({
    name: 'category_id',
    required: false,
    type: Number,
    description: 'Filter by category',
  })
  @ApiQuery({
    name: 'sort',
    required: false,
    example: 'total_sold',
    description: 'Sort field',
  })
  @ApiQuery({ name: 'order', required: false, enum: ['asc', 'desc'] })
  @ApiQuery({
    name: 'is_featured',
    required: false,
    type: Boolean,
    description: 'Filter featured product lines only',
  })
  @ResponseMessage('Product lines retrieved successfully')
  @Public()
  @Get()
  async findAll(@Query() filters: FilterProductLineDto) {
    const { data, total } =
      await this.productLinesService.getListWithFilters(filters);

    return buildPaginationResponse(filters, { items: data, count: total });
  }

  @ApiOperation({ summary: 'Get product line detail with variants and images' })
  @ResponseMessage('Product line retrieved successfully')
  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productLinesService.getProductLineDetail(id);
  }

  // ─────────────────────────────────────────────────────────────
  // ADMIN ROUTES — Yêu cầu session hợp lệ (Admin only)
  // ─────────────────────────────────────────────────────────────

  @ApiOperation({ summary: 'Create new product line (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Product line created successfully')
  @UseGuards(AdminSessionAuthGuard)
  @Post('admin')
  create(@Body() dto: CreateProductLineDto) {
    return this.productLinesService.createProductLine(dto);
  }

  @ApiOperation({ summary: 'Update product line (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Product line updated successfully')
  @UseGuards(AdminSessionAuthGuard)
  @Patch('admin/:id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductLineDto,
  ) {
    return this.productLinesService.updateProductLine(id, dto);
  }

  @ApiOperation({ summary: 'Delete product line (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Product line deleted successfully')
  @UseGuards(AdminSessionAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Delete('admin/:id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productLinesService.deleteProductLine(id);
  }
}
