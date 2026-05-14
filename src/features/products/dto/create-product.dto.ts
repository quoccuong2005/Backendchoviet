import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateProductDto {
  @ApiProperty({ example: 'Tên sản phẩm' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    example:
      'https://res.cloudinary.com/example/image/upload/v1/ecommerce/product.png',
  })
  @IsOptional()
  @IsString()
  image_url?: string;

  @ApiProperty({ example: 'SKU-IP15-128-BLACK' })
  @IsString()
  @IsNotEmpty()
  sku: string;

  @ApiProperty({ example: 19990000 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  price: number;

  @ApiPropertyOptional({ example: 10 })
  @Type(() => Number)
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({ example: 24990000, description: 'Giá gốc (MSRP) dùng để tính % giảm giá' })
  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  default_price?: number;

  @ApiPropertyOptional({ example: 19990000, description: 'Giá hiển thị / giá bán thực tế' })
  @Type(() => Number)
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  display_price?: number;
}
