import { db } from "..";
import { sql } from "drizzle-orm";

export async function up() {
  // إضافة عمود last_fetched_at إلى جدول feeds (nullable)
  await db.execute(sql`
    ALTER TABLE feeds
    ADD COLUMN last_fetched_at TIMESTAMP NULL;
  `);
  console.log("Migration up: last_fetched_at added to feeds");
}

export async function down() {
  // إزالة العمود إذا أردنا التراجع
  await db.execute(sql`
    ALTER TABLE feeds
    DROP COLUMN last_fetched_at;
  `);
  console.log("Migration down: last_fetched_at removed from feeds");
}

