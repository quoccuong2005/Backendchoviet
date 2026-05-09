import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsPositive } from 'class-validator';

export class AddToCartDto {
  @ApiProperty({
    example: 101,
    description: 'ID của sản phẩm (SKU) muốn thêm vào giỏ',
  })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({
    example: 2,
    description: 'Số lượng muốn thêm (cộng dồn vào giỏ)',
  })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  quantity: number;
}
