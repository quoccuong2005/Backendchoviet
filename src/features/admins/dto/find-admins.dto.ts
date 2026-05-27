import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';
import { PaginationDto } from '@/shared/dto/pagination.dto';

export class FindAdminsDto extends PaginationDto {
  @ApiPropertyOptional({ example: 1, description: 'Lọc admin theo role_id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  role_id?: number;

  @ApiPropertyOptional({ example: 'john', description: 'Tìm theo name/username/email' })
  @IsOptional()
  @IsString()
  q?: string;
}
