import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PAYMENT_METHOD } from '@/shared/constants/app.constant';
import { OrderItemDto } from './order-item.dto';

export class CreateOrderDto {
  @IsArray()
  @IsNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];

  @IsInt()
  @Min(1)
  address_id: number;

  @IsIn(Object.values(PAYMENT_METHOD))
  payment_method: string;

  // Voucher ID từ kho của user — optional, BE tự tính lại discount
  @IsOptional()
  @IsInt()
  @Min(1)
  voucher_id?: number;
}
