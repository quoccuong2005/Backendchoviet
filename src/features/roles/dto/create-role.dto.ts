import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateRoleDto {
  @ApiProperty({ example: 'MANAGER' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: 'Quản lý cửa hàng' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiPropertyOptional({
    example: 1,
    description: '1 = active, 0 = inactive',
    enum: [0, 1],
  })
  @IsOptional()
  @IsIn([0, 1])
  is_active?: 0 | 1;
}
