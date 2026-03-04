import { db } from "..";
import { feedFollows, feeds, users } from "../schema";
import { eq, and } from "drizzle-orm";

// ================= Types =================
export type FeedFollow = typeof feedFollows.$inferSelect;

// ================= Create Feed Follow =================
export async function createFeedFollow(userId: string, feedId: string) {
  const [newFollow] = await db
    .insert(feedFollows)
    .values({ userId, feedId })
    .returning();

  if (!newFollow) throw new Error("Failed to create feed follow");

  // جلب بيانات مفصلة مع JOIN
  const [followWithDetails] = await db
    .select({
      followId: feedFollows.id,
      createdAt: feedFollows.createdAt,
      updatedAt: feedFollows.updatedAt,
      feedName: feeds.name,
      userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .where(eq(feedFollows.id, newFollow.id));

  return followWithDetails;
}

// ================= Get Feed Follows for User =================
export async function getFeedFollowsForUser(userId: string) {
  const result = await db
    .select({
      followId: feedFollows.id,
      feedName: feeds.name,
      feedUrl: feeds.url,
      userName: users.name,
    })
    .from(feedFollows)
    .innerJoin(feeds, eq(feedFollows.feedId, feeds.id))
    .innerJoin(users, eq(feedFollows.userId, users.id))
    .where(eq(feedFollows.userId, userId));

  return result;
}

// ================= Find Feed by URL =================
export async function getFeedByUrl(url: string) {
  const [feed] = await db.select().from(feeds).where(eq(feeds.url, url));
  return feed;
}

// ================= Delete Feed Follow (Unfollow) =================
export async function deleteFeedFollow(userId: string, feedId: string) {
  const deleted = await db
    .delete(feedFollows)
    .where(
      and(eq(feedFollows.userId, userId), eq(feedFollows.feedId, feedId))
    )
    .returning();

  if (deleted.length === 0) {
    throw new Error("No feed follow found to delete");
  }

  return deleted[0];
}

