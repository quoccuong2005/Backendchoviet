// Script tạo bảng Order + OrderItem
// Chạy: node scripts/create-order-tables.js

const mysql = require('mysql2/promise');

const DB_CONFIG = {
  host: '100.110.222.32',
  port: 3306,
  user: 'root',
  password: '12345678@Aa',
  database: 'udu_ecommerce',
};

const CREATE_ORDER_TABLE = `
CREATE TABLE IF NOT EXISTS \`Order\` (
  \`id\`             INT            NOT NULL AUTO_INCREMENT,
  \`created_at\`     DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  \`updated_at\`     DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  \`is_deleted\`     TINYINT        NOT NULL DEFAULT 0,
  \`deleted_at\`     DATETIME(6)    NULL,
  \`user_id\`        INT            NOT NULL,
  \`status\`         VARCHAR(30)    NOT NULL DEFAULT 'pending_payment',
  \`subtotal\`       DECIMAL(15,2)  NOT NULL,
  \`shipping_fee\`   DECIMAL(15,2)  NOT NULL DEFAULT 0,
  \`total_amount\`   DECIMAL(15,2)  NOT NULL,
  \`recipient_name\` VARCHAR(255)   NOT NULL,
  \`phone\`          VARCHAR(20)    NOT NULL,
  \`province\`       VARCHAR(100)   NOT NULL,
  \`district\`       VARCHAR(100)   NOT NULL,
  \`ward\`           VARCHAR(100)   NOT NULL,
  \`street\`         VARCHAR(255)   NOT NULL,
  \`payment_method\` VARCHAR(20)    NOT NULL DEFAULT 'vnpay',
  \`cancel_reason\`  VARCHAR(500)   NULL,
  \`return_reason\`  VARCHAR(500)   NULL,
  \`paid_at\`        DATETIME       NULL,
  \`delivered_at\`   DATETIME       NULL,
  \`completed_at\`   DATETIME       NULL,
  PRIMARY KEY (\`id\`),
  CONSTRAINT \`FK_Order_user\` FOREIGN KEY (\`user_id\`)
    REFERENCES \`User\`(\`id\`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

const CREATE_ORDER_ITEM_TABLE = `
CREATE TABLE IF NOT EXISTS \`OrderItem\` (
  \`id\`            INT            NOT NULL AUTO_INCREMENT,
  \`created_at\`    DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  \`updated_at\`    DATETIME(6)    NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  \`is_deleted\`    TINYINT        NOT NULL DEFAULT 0,
  \`deleted_at\`    DATETIME(6)    NULL,
  \`order_id\`      INT            NOT NULL,
  \`product_id\`    INT            NOT NULL,
  \`product_name\`  VARCHAR(255)   NOT NULL,
  \`sku\`           VARCHAR(100)   NOT NULL,
  \`unit_price\`    DECIMAL(15,2)  NOT NULL,
  \`quantity\`      INT            NOT NULL,
  \`subtotal\`      DECIMAL(15,2)  NOT NULL,
  PRIMARY KEY (\`id\`),
  CONSTRAINT \`FK_OrderItem_order\` FOREIGN KEY (\`order_id\`)
    REFERENCES \`Order\`(\`id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function main() {
  const conn = await mysql.createConnection(DB_CONFIG);
  console.log('✅ Connected to MySQL');

  await conn.execute(CREATE_ORDER_TABLE);
  console.log('✅ Table `Order` ready');

  await conn.execute(CREATE_ORDER_ITEM_TABLE);
  console.log('✅ Table `OrderItem` ready');

  // Verify
  const [orderCols] = await conn.execute('DESCRIBE `Order`');
  console.log(`\n📋 Order columns (${orderCols.length}):`);
  orderCols.forEach(c => console.log(`  - ${c.Field} (${c.Type})`));

  const [itemCols] = await conn.execute('DESCRIBE `OrderItem`');
  console.log(`\n📋 OrderItem columns (${itemCols.length}):`);
  itemCols.forEach(c => console.log(`  - ${c.Field} (${c.Type})`));

  await conn.end();
  console.log('\n🎉 Done!');
}

main().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
