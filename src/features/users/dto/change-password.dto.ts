import { IsString, MinLength } from 'class-validator';

// class-validator decorators: từ thư viện class-validator
// - @IsString(): validate field phải là string
// - @MinLength(6): validate độ dài tối thiểu 6 ký tự
// GlobalValidationPipe sẽ tự động check tất cả DTO khi request đến, throw 400 nếu vi phạm
export class ChangePasswordDto {
  @IsString()
  current_password: string;

  @IsString()
  @MinLength(6)
  new_password: string;
}
