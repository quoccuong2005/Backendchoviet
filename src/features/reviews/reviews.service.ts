import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ORDER_STATUS } from '@/shared/constants/app.constant';
import { OrderItem } from '@/features/orders/entities/order-item.entity';
import { ProductLinesService } from '@/features/products/product-lines.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { FilterFeedbackDto } from './dto/filter-feedback.dto';
import { FindAllFeedbackDto } from './dto/find-all-feedback.dto';
import { ReplyFeedbackDto } from './dto/reply-feedback.dto';
import type { ReviewsRepositoryInterface } from './interfaces/reviews.repository.interface';
import { Feedback, FeedbackDocument } from './entities/feedback.schema';
import { FeedbackPublic } from './dto/feedback-public.dto';

const MAX_REPLIES_PER_FEEDBACK = 10;

@Injectable()
export class ReviewsService {
  private readonly logger = new Logger(ReviewsService.name);

  constructor(
    @Inject('ReviewsRepositoryInterface')
    private readonly reviewsRepository: ReviewsRepositoryInterface,
    @InjectRepository(OrderItem)
    private readonly orderItemsRepo: Repository<OrderItem>,
    private readonly productLinesService: ProductLinesService,
  ) {}

  async createFeedback(userId: number, dto: CreateFeedbackDto) {
    const orderItem = await this.orderItemsRepo.findOne({
      where: { id: dto.order_item_id, is_deleted: 0 },
      relations: ['order', 'product'],
    });

    if (!orderItem || !orderItem.order) {
      throw new NotFoundException(`OrderItem #${dto.order_item_id} not found`);
    }
    if (orderItem.order.user_id !== userId) {
      throw new ForbiddenException(
        'Bạn không thể đánh giá đơn hàng của người khác',
      );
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
    if (!orderItem.product.product_line_id) {
      throw new BadRequestException(
        'Sản phẩm không có product line để đánh giá',
      );
    }

    const existed = await this.reviewsRepository.findByOrderItemId(
      dto.order_item_id,
    );
    if (existed) {
      throw new ConflictException('Bạn đã đánh giá sản phẩm này rồi');
    }

    let feedback: FeedbackDocument;
    try {
      feedback = await this.reviewsRepository.create({
        order_id: orderItem.order_id,
        order_item_id: orderItem.id,
        product_id: orderItem.product_id,
        product_line_id: orderItem.product.product_line_id,
        user_id: userId,
        rate: dto.rate,
        headline: this.sanitize(dto.headline),
        content: this.sanitize(dto.content),
      });
    } catch (err: unknown) {
      if (this.isDuplicateKeyError(err)) {
        throw new ConflictException('Bạn đã đánh giá sản phẩm này rồi');
      }
      throw err;
    }

    try {
      await this.productLinesService.incrementRating(
        orderItem.product.product_line_id,
        dto.rate,
      );
    } catch (err) {
      this.logger.error(
        `incrementRating failed for product_line_id=${orderItem.product.product_line_id} after feedback=${String(feedback._id ?? feedback.id)}`,
        err instanceof Error ? err.stack : String(err),
      );
    }

    return feedback;
  }

  async getFeedbacksByProductLine(
    productLineId: number,
    filters: FilterFeedbackDto,
  ): Promise<{ data: FeedbackPublic[]; total: number }> {
    const { data, total } = await this.reviewsRepository.findByProductLine(
      productLineId,
      filters,
    );
    return {
      data: data.map((f) => this.toPublic(f)),
      total,
    };
  }

  async getMyFeedbacks(userId: number) {
    return this.reviewsRepository.findByUser(userId);
  }

  async getAllFeedbacksForAdmin(filters: FindAllFeedbackDto): Promise<{
    items: FeedbackPublic[];
    count: number;
  }> {
    const { data, total } =
      await this.reviewsRepository.findAllForAdmin(filters);
    return {
      items: data.map((f) => this.toPublic(f)),
      count: total,
    };
  }

  async checkFeedbackByOrderItem(userId: number, orderItemId: number) {
    const feedback =
      await this.reviewsRepository.findByOrderItemId(orderItemId);
    if (!feedback || feedback.user_id !== userId) {
      return { exists: false };
    }
    return { exists: true, feedback };
  }

  async replyFeedback(
    feedbackId: string,
    staffId: number,
    dto: ReplyFeedbackDto,
  ) {
    const current = await this.reviewsRepository.findById(feedbackId);
    if (!current) {
      throw new NotFoundException(`Feedback #${feedbackId} not found`);
    }
    if ((current.replies?.length ?? 0) >= MAX_REPLIES_PER_FEEDBACK) {
      throw new BadRequestException(
        `Feedback đã đạt giới hạn ${MAX_REPLIES_PER_FEEDBACK} reply`,
      );
    }
    const updated = await this.reviewsRepository.pushReply(feedbackId, {
      staff_id: staffId,
      content: this.sanitize(dto.content) ?? dto.content,
    });
    if (!updated) {
      throw new NotFoundException(`Feedback #${feedbackId} not found`);
    }
    return updated;
  }

  private toPublic(
    f: Feedback & { _id?: unknown; id?: unknown },
  ): FeedbackPublic {
    return {
      id: String(f.id ?? f._id),
      product_line_id: f.product_line_id,
      rate: f.rate,
      headline: f.headline,
      content: f.content,
      replies: (f.replies ?? []).map((r) => ({
        staff_id: r.staff_id,
        content: r.content,
        created_at: r.created_at,
      })),
      created_at: (f as unknown as { created_at: Date }).created_at,
      updated_at: (f as unknown as { updated_at: Date }).updated_at,
    };
  }

  private sanitize(value?: string): string | undefined {
    if (value === undefined || value === null) return value;
    return value
      .split('')
      .filter((c) => {
        const n = c.charCodeAt(0);
        return n === 9 || n === 10 || n === 13 || (n >= 32 && n !== 127);
      })
      .join('')
      .trim();
  }

  private isDuplicateKeyError(err: unknown): boolean {
    return (
      typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code: unknown }).code === 11000
    );
  }
}
