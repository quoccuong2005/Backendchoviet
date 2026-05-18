/* eslint-disable */
// Reactivate Admin role to recover from self-lockout.
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  });
  const [res] = await conn.execute(
    'UPDATE roles SET is_active = 1, updated_at = NOW() WHERE id = 1',
  );
  console.log('UPDATE roles SET is_active=1 WHERE id=1 →', res);
  const [rows] = await conn.execute(
    'SELECT id, name, is_active FROM roles WHERE id = 1',
  );
  console.log('Verify:', rows[0]);
  await conn.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
