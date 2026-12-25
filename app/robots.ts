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
      {
        userAgent: "*",
        allow: isPublicRelease ? "/" : undefined,
        disallow: isPublicRelease
          ? ["/api/", "/contact", "/markets/compare"]
          : "/",
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
