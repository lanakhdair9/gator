import { db, sql } from "..";
import { feeds, users } from "../schema";
import { eq, asc } from "drizzle-orm";

// ================= Types =================
export type Feed = typeof feeds.$inferSelect;

// ================= Create Feed =================
export async function createFeed(
  name: string,
  url: string,
  userId: string
) {
  const [result] = await db
    .insert(feeds)
    .values({
      name,
      url,
      userId,
    })
    .returning();

  return result;
}

// ================= Get Feeds with Users =================
export async function getFeedsWithUsers() {
  const result = await db
    .select({
      feedName: feeds.name,
      feedUrl: feeds.url,
      userName: users.name,
    })
    .from(feeds)
    .innerJoin(users, eq(feeds.userId, users.id));

  return result;
}

// ================= Print Feed =================
export function printFeed(feed: Feed, user: any) {
  console.log("Feed created successfully:");
  console.log(`ID: ${feed.id}`);
  console.log(`Created At: ${feed.createdAt}`);
  console.log(`Updated At: ${feed.updatedAt}`);
  console.log(`Name: ${feed.name}`);
  console.log(`URL: ${feed.url}`);
  console.log(`User: ${user.name}`);
}

// ================= Mark Feed Fetched =================
export async function markFeedFetched(feedId: string) {
  const now = new Date();
  const [updatedFeed] = await db
    .update(feeds)
    .set({
      lastFetchedAt: now,
      updatedAt: now,
    })
    .where(eq(feeds.id, feedId))
    .returning();

  return updatedFeed;
}

// ================= Get Next Feed to Fetch =================
export async function getNextFeedToFetch() {
  const [nextFeed] = await db
    .select()
    .from(feeds)
    .orderBy(asc(feeds.lastFetchedAt)) // NULLS FIRST is default in Drizzle for ASC with nullable
    .limit(1);

  return nextFeed;
}

