import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

// @ApiProperty: từ @nestjs/swagger — thêm mô tả field vào Swagger docs (example, description)
// @IsString() / @IsNotEmpty(): từ class-validator — GlobalValidationPipe sẽ check tự động
export class LoginDto {
  @ApiProperty({
    example: 'user@example.com',
    description: 'Email or username',
  })
  @IsString()
  @IsNotEmpty()
  identifier: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
