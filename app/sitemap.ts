import type { MetadataRoute } from "next";
import { pages, routes } from "@/lib/content";
import { openToSearch } from "@/lib/page-metadata";
import { siteUrl } from "@/lib/site-url";

/** The pages search engines may show. A date only where there is a true one. */
export default function sitemap(): MetadataRoute.Sitemap {
  return routes.filter(openToSearch).map(({ id, path }) => ({
    url: siteUrl + (path === "/" ? "" : path),
    ...(pages[id].updatedOn && { lastModified: pages[id].updatedOn }),
  }));
}
