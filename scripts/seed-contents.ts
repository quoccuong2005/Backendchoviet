import 'dotenv/config';
import mongoose from 'mongoose';
import { Content, ContentSchema } from '@/features/contents/entities/content.schema';
import { ContentStatus } from '@/features/contents/types/content-status.enum';

type SeedContent = {
  title: string;
  slug: string;
  summary: string;
  content: string;
  cover_image_url: string;
  status: ContentStatus;
  published_at: Date;
  is_featured: number;
  is_deleted: number;
};

const CONTENTS: SeedContent[] = [
  {
    title: 'Smart shopping checklist for 2026',
    slug: 'smart-shopping-checklist-2026',
    summary:
      'A short playbook to compare price, warranty, and reviews before checkout.',
    content:
      'Before you tap buy, check three signals: price history, warranty terms, and verified reviews.\n\nCompare at least two stores, then watch the price for 24 hours to avoid impulse buys.\n\nSave your budget by setting alerts and bundling items with free shipping.',
    cover_image_url: 'https://picsum.photos/seed/content-1/1200/720',
    status: ContentStatus.PUBLISHED,
    published_at: new Date('2026-05-10T08:00:00Z'),
    is_featured: 1,
    is_deleted: 0,
  },
  {
    title: 'Free shipping strategy: when to wait and when to buy',
    slug: 'free-shipping-strategy',
    summary:
      'Know the best time to place an order without paying extra for delivery.',
    content:
      'Free shipping is often triggered by order value, category, or campaign window.\n\nGroup items from the same seller to pass the minimum threshold and avoid split shipments.\n\nIf the deal is time-limited, prioritize stock availability over waiting for a better shipping tier.',
    cover_image_url: 'https://picsum.photos/seed/content-2/1200/720',
    status: ContentStatus.PUBLISHED,
    published_at: new Date('2026-05-12T09:30:00Z'),
    is_featured: 1,
    is_deleted: 0,
  },
  {
    title: 'Spotting authentic goods in 60 seconds',
    slug: 'spotting-authentic-goods',
    summary:
      'A quick checklist to verify seller trust, product photos, and return rules.',
    content:
      'Start with the seller profile: ratings, response time, and recent reviews.\n\nLook for real photos with consistent lighting, serial labels, and close-ups of seams or ports.\n\nAlways confirm the return window and ask for an invoice or warranty card when needed.',
    cover_image_url: 'https://picsum.photos/seed/content-3/1200/720',
    status: ContentStatus.PUBLISHED,
    published_at: new Date('2026-05-13T14:10:00Z'),
    is_featured: 0,
    is_deleted: 0,
  },
  {
    title: 'Home appliance deals: 5 signals that a discount is real',
    slug: 'home-appliance-deal-signals',
    summary:
      'Use these signals to separate real discounts from inflated price tags.',
    content:
      'Check the price history over the last 30 days and compare with brand stores.\n\nVerify warranty length and included accessories to avoid hidden costs.\n\nPick sellers with fast fulfillment and clear after-sale support.',
    cover_image_url: 'https://picsum.photos/seed/content-4/1200/720',
    status: ContentStatus.PUBLISHED,
    published_at: new Date('2026-05-15T07:15:00Z'),
    is_featured: 0,
    is_deleted: 0,
  },
  {
    title: 'Summer fashion picks: build a capsule wardrobe',
    slug: 'summer-fashion-capsule-wardrobe',
    summary:
      'Mix 8 essentials into 20 outfits without overspending.',
    content:
      'Pick one neutral base color, then add two accent colors that match your shoes and bags.\n\nFocus on breathable fabrics and versatile cuts that can be styled for work or weekends.\n\nBuy staples first and use deals for statement pieces.',
    cover_image_url: 'https://picsum.photos/seed/content-5/1200/720',
    status: ContentStatus.PUBLISHED,
    published_at: new Date('2026-05-16T12:00:00Z'),
    is_featured: 0,
    is_deleted: 0,
  },
];

async function main() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI is missing');
  }

  await mongoose.connect(mongoUri);
  const ContentModel = mongoose.model(Content.name, ContentSchema);

  const operations = CONTENTS.map((item) => ({
    updateOne: {
      filter: { slug: item.slug },
      update: { $set: item },
      upsert: true,
    },
  }));

  const result = await ContentModel.bulkWrite(operations);
  console.log(`Seeded contents: ${CONTENTS.length}`);
  console.log(`Matched: ${result.matchedCount}, upserted: ${result.upsertedCount}`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
