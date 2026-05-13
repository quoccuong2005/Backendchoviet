import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class RenameWishlistDto {
  @ApiProperty({ example: 'Tên mới', description: 'Tên mới cho danh sách' })
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  name: string;
}
