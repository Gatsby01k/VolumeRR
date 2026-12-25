import type { MetadataRoute } from "next";
import { routes, isPublicRelease } from "@/lib/content";
import { siteUrl } from "@/lib/site-url";
export default function sitemap(): MetadataRoute.Sitemap {
  return isPublicRelease
    ? routes
        .filter(
          (r) =>
            r.readiness !== "reserved" &&
            r.indexing === "index" &&
            r.publicationState === "published",
        )
        .map((r) => ({ url: siteUrl + r.path }))
    : [];
}
