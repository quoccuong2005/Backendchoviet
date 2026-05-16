import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateFeedbackDto {
  @ApiProperty({ example: 12, description: 'ID của OrderItem cần đánh giá' })
  @IsInt()
  order_item_id: number;

  @ApiProperty({ example: 5, minimum: 1, maximum: 5 })
  @IsInt()
  @Min(1)
  @Max(5)
  rate: number;

  @ApiProperty({ required: false, example: 'Sản phẩm tuyệt vời' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  headline?: string;

  @ApiProperty({ required: false, example: 'Dùng rất ok, giao hàng nhanh.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  content?: string;
}
