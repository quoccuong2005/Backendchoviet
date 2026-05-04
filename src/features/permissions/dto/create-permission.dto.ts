import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { HTTP_METHODS } from '@/shared/constants/http-methods.constant';

export class CreatePermissionDto {
  @ApiProperty({ example: 'Lấy danh sách công ty' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ example: '/api/v1/companies' })
  @IsString()
  @IsNotEmpty()
  api_path: string;

  @ApiPropertyOptional({ example: 'GET', enum: HTTP_METHODS })
  @IsOptional()
  @IsString()
  @IsIn(HTTP_METHODS)
  method?: string;

  @ApiPropertyOptional({ example: 'COMPANIES' })
  @IsOptional()
  @IsString()
  module?: string;

  @ApiPropertyOptional({ example: 'Cho phép xem danh sách tất cả công ty' })
  @IsOptional()
  @IsString()
  description?: string;
}
