// src/lib/rss.ts
import fetch from "node-fetch";
import { XMLParser } from "fast-xml-parser";
import { RSSFeed, RSSItem } from "../types.js";

// ================= FETCH RSS FEED =================
export async function fetchFeed(feedURL: string): Promise<RSSFeed> {
  const response = await fetch(feedURL, {
    headers: {
      "User-Agent": "gator",
    },
  });

  const xml = await response.text();

  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xml);

  if (!parsed.rss || !parsed.rss.channel) {
    throw new Error("Invalid RSS feed: missing <channel>");
  }

  const channel = parsed.rss.channel;

  const feed: RSSFeed = {
    channel: {
      title: channel.title ?? "No title",
      link: channel.link ?? "",
      description: channel.description ?? "",
      item: [],
    },
  };

  if (channel.item) {
    // إذا كان عنصر واحد فقط يتحول لـ object
    const itemsArray = Array.isArray(channel.item) ? channel.item : [channel.item];

    feed.channel.item = itemsArray
      .filter((i: any) => i.title && i.link && i.description && i.pubDate)
      .map((i: any) => ({
        title: i.title,
        link: i.link,
        description: i.description,
        pubDate: i.pubDate,
      }));
  }

  return feed;
}

// ================= PARSE DURATION =================
export function parseDuration(durationStr: string): number {
  const regex = /^(\d+)(ms|s|m|h)$/;
  const match = durationStr.match(regex);

  if (!match) {
    throw new Error(`Invalid duration format: ${durationStr}`);
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case "ms":
      return value;
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    default:
      throw new Error(`Unknown duration unit: ${unit}`);
  }
}

