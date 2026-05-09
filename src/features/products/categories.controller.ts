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
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '@/shared/decorators/customize';
import { Public } from '@/shared/decorators/public.decorator';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { PaginationDto } from '@/shared/dto/pagination.dto';
import { buildPaginationResponse } from '@/shared/utils/pagination.util';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';

@ApiTags('Categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @ApiOperation({ summary: 'Get all categories' })
  @ResponseMessage('Categories retrieved successfully')
  @Public()
  @Get()
  async findAll(@Query() pagination: PaginationDto) {
    const result = await this.categoriesService.findAll(undefined, {
      skip: pagination.skip,
      take: pagination.limit ?? 10,
      order: { id: 'ASC' },
    });

    return buildPaginationResponse(pagination, result);
  }

  @ApiOperation({ summary: 'Get category by ID' })
  @ResponseMessage('Category retrieved successfully')
  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.getCategory(id);
  }

  // ─────────────────────────────────────────────────────────────
  // ADMIN ROUTES — Yêu cầu session hợp lệ (Admin only)
  // ─────────────────────────────────────────────────────────────

  @ApiOperation({ summary: 'Create new category (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Category created successfully')
  @UseGuards(AdminSessionAuthGuard)
  @Post()
  create(@Body() dto: CreateCategoryDto) {
    return this.categoriesService.createCategory(dto);
  }

  @ApiOperation({ summary: 'Update category (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Category updated successfully')
  @UseGuards(AdminSessionAuthGuard)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoriesService.updateCategory(id, dto);
  }

  @ApiOperation({ summary: 'Delete category (Admin)' })
  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @ResponseMessage('Category deleted successfully')
  @UseGuards(AdminSessionAuthGuard)
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.categoriesService.deleteCategory(id);
  }
}
