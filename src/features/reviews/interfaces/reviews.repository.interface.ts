import { Feedback, FeedbackDocument } from '../entities/feedback.schema';
import { FilterFeedbackDto } from '../dto/filter-feedback.dto';

export interface ReviewsRepositoryInterface {
  create(data: Partial<Feedback>): Promise<FeedbackDocument>;

  findById(id: string): Promise<Feedback | null>;

  findByOrderItemId(orderItemId: number): Promise<Feedback | null>;

  findByProductLine(
    productLineId: number,
    filters: FilterFeedbackDto,
  ): Promise<{ data: Feedback[]; total: number }>;

  findByUser(userId: number): Promise<Feedback[]>;

  pushReply(
    id: string,
    reply: { staff_id: number; content: string },
  ): Promise<Feedback | null>;
}
