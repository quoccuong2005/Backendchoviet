import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ORDER_STATUS } from '@/shared/constants/app.constant';

export class UpdateOrderStatusDto {
  @IsIn(Object.values(ORDER_STATUS))
  status: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  cancel_reason?: string;
}
