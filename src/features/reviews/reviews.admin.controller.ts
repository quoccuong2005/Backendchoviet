import {
  BadRequestException,
  Body,
  Controller,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { ReviewsService } from './reviews.service';
import { ReplyFeedbackDto } from './dto/reply-feedback.dto';

@ApiTags('Admin / Reviews')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Admin Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard)
@Controller('admin/reviews')
export class ReviewsAdminController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiOperation({ summary: '[Admin] Trả lời feedback' })
  @ResponseMessage('Reply added successfully')
  @Post(':id/reply')
  reply(
    @Param('id') id: string,
    @CurrentUser() admin: { id: number },
    @Body() dto: ReplyFeedbackDto,
  ) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid feedback id');
    }
    return this.reviewsService.replyFeedback(id, admin.id, dto);
  }
}
