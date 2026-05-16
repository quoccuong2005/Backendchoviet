import 'dotenv/config';
import mongoose from 'mongoose';
import { createConnection } from 'mysql2/promise';

async function main() {
  const mongoUri = process.env.MONGO_URI!;
  await mongoose.connect(mongoUri);
  const db = mongoose.connection.db!;
  const collections = await db.listCollections({ name: 'feedbacks' }).toArray();
  if (collections.length > 0) {
    const res = await db.collection('feedbacks').deleteMany({});
    console.log(`✅ Mongo: deleted ${res.deletedCount} feedbacks`);
  } else {
    console.log('ℹ️  Mongo: feedbacks collection does not exist');
  }
  await mongoose.disconnect();

  const conn = await createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  });
  const [result]: any = await conn.execute(
    'UPDATE ProductLine SET rate_total = 0, rate_count = 0 WHERE is_deleted = 0',
  );
  console.log(`✅ MySQL: reset rate_total/rate_count on ${result.affectedRows} product lines`);
  await conn.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
