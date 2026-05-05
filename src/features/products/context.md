# Product Catalog

This feature owns the product catalog data in MySQL.

Entities:
- Category
- ProductLine
- Product
- ProductImage

Notes:
- ProductLine counters (view_count, total_sold, rate_total, rate_count) are synced from Redis.
- Product stock and price updates should be treated as ACID operations.
