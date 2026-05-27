import { ApiProperty } from '@nestjs/swagger';
import { IsDefined, IsInt, Min, ValidateIf } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateAdminRoleDto {
  @ApiProperty({
    example: 1,
    nullable: true,
    description: 'ID role muốn gán cho admin. Truyền null để gỡ role hiện tại.',
  })
  @IsDefined({ message: 'role_id is required (use null to remove)' })
  @ValidateIf((_, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  role_id!: number | null;
}
