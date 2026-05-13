import { IsArray, IsInt, IsNumber, Min } from 'class-validator';

export class ApplyVoucherDto {
  // ID voucher từ kho của user
  @IsInt()
  @Min(1)
  voucher_id: number;

  // Tổng giá trị sản phẩm trong đơn (chưa tính ship, chưa tính giảm)
  @IsNumber()
  @Min(0)
  subtotal: number;

  // Danh sách category_id của sản phẩm trong đơn — dùng để check scope=category
  @IsArray()
  @IsInt({ each: true })
  category_ids: number[];
}
