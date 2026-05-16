import { Feedback, FeedbackDocument } from '../entities/feedback.schema';
import { FilterFeedbackDto } from '../dto/filter-feedback.dto';

export interface ReviewsRepositoryInterface {
  create(data: Partial<Feedback>): Promise<FeedbackDocument>;

  findById(id: string): Promise<FeedbackDocument | null>;

  findByOrderItemId(orderItemId: number): Promise<FeedbackDocument | null>;

  findByProductLine(
    productLineId: number,
    filters: FilterFeedbackDto,
  ): Promise<{ data: FeedbackDocument[]; total: number }>;

  findByUser(userId: number): Promise<FeedbackDocument[]>;

  pushReply(
    id: string,
    reply: { staff_id: number; content: string },
  ): Promise<FeedbackDocument | null>;
}
