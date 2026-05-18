import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { ContentStatus } from '../types/content-status.enum';

@Schema({
  collection: 'contents',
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
export class Content {
  @Prop({ type: String, required: true, maxlength: 255 })
  title!: string;

  @Prop({ type: String, required: true, unique: true, maxlength: 255 })
  slug!: string;

  @Prop({ type: String, maxlength: 2000 })
  summary?: string;

  @Prop({ type: String, required: true })
  content!: string;

  @Prop({ type: String, maxlength: 2048 })
  cover_image_url?: string;

  @Prop({
    type: String,
    enum: Object.values(ContentStatus),
    default: ContentStatus.DRAFT,
    index: true,
  })
  status!: ContentStatus;

  @Prop({ type: Date })
  published_at?: Date | null;

  @Prop({ type: Number, default: 0 })
  is_featured!: number;

  @Prop({ type: Number, default: 0, index: true })
  is_deleted!: number;

  @Prop({ type: Date })
  deleted_at?: Date;
}

export type ContentDocument = HydratedDocument<Content>;
export const ContentSchema = SchemaFactory.createForClass(Content);

ContentSchema.index({ slug: 1 }, { unique: true });
ContentSchema.index({ status: 1, published_at: -1 });
ContentSchema.index({ is_deleted: 1, status: 1 });
