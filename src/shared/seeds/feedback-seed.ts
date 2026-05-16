import { DataSource } from 'typeorm';
import { Model } from 'mongoose';
import {
  Feedback,
  FeedbackDocument,
} from '@/features/reviews/entities/feedback.schema';

interface SeedProductLine {
  id: number;
  default_product_id: number | null;
}

interface SeedUser {
  id: number;
  name: string;
}

const HEADLINES = [
  'Sản phẩm rất tốt',
  'Đúng như mô tả',
  'Chất lượng vượt mong đợi',
  'Giao hàng nhanh, đóng gói cẩn thận',
  'Tạm ổn so với giá tiền',
  'Mua lần 2 vẫn ưng ý',
  'Đáng đồng tiền',
  'Hơi thất vọng',
];

const CONTENTS = [
  'Mình dùng được 1 tuần rồi, mọi thứ ok, sẽ ủng hộ shop tiếp.',
  'Sản phẩm đúng hình, đúng size, đóng gói chắc chắn.',
  'Giao hàng nhanh, nhân viên thân thiện. Sản phẩm dùng tốt.',
  'Chất lượng tốt, giá hợp lý. Recommend cho mọi người.',
  'Dùng được, nhưng có vài chi tiết nhỏ chưa hoàn hảo.',
  'Đẹp, dùng êm, không có vấn đề gì.',
  'Khá hài lòng với lần mua hàng này.',
  'Cảm ơn shop, lần sau sẽ ủng hộ tiếp.',
  'Sản phẩm ổn nhưng giao hơi chậm so với dự kiến.',
  'Chưa thực sự ấn tượng, mong shop cải thiện.',
];

const REPLY_TEMPLATES = [
  'Cảm ơn anh/chị đã đánh giá! Shop rất vui khi sản phẩm làm anh/chị hài lòng.',
  'Cảm ơn phản hồi của anh/chị. Mong tiếp tục ủng hộ shop ạ!',
  'Shop xin lỗi vì trải nghiệm chưa tốt, sẽ cải thiện trong các đơn sau.',
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Seed fake Feedback cho mỗi ProductLine trong MySQL.
 *  - 3–6 feedback / product line
 *  - rate phân bố thiên về 4-5 sao
 *  - ~30% feedback có reply từ staff
 *  - Đồng thời cập nhật ProductLine.rate_total / rate_count để khớp với feedback đã tạo
 *
 * Không tạo Order/OrderItem thật — order_id / order_item_id được fake tăng dần
 * vì mục đích seed là phục vụ demo UI list review theo product line.
 */
export async function seedFeedbacks(
  dataSource: DataSource,
  feedbackModel: Model<FeedbackDocument>,
): Promise<void> {
  console.log('\n🌱 [Mongo] Seeding feedbacks...');

  const productLines: SeedProductLine[] = await dataSource.query(`
    SELECT pl.id AS id,
           (SELECT p.id FROM Product p WHERE p.product_line_id = pl.id LIMIT 1) AS default_product_id
    FROM ProductLine pl
    WHERE pl.is_deleted = 0
  `);

  if (productLines.length === 0) {
    console.log('⚠️  No ProductLine found in MySQL — skip feedback seed.');
    return;
  }

  const users: SeedUser[] = await dataSource.query(
    `SELECT id, name FROM User WHERE is_deleted = 0`,
  );
  if (users.length === 0) {
    console.log('⚠️  No User found — skip feedback seed.');
    return;
  }

  const staff: { id: number }[] = await dataSource.query(
    `SELECT id FROM admins WHERE is_deleted = 0 LIMIT 1`,
  );
  const staffId = staff[0]?.id ?? 1;

  let fakeOrderId = 100000;
  let fakeOrderItemId = 200000;
  const docs: Partial<Feedback>[] = [];
  const rateAccumulator = new Map<number, { sum: number; count: number }>();

  for (const pl of productLines) {
    if (!pl.default_product_id) continue;
    const count = randInt(3, 6);

    for (let i = 0; i < count; i++) {
      // Rate phân bố: 60% 5sao, 25% 4sao, 10% 3sao, 5% 2sao
      const r = Math.random();
      const rate = r < 0.6 ? 5 : r < 0.85 ? 4 : r < 0.95 ? 3 : 2;

      const user = pick(users);
      const replies =
        Math.random() < 0.3
          ? [
              {
                staff_id: staffId,
                content: pick(REPLY_TEMPLATES),
                created_at: new Date(),
              },
            ]
          : [];

      docs.push({
        product_line_id: pl.id,
        product_id: pl.default_product_id,
        order_id: fakeOrderId++,
        order_item_id: fakeOrderItemId++,
        user_id: user.id,
        rate,
        headline: pick(HEADLINES),
        content: pick(CONTENTS),
        replies,
      });

      const acc = rateAccumulator.get(pl.id) ?? { sum: 0, count: 0 };
      acc.sum += rate;
      acc.count += 1;
      rateAccumulator.set(pl.id, acc);
    }
  }

  if (docs.length === 0) {
    console.log('⚠️  Không có product_line khả dụng để tạo feedback.');
    return;
  }

  await feedbackModel.insertMany(docs);
  console.log(
    `✅ Inserted ${docs.length} feedbacks across ${rateAccumulator.size} product lines`,
  );

  // Sync ProductLine.rate_total / rate_count
  for (const [productLineId, agg] of rateAccumulator.entries()) {
    await dataSource.query(
      `UPDATE ProductLine
         SET rate_total = rate_total + ?, rate_count = rate_count + ?
         WHERE id = ?`,
      [agg.sum, agg.count, productLineId],
    );
  }

  console.log(
    `✅ Synced ProductLine.rate_total / rate_count for ${rateAccumulator.size} lines`,
  );
}
