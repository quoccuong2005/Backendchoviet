import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@/shared/dto/pagination.dto';

export enum ProductSortField {
  TOTAL_SOLD = 'total_sold',
  VIEW_COUNT = 'view_count',
  CREATED_AT = 'created_at',
  ID = 'id',
}

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class FilterProductLineDto extends PaginationDto {
  @ApiPropertyOptional({ example: 1, description: 'Filter by category ID' })
  @IsOptional()
  @Type(() => Number)
  category_id?: number;

  @ApiPropertyOptional({
    example: 'Áo thun',
    description: 'Search by product name',
  })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({
    enum: ProductSortField,
    example: ProductSortField.TOTAL_SOLD,
    description: 'Sort field',
  })
  @IsOptional()
  @IsEnum(ProductSortField)
  sort?: ProductSortField = ProductSortField.ID;

  @ApiPropertyOptional({
    enum: SortOrder,
    example: SortOrder.DESC,
    description: 'Sort order (ASC/DESC)',
  })
  @IsOptional()
  @IsEnum(SortOrder)
  order?: SortOrder = SortOrder.DESC;
}
