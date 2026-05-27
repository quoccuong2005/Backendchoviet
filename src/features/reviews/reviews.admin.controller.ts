import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Types } from 'mongoose';
import { AdminSessionAuthGuard } from '@/shared/guards/admin-session-auth.guard';
import { PermissionGuard } from '@/shared/guards/permission.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { ReviewsService } from './reviews.service';
import { ReplyFeedbackDto } from './dto/reply-feedback.dto';
import { FindAllFeedbackDto } from './dto/find-all-feedback.dto';

@ApiTags('Admin / Reviews')
@ApiHeader({
  name: 'x-auth-signature',
  description: 'Admin Session ID',
  required: true,
})
@UseGuards(AdminSessionAuthGuard, PermissionGuard)
@Controller('admin/reviews')
export class ReviewsAdminController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiOperation({
    summary: '[Admin] Lấy danh sách toàn bộ feedback (paginate + filter)',
  })
  @ResponseMessage('Feedbacks retrieved successfully')
  @Get()
  findAll(@Query() query: FindAllFeedbackDto) {
    return this.reviewsService.getAllFeedbacksForAdmin(query);
  }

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
