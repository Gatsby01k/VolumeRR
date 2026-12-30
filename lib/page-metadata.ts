import type { Metadata } from "next";
import type { DesignRouteRecord } from "@/contracts/content-model";
import { channels } from "@/lib/channels";
import { isPublicRelease, pageForPath } from "@/lib/content";
import { localeOf, words } from "@/lib/language";

/** Nobody is sent to a contact page that has no address on it yet. */
const connected = ({ requiredConnections }: DesignRouteRecord) =>
  channels.length > 0 || !requiredConnections.includes("public_address");

/** Search engines get a page only after the owner has published both. */
export const openToSearch = (route: DesignRouteRecord) =>
  isPublicRelease &&
  route.readiness !== "reserved" &&
  route.indexing === "index" &&
  route.publicationState === "published" &&
  connected(route);

/** Search and sharing metadata of one route from the manifest. */
export function metadataFor(path: string): Metadata {
  const route = pageForPath(path);
  if (!route)
    return { title: "Page not found", robots: { index: false, follow: true } };
  const { title } = route.meta;
  const { card, picture } = words[localeOf(path)];
  return {
    title: { absolute: title },
    description: route.meta.description,
    alternates: { canonical: route.meta.canonicalPath },
    robots: { index: openToSearch(route), follow: true },
    openGraph: {
      siteName: "VolumeRail",
      type: "website",
      locale: card,
      // On a shared link the name and the promise say more than keywords do.
      title:
        route.id === "home" ? "VolumeRail — Move value. Open markets." : title,
      description: route.meta.description,
      url: route.path,
      images: [
        {
          url: "/opengraph-image.png",
          width: 1200,
          height: 630,
          alt: picture,
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}
