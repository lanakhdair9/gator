import { setUser, readConfig } from "./config.js";
import { fetchFeed, parseDuration } from "./lib/rss.js";

import {
  createUser,
  getUserByName,
  resetUsers,
  getUsers,
  getCurrentUser,
  type User,
} from "./lib/db/queries/users.js";

import {
  createFeed,
  getFeedsWithUsers,
  markFeedFetched,
  getNextFeedToFetch,
} from "./lib/db/queries/feeds.js";

import {
  createFeedFollow,
  getFeedFollowsForUser,
  getFeedByUrl,
  deleteFeedFollow,
} from "./lib/db/queries/feedFollows.js";

import { fetchFeed, parseDuration } from "./lib/rss.js";

// ================= TYPES =================
type CommandHandler = (cmdName: string, ...args: string[]) => Promise<void>;

type UserCommandHandler = (
  cmdName: string,
  user: User,
  ...args: string[]
) => Promise<void>;

type CommandsRegistry = Record<string, CommandHandler>;

const registry: CommandsRegistry = {};

// ================= MIDDLEWARE =================
function middlewareLoggedIn(handler: UserCommandHandler): CommandHandler {
  return async (cmdName: string, ...args: string[]) => {
    const user = await getCurrentUser();

    if (!user) {
      throw new Error("No user logged in");
    }

    await handler(cmdName, user, ...args);
  };
}

// ================= REGISTER FUNCTION =================
function registerCommand(
  registry: CommandsRegistry,
  cmdName: string,
  handler: CommandHandler
): void {
  registry[cmdName] = handler;
}

// ================= RUN COMMAND =================
async function runCommand(
  registry: CommandsRegistry,
  cmdName: string,
  ...args: string[]
): Promise<void> {
  const handler = registry[cmdName];
  if (!handler) {
    throw new Error(`Unknown command: ${cmdName}`);
  }
  await handler(cmdName, ...args);
}

// ================= REGISTER =================
async function handlerRegister(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Username is required");

  const username = args[0];
  const existingUser = await getUserByName(username);
  if (existingUser) throw new Error("User already exists");

  const newUser = await createUser(username);
  setUser(username);

  console.log("User created successfully:");
  console.log(newUser);
}

// ================= LOGIN =================
async function handlerLogin(cmdName: string, ...args: string[]) {
  if (args.length === 0) throw new Error("Username is required");

  const username = args[0];
  const user = await getUserByName(username);
  if (!user) throw new Error("User does not exist");

  setUser(username);
  console.log(`User set to ${username}`);
}

// ================= RESET =================
async function handlerReset() {
  await resetUsers();
  console.log("Database reset successfully: all users deleted");
}

// ================= USERS =================
async function handlerListUsers() {
  const usersList = await getUsers();
  const config = readConfig();
  const currentUser = config.currentUserName;

  usersList.forEach((user) => {
    if (user.name === currentUser) {
      console.log(`* ${user.name} (current)`);
    } else {
      console.log(`* ${user.name}`);
    }
  });
}

// ================= ADDFEED =================
async function handlerAddFeed(
  cmdName: string,
  user: User,
  ...args: string[]
) {
  if (args.length < 2) throw new Error("Name and URL are required");

  const [name, url] = args;
  const feed = await createFeed(name, url, user.id);
  const follow = await createFeedFollow(user.id, feed.id);

  console.log(`${follow.userName} is now following ${follow.feedName}`);
}

// ================= FOLLOW =================
async function handlerFollow(
  cmdName: string,
  user: User,
  ...args: string[]
) {
  if (args.length < 1) throw new Error("URL is required");

  const url = args[0];
  const feed = await getFeedByUrl(url);
  if (!feed) throw new Error("Feed not found");

  const follow = await createFeedFollow(user.id, feed.id);
  console.log(`${follow.userName} is now following ${follow.feedName}`);
}

// ================= UNFOLLOW =================
async function handlerUnfollow(
  cmdName: string,
  user: User,
  ...args: string[]
) {
  if (args.length < 1) throw new Error("URL is required");

  const url = args[0];
  const feed = await getFeedByUrl(url);
  if (!feed) throw new Error("Feed not found");

  await deleteFeedFollow(user.id, feed.id);
  console.log(`${user.name} unfollowed ${feed.name}`);
}

// ================= FOLLOWING =================
async function handlerFollowing(cmdName: string, user: User) {
  const follows = await getFeedFollowsForUser(user.id);

  follows.forEach((f) => {
    console.log(f.feedName);
  });
}

// ================= FEEDS LIST =================
async function handlerFeeds() {
  const feeds = await getFeedsWithUsers();

  if (feeds.length === 0) {
    console.log("No feeds found.");
    return;
  }

  feeds.forEach((feed) => {
    console.log(`Name: ${feed.feedName}`);
    console.log(`URL: ${feed.feedUrl}`);
    console.log(`User: ${feed.userName}`);
    console.log("---------------");
  });
}

// ================= AGGREGATOR =================
async function scrapeFeeds() {
  const feed = await getNextFeedToFetch();
  if (!feed) return;

  await markFeedFetched(feed.id);
  console.log(`Fetching feed: ${feed.name} (${feed.url})`);

  const items = await fetchFeed(feed.url);
  for (const item of items) {
    console.log(`- ${item.title}`);
  }
}

async function handlerAgg(cmdName: string, ...args: string[]) {
  if (args.length < 1) throw new Error("time_between_reqs required");

  const timeBetweenRequests = parseDuration(args[0]);
  console.log(`Collecting feeds every ${args[0]}`);

  // Run immediately
  await scrapeFeeds();

  const interval = setInterval(() => {
    scrapeFeeds().catch((err) => console.error(err));
  }, timeBetweenRequests);

  await new Promise<void>((resolve) => {
    process.on("SIGINT", () => {
      console.log("Shutting down feed aggregator...");
      clearInterval(interval);
      resolve();
    });
  });
}

// ================= REGISTER COMMANDS =================
registerCommand(registry, "register", handlerRegister);
registerCommand(registry, "login", handlerLogin);
registerCommand(registry, "reset", handlerReset);
registerCommand(registry, "users", handlerListUsers);
registerCommand(registry, "feeds", handlerFeeds);

registerCommand(registry, "agg", middlewareLoggedIn(handlerAgg));
registerCommand(registry, "addfeed", middlewareLoggedIn(handlerAddFeed));
registerCommand(registry, "follow", middlewareLoggedIn(handlerFollow));
registerCommand(registry, "following", middlewareLoggedIn(handlerFollowing));
registerCommand(registry, "unfollow", middlewareLoggedIn(handlerUnfollow));

// ================= MAIN =================
async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.length < 1) {
    console.error("Not enough arguments provided");
    process.exit(1);
  }

  const cmdName = args[0];
  const cmdArgs = args.slice(1);

  try {
    await runCommand(registry, cmdName, ...cmdArgs);
    process.exit(0);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}

main();

