import {
  pgTable,
  timestamp,
  uuid,
  text,
  varchar,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ================= USERS TABLE =================
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),

  createdAt: timestamp("created_at").notNull().defaultNow(),

  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),

  name: text("name").notNull().unique(),
});

// ================= FEEDS TABLE =================
export const feeds = pgTable("feeds", {
  id: uuid("id").primaryKey().defaultRandom().notNull(),

  createdAt: timestamp("created_at").notNull().defaultNow(),

  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),

  name: varchar("name", { length: 255 }).notNull(),

  url: varchar("url", { length: 255 }).notNull().unique(),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  // ======= New Column: last_fetched_at =======
  lastFetchedAt: timestamp("last_fetched_at"),
});

// ================= FEED FOLLOWS TABLE =================
export const feedFollows = pgTable(
  "feed_follows",
  {
    id: uuid("id").primaryKey().defaultRandom().notNull(),

    createdAt: timestamp("created_at")
      .notNull()
      .defaultNow(),

    updatedAt: timestamp("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),

    feedId: uuid("feed_id")
      .notNull()
      .references(() => feeds.id, { onDelete: "cascade" }),
  },
  (table) => ({
    userFeedUnique: uniqueIndex("user_feed_unique").on(
      table.userId,
      table.feedId
    ),
  })
);

