import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@/shared/dto/pagination.dto';
import { ContentStatus } from '../types/content-status.enum';

export enum ContentSortField {
  CREATED_AT = 'created_at',
  PUBLISHED_AT = 'published_at',
  ID = 'id',
}

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class FilterContentDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search by title or summary' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ enum: ContentStatus, description: 'Filter by status' })
  @IsOptional()
  @IsEnum(ContentStatus)
  status?: ContentStatus;

  @ApiPropertyOptional({ description: 'Filter featured content' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === 1 || value === '1') return true;
    if (value === 'false' || value === 0 || value === '0') return false;
    return value;
  })
  @IsBoolean()
  is_featured?: boolean;

  @ApiPropertyOptional({ enum: ContentSortField, description: 'Sort field' })
  @IsOptional()
  @IsEnum(ContentSortField)
  sort?: ContentSortField;

  @ApiPropertyOptional({ enum: SortOrder, description: 'Sort order' })
  @IsOptional()
  @IsEnum(SortOrder)
  order?: SortOrder;
}
