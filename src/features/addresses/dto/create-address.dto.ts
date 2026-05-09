import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAddressDto {
  @ApiProperty({ example: 'Nguyen Van A' })
  @IsString()
  @IsNotEmpty()
  recipient_name: string;

  @ApiProperty({ example: '0901234567' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiProperty({ example: 'Hà Nội' })
  @IsString()
  @IsNotEmpty()
  province: string;

  @ApiProperty({ example: 'Cầu Giấy' })
  @IsString()
  @IsNotEmpty()
  district: string;

  @ApiProperty({ example: 'Dịch Vọng' })
  @IsString()
  @IsNotEmpty()
  ward: string;

  @ApiProperty({ example: '144 Xuân Thủy' })
  @IsString()
  @IsNotEmpty()
  street: string;

  @ApiPropertyOptional({ example: false, default: false })
  @IsOptional()
  @IsBoolean()
  is_default?: boolean;
}
