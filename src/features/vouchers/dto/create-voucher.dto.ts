import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { VOUCHER_SCOPE, VOUCHER_TYPE } from '@/shared/constants/app.constant';

export class CreateVoucherDto {
  @IsString()
  @Length(1, 50)
  code: string;

  @IsString()
  @Length(1, 255)
  name: string;

  @IsIn(Object.values(VOUCHER_TYPE))
  type: string;

  @IsIn(Object.values(VOUCHER_SCOPE))
  scope: string;

  // Bắt buộc khi scope = 'category'
  @IsOptional()
  @IsInt()
  @Min(1)
  category_id?: number;

  @IsNumber()
  @IsPositive()
  discount_value: number;

  @IsNumber()
  @Min(0)
  min_order_amount: number;

  // Trần giảm tối đa — optional, chỉ có nghĩa khi type = 'percent'
  @IsOptional()
  @IsNumber()
  @IsPositive()
  max_discount_amount?: number;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsDateString()
  start_date: string;

  @IsDateString()
  end_date: string;
}
