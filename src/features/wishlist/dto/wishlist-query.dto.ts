import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { PaginationDto } from '@/shared/dto/pagination.dto';

export type WishlistSortOption =
  | 'newest'
  | 'oldest'
  | 'price_asc'
  | 'price_desc';

export class WishlistQueryDto extends PaginationDto {
  @ApiPropertyOptional({
    enum: ['newest', 'oldest', 'price_asc', 'price_desc'],
    default: 'newest',
    description: 'Sắp xếp items',
  })
  @IsOptional()
  @IsEnum(['newest', 'oldest', 'price_asc', 'price_desc'])
  sort?: WishlistSortOption = 'newest';
}
