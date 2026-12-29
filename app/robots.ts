import type { MetadataRoute } from "next";
import { isPublicRelease } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";

/**
 * Services that open a page to draw its card when a person shares the link.
 * They do not put pages into search, so they may read an unpublished site.
 * Without a rule of their own they follow the one for everybody and the card
 * stays empty.
 */
const cardReaders = [
  "Twitterbot",
  "LinkedInBot",
  "facebookexternalhit",
  "WhatsApp",
  "TelegramBot",
  "Discordbot",
  "Slackbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: cardReaders, allow: "/", disallow: "/api/" },
      // The contact form keeps itself out of search with `noindex`. It must not
      // be closed here too: a crawler that may not open a page never reads its
      // `noindex` and lists the bare address instead.
      {
        userAgent: "*",
        allow: isPublicRelease ? "/" : undefined,
        disallow: isPublicRelease ? "/api/" : "/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
