import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '@/shared/decorators/public.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { buildPaginationResponse } from '@/shared/utils/pagination.util';
import { ContentsService } from './contents.service';
import { FilterContentDto } from './dto/filter-content.dto';

@ApiTags('Content')
@Controller('content')
export class ContentsController {
  constructor(private readonly contentsService: ContentsService) {}

  @ApiOperation({ summary: 'Public: Get published content list' })
  @ResponseMessage('Contents retrieved successfully')
  @Public()
  @Get()
  async findAll(@Query() filters: FilterContentDto) {
    const { data, total } = await this.contentsService.getPublicList(filters);
    return buildPaginationResponse(filters, { items: data, count: total });
  }

  @ApiOperation({ summary: 'Public: Get content detail by slug' })
  @ResponseMessage('Content retrieved successfully')
  @Public()
  @Get(':slug')
  findOne(@Param('slug') slug: string) {
    return this.contentsService.getPublicDetail(slug);
  }
}
