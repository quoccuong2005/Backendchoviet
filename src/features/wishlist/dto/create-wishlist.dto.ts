import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class CreateWishlistDto {
  @ApiProperty({
    example: 'Wishlist mùa hè',
    description: 'Tên danh sách yêu thích',
  })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;
}
