import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { ResponseMessage } from '@/shared/decorators/customize';
import { buildPaginationResponse } from '@/shared/utils/pagination.util';
import { ContentsService } from './contents.service';
import { CreateContentDto } from './dto/create-content.dto';
import { UpdateContentDto } from './dto/update-content.dto';
import { FilterContentDto } from './dto/filter-content.dto';

@ApiTags('Admin / Content')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Admin Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard, PermissionGuard)
@Controller('admin/content')
export class ContentsAdminController {
  constructor(private readonly contentsService: ContentsService) {}

  @ApiOperation({ summary: '[Admin] Create content' })
  @ResponseMessage('Content created successfully')
  @HttpCode(HttpStatus.CREATED)
  @Post()
  create(@Body() dto: CreateContentDto) {
    return this.contentsService.createContent(dto);
  }

  @ApiOperation({ summary: '[Admin] Get all contents with filters' })
  @ResponseMessage('Contents retrieved successfully')
  @Get()
  async findAll(@Query() filters: FilterContentDto) {
    const { data, total } = await this.contentsService.getAdminList(filters);
    return buildPaginationResponse(filters, { items: data, count: total });
  }

  @ApiOperation({ summary: '[Admin] Get content detail by id' })
  @ResponseMessage('Content retrieved successfully')
  @Get(':id')
  findOne(@Param('id') id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid content id');
    }
    return this.contentsService.getAdminDetail(id);
  }

  @ApiOperation({ summary: '[Admin] Update content' })
  @ResponseMessage('Content updated successfully')
  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateContentDto,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid content id');
    }
    return this.contentsService.updateContent(id, dto);
  }

  @ApiOperation({ summary: '[Admin] Delete content (soft)' })
  @ResponseMessage('Content deleted successfully')
  @HttpCode(HttpStatus.OK)
  @Delete(':id')
  remove(@Param('id') id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid content id');
    }
    return this.contentsService.deleteContent(id);
  }
}
