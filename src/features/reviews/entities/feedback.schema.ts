import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

@Schema({ _id: false })
export class FeedbackReply {
  @Prop({ type: Number, required: true })
  staff_id: number;

  @Prop({ type: String, required: true, maxlength: 1000 })
  content: string;

  @Prop({ type: Date, default: Date.now })
  created_at: Date;
}

export const FeedbackReplySchema = SchemaFactory.createForClass(FeedbackReply);

@Schema({
  collection: 'feedbacks',
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  versionKey: false,
  toJSON: {
    virtuals: true,
    transform: (_doc, ret: Record<string, unknown>) => {
      ret.id = ret._id;
      delete ret._id;
      return ret;
    },
  },
  toObject: { virtuals: true },
})
export class Feedback {
  @Prop({ type: Number, required: true, index: true })
  product_line_id: number;

  @Prop({ type: Number, required: true })
  product_id: number;

  @Prop({ type: Number, required: true })
  order_id: number;

  @Prop({ type: Number, required: true, unique: true })
  order_item_id: number;

  @Prop({ type: Number, required: true, index: true })
  user_id: number;

  @Prop({ type: Number, required: true, min: 1, max: 5 })
  rate: number;

  @Prop({ type: String, maxlength: 255 })
  headline?: string;

  @Prop({ type: String, maxlength: 2000 })
  content?: string;

  @Prop({ type: [FeedbackReplySchema], default: [] })
  replies: FeedbackReply[];
}

export type FeedbackDocument = HydratedDocument<Feedback>;
export const FeedbackSchema = SchemaFactory.createForClass(Feedback);

FeedbackSchema.index({ product_line_id: 1, created_at: -1 });
FeedbackSchema.index({ user_id: 1, created_at: -1 });
