import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { HTTP_METHODS } from '@/shared/constants/http-methods.constant';
import { PaginationDto } from '@/shared/dto/pagination.dto';

export class FilterPermissionDto extends PaginationDto {
  @ApiPropertyOptional({ description: 'Search by name or api_path' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ enum: HTTP_METHODS })
  @IsOptional()
  @IsIn(HTTP_METHODS)
  method?: string;

  @ApiPropertyOptional({ example: 'COMPANIES' })
  @IsOptional()
  @IsString()
  module?: string;
}
