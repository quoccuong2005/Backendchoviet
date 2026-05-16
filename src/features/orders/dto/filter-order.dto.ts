import { IsEnum, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { PaginationDto } from '@/shared/dto/pagination.dto';
import * as appConstant from '@/shared/constants/app.constant';

export enum OrderSortField {
  CREATED_AT = 'created_at',
  TOTAL_AMOUNT = 'total_amount',
  ID = 'id',
}

export enum SortOrder {
  ASC = 'ASC',
  DESC = 'DESC',
}

export class FilterOrderDto extends PaginationDto {
  @ApiPropertyOptional({
    enum: appConstant.ORDER_STATUS,
    example: appConstant.ORDER_STATUS.PENDING_PAYMENT,
    description: 'Filter by order status',
  })
  @IsOptional()
  @IsString()
  status?: appConstant.OrderStatus;

  @ApiPropertyOptional({ example: 1, description: 'Filter by user ID' })
  @IsOptional()
  @Type(() => Number)
  user_id?: number;

  @ApiPropertyOptional({
    enum: OrderSortField,
    example: OrderSortField.CREATED_AT,
    description: 'Sort field',
  })
  @IsOptional()
  @IsEnum(OrderSortField)
  sort?: OrderSortField = OrderSortField.CREATED_AT;

  @ApiPropertyOptional({
    enum: SortOrder,
    example: SortOrder.DESC,
    description: 'Sort order (ASC/DESC)',
  })
  @IsOptional()
  @IsEnum(SortOrder)
  order?: SortOrder = SortOrder.DESC;
}
