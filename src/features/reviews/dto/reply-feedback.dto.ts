import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class ReplyFeedbackDto {
  @ApiProperty({ example: 'Cảm ơn bạn đã đánh giá!' })
  @IsString()
  @MaxLength(1000)
  content: string;
}
