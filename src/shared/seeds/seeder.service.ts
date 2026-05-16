import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DataSource } from 'typeorm';
import {
  Feedback,
  FeedbackDocument,
} from '@/features/reviews/entities/feedback.schema';
import { initSeed } from './init-seed';
import { seedFeedbacks } from './feedback-seed';

@Injectable()
export class SeederService implements OnModuleInit {
  constructor(
    private readonly dataSource: DataSource,
    @InjectModel(Feedback.name)
    private readonly feedbackModel: Model<FeedbackDocument>,
  ) {}

  async onModuleInit() {
    if (process.env.NODE_ENV === 'production') return;

    // 1. MySQL seed (permissions, roles, admins, sample user)
    try {
      const permissionCount = await this.dataSource.query(
        'SELECT COUNT(*) as count FROM permissions',
      );
      if (permissionCount[0].count === 0) {
        console.log('\n🌱 Database is empty, running seed...');
        await initSeed(this.dataSource);
      } else {
        console.log('✅ MySQL already seeded, skipping init seed');
      }
    } catch (error) {
      console.error('❌ MySQL seed failed:', error);
    }

    // 2. Mongo seed — feedbacks
    try {
      const feedbackCount = await this.feedbackModel.estimatedDocumentCount();
      if (feedbackCount === 0) {
        await seedFeedbacks(this.dataSource, this.feedbackModel);
      } else {
        console.log(
          `✅ Mongo feedbacks already seeded (${feedbackCount} docs), skipping`,
        );
      }
    } catch (error) {
      console.error('❌ Feedback seed failed:', error);
    }
  }
}
