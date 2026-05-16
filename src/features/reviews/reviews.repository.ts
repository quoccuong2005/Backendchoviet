import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Feedback, FeedbackDocument } from './entities/feedback.schema';
import { ReviewsRepositoryInterface } from './interfaces/reviews.repository.interface';
import { FilterFeedbackDto } from './dto/filter-feedback.dto';

@Injectable()
export class ReviewsRepository implements ReviewsRepositoryInterface {
  constructor(
    @InjectModel(Feedback.name)
    private readonly feedbackModel: Model<FeedbackDocument>,
  ) {}

  async create(data: Partial<Feedback>): Promise<FeedbackDocument> {
    return this.feedbackModel.create(data);
  }

  async findById(id: string): Promise<FeedbackDocument | null> {
    return this.feedbackModel.findById(id).exec();
  }

  async findByOrderItemId(orderItemId: number): Promise<FeedbackDocument | null> {
    return this.feedbackModel.findOne({ order_item_id: orderItemId }).exec();
  }

  async findByProductLine(
    productLineId: number,
    filters: FilterFeedbackDto,
  ): Promise<{ data: FeedbackDocument[]; total: number }> {
    const filter: Record<string, unknown> = { product_line_id: productLineId };
    if (filters.rate) filter.rate = filters.rate;

    const skip = (filters.page - 1) * filters.limit;

    const [data, total] = await Promise.all([
      this.feedbackModel
        .find(filter)
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(filters.limit)
        .exec(),
      this.feedbackModel.countDocuments(filter).exec(),
    ]);

    return { data, total };
  }

  async findByUser(userId: number): Promise<FeedbackDocument[]> {
    return this.feedbackModel
      .find({ user_id: userId })
      .sort({ created_at: -1 })
      .exec();
  }

  async pushReply(
    id: string,
    reply: { staff_id: number; content: string },
  ): Promise<FeedbackDocument | null> {
    return this.feedbackModel
      .findByIdAndUpdate(
        id,
        { $push: { replies: { ...reply, created_at: new Date() } } },
        { new: true },
      )
      .exec();
  }
}
