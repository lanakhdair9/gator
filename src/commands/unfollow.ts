import { User } from "../lib/db/schema.js";
import { deleteFeedFollowByUserAndUrl } from "../lib/db/queries/feedFollows.js";

export async function handlerUnfollow(
  cmdName: string,
  user: User,
  ...args: string[]
): Promise<void> {
  const feedUrl = args[0];

  if (!feedUrl) {
    throw new Error("Please provide a feed URL");
  }

  await deleteFeedFollowByUserAndUrl(user.id, feedUrl);

  console.log("Unfollowed feed:", feedUrl);
}

