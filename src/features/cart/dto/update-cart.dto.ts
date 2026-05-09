import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, Min } from 'class-validator';

export class UpdateCartDto {
  @ApiProperty({
    example: 101,
    description: 'ID của sản phẩm (SKU) cần cập nhật',
  })
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  product_id: number;

  @ApiProperty({ example: 3, description: 'Số lượng mới (ghi đè hoàn toàn)' })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;
}
