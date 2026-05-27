import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { PAGINATION } from '@/shared/constants/app.constant';

export class FindAllFeedbackDto {
  @ApiPropertyOptional({ default: PAGINATION.DEFAULT_PAGE })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = PAGINATION.DEFAULT_PAGE;

  @ApiPropertyOptional({
    default: PAGINATION.DEFAULT_LIMIT,
    maximum: PAGINATION.MAX_LIMIT,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(PAGINATION.MAX_LIMIT)
  limit: number = PAGINATION.DEFAULT_LIMIT;

  @ApiPropertyOptional({ minimum: 1, maximum: 5, description: 'Lọc số sao' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rate?: number;

  @ApiPropertyOptional({ description: 'Lọc theo product_line_id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  product_line_id?: number;

  @ApiPropertyOptional({ description: 'Lọc theo user_id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  user_id?: number;

  @ApiPropertyOptional({
    description: 'true = chỉ feedback chưa có reply, false = đã có reply',
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return undefined;
  })
  @IsBoolean()
  unreplied?: boolean;

  @ApiPropertyOptional({ description: 'Tìm trong headline/content' })
  @IsOptional()
  @IsString()
  q?: string;
}
