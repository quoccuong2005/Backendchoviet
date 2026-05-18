/* eslint-disable */
// Diagnostic: dump admin → role → permissions to see what guard sees.
// Usage: node scripts/diagnose-rbac.cjs admin123
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });
const mysql = require('mysql2/promise');

(async () => {
  const username = process.argv[2] || 'admin123';
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
  });

  console.log(`\n=== Admin "${username}" ===`);
  const [admins] = await conn.execute(
    'SELECT id, username, role_id, is_deleted FROM admins WHERE username = ? LIMIT 1',
    [username],
  );
  if (!admins.length) {
    console.log('  NOT FOUND');
    await conn.end();
    return;
  }
  const admin = admins[0];
  console.log('  ', admin);

  console.log(`\n=== Role id=${admin.role_id} ===`);
  const [roles] = await conn.execute('SELECT * FROM roles WHERE id = ?', [admin.role_id]);
  console.log('  ', roles[0]);

  console.log(`\n=== Permissions joined via role_permissions ===`);
  const [perms] = await conn.execute(
    `SELECT p.id, p.method, p.api_path, p.module, p.name
       FROM role_permissions rp
       JOIN permissions p ON p.id = rp.permission_id
      WHERE rp.role_id = ?
      ORDER BY p.module, p.api_path`,
    [admin.role_id],
  );
  console.log(`  total: ${perms.length}`);
  for (const p of perms) {
    console.log(`  ${p.method.padEnd(7)} ${p.api_path.padEnd(40)} [${p.module}] ${p.name}`);
  }

  console.log(`\n=== Targets the FE will call ===`);
  const targets = [
    ['GET', '/roles'],
    ['POST', '/roles'],
    ['GET', '/roles/:id'],
    ['PATCH', '/roles/:id'],
    ['DELETE', '/roles/:id'],
    ['PATCH', '/roles/:id/permissions'],
    ['GET', '/permissions'],
    ['POST', '/permissions'],
    ['GET', '/permissions/:id'],
    ['PATCH', '/permissions/:id'],
    ['DELETE', '/permissions/:id'],
  ];
  const normalize = (p) => (p || '').replace(/^\/api(\/v\d+)?/, '') || '/';
  for (const [m, p] of targets) {
    const ok = perms.some(
      (perm) => perm.method === m && normalize(perm.api_path) === p,
    );
    console.log(`  ${ok ? 'OK  ' : 'MISS'} ${m} ${p}`);
  }

  await conn.end();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
