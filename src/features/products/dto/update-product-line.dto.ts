import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Min,
} from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class UpdateProductLineDto {
  @ApiPropertyOptional({ example: 1 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @IsPositive()
  category_id?: number;

  @ApiPropertyOptional({ example: 'iPhone 15' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ example: 'Flagship iPhone lineup' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    example: 19990000,
    description: 'Giá hiển thị / giá bán đầu dòng',
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  display_price?: number;

  @ApiPropertyOptional({
    example: 24990000,
    description: 'Giá gốc (MSRP) dùng để tính % giảm giá',
  })
  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  default_price?: number;

  @ApiPropertyOptional({
    example: false,
    description: 'Đánh dấu dòng sản phẩm nổi bật',
  })
  @IsOptional()
  @IsBoolean()
  is_featured?: boolean;
}
