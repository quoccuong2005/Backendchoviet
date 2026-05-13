import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateWishlistItemNoteDto {
  @ApiPropertyOptional({
    example: 'Mua vào dịp sale 11/11',
    description: 'Ghi chú cá nhân (null để xoá ghi chú)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}
