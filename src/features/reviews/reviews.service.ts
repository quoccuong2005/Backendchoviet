import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ORDER_STATUS } from '@/shared/constants/app.constant';
import { OrderItem } from '@/features/orders/entities/order-item.entity';
import { ProductLinesService } from '@/features/products/product-lines.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { FilterFeedbackDto } from './dto/filter-feedback.dto';
import { ReplyFeedbackDto } from './dto/reply-feedback.dto';
import type { ReviewsRepositoryInterface } from './interfaces/reviews.repository.interface';

@Injectable()
export class ReviewsService {
  constructor(
    @Inject('ReviewsRepositoryInterface')
    private readonly reviewsRepository: ReviewsRepositoryInterface,
    @InjectRepository(OrderItem)
    private readonly orderItemsRepo: Repository<OrderItem>,
    private readonly productLinesService: ProductLinesService,
  ) {}

  /**
   * User tạo feedback cho 1 order_item của mình.
   * Điều kiện: order phải DELIVERED hoặc COMPLETED; chưa từng feedback order_item này.
   */
  async createFeedback(userId: number, dto: CreateFeedbackDto) {
    const orderItem = await this.orderItemsRepo.findOne({
      where: { id: dto.order_item_id, is_deleted: 0 },
      relations: ['order', 'product'],
    });

    if (!orderItem || !orderItem.order) {
      throw new NotFoundException(`OrderItem #${dto.order_item_id} not found`);
    }
    if (orderItem.order.user_id !== userId) {
      throw new ForbiddenException('Bạn không thể đánh giá đơn hàng của người khác');
    }
    const allowed: string[] = [ORDER_STATUS.DELIVERED, ORDER_STATUS.COMPLETED];
    if (!allowed.includes(orderItem.order.status)) {
      throw new BadRequestException(
        'Chỉ đơn hàng đã giao (DELIVERED) hoặc hoàn tất (COMPLETED) mới được đánh giá',
      );
    }
    if (!orderItem.product || !orderItem.product_id) {
      throw new BadRequestException('Sản phẩm không còn tồn tại để đánh giá');
    }

    const existed = await this.reviewsRepository.findByOrderItemId(dto.order_item_id);
    if (existed) {
      throw new ConflictException('Bạn đã đánh giá sản phẩm này rồi');
    }

    const feedback = await this.reviewsRepository.create({
      order_id: orderItem.order_id,
      order_item_id: orderItem.id,
      product_id: orderItem.product_id,
      product_line_id: orderItem.product.product_line_id,
      user_id: userId,
      rate: dto.rate,
      headline: dto.headline,
      content: dto.content,
    });

    await this.productLinesService.incrementRating(
      orderItem.product.product_line_id,
      dto.rate,
    );

    return feedback;
  }

  async getFeedbacksByProductLine(productLineId: number, filters: FilterFeedbackDto) {
    return this.reviewsRepository.findByProductLine(productLineId, filters);
  }

  async getMyFeedbacks(userId: number) {
    return this.reviewsRepository.findByUser(userId);
  }

  async checkFeedbackByOrderItem(userId: number, orderItemId: number) {
    const feedback = await this.reviewsRepository.findByOrderItemId(orderItemId);
    if (!feedback) return { exists: false };
    if (feedback.user_id !== userId) {
      throw new ForbiddenException();
    }
    return { exists: true, feedback };
  }

  /**
   * Admin/Staff trả lời feedback.
   */
  async replyFeedback(feedbackId: string, staffId: number, dto: ReplyFeedbackDto) {
    const feedback = await this.reviewsRepository.findById(feedbackId);
    if (!feedback) {
      throw new NotFoundException(`Feedback #${feedbackId} not found`);
    }
    return this.reviewsRepository.pushReply(feedbackId, {
      staff_id: staffId,
      content: dto.content,
    });
  }
}
