import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsPositive } from 'class-validator';
import { Type } from 'class-transformer';

export class ToggleWishlistItemDto {
  @ApiPropertyOptional({
    example: 5,
    description: 'ID của Product. Bỏ trống sẽ thêm vào wishlist mặc định',
  })
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  product_id: number;

  @ApiPropertyOptional({
    example: 1,
    description:
      'ID của wishlist cụ thể. Nếu không truyền → dùng default wishlist',
  })
  @IsOptional()
  @IsInt()
  @IsPositive()
  @Type(() => Number)
  wishlist_id?: number;
}
