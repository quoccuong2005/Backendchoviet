import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SessionAuthGuard } from '@/shared/guards/session-auth.guard';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { ResponseMessage } from '@/shared/decorators/customize';
import { ReviewsService } from './reviews.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { FilterFeedbackDto } from './dto/filter-feedback.dto';

@ApiTags('Reviews')
@Controller('reviews')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @ApiOperation({ summary: 'Public: Lấy danh sách feedback theo product line' })
  @ResponseMessage('Feedbacks retrieved successfully')
  @Get('product-line/:productLineId')
  getByProductLine(
    @Param('productLineId', ParseIntPipe) productLineId: number,
    @Query() filters: FilterFeedbackDto,
  ) {
    return this.reviewsService.getFeedbacksByProductLine(
      productLineId,
      filters,
    );
  }

  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'User: Tạo feedback cho 1 order item đã giao' })
  @ResponseMessage('Feedback created successfully')
  @HttpCode(HttpStatus.CREATED)
  @Post()
  createFeedback(
    @CurrentUser() user: { id: number },
    @Body() dto: CreateFeedbackDto,
  ) {
    return this.reviewsService.createFeedback(user.id, dto);
  }

  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'User: Danh sách feedback của tôi' })
  @ResponseMessage('My feedbacks retrieved successfully')
  @Get('me')
  getMine(@CurrentUser() user: { id: number }) {
    return this.reviewsService.getMyFeedbacks(user.id);
  }

  @ApiHeader({
    name: 'x-auth-signature',
    description: 'Session ID',
    required: true,
  })
  @UseGuards(SessionAuthGuard)
  @ApiOperation({ summary: 'User: Kiểm tra order_item đã review chưa' })
  @ResponseMessage('Check completed')
  @Get('order-item/:orderItemId')
  checkByOrderItem(
    @CurrentUser() user: { id: number },
    @Param('orderItemId', ParseIntPipe) orderItemId: number,
  ) {
    return this.reviewsService.checkFeedbackByOrderItem(user.id, orderItemId);
  }
}
