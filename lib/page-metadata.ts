import type { Metadata } from "next";
import { isPublicRelease, pageForPath } from "@/lib/content";

/** Search and sharing metadata of one route from the manifest. */
export function metadataFor(path: string): Metadata {
  const route = pageForPath(path);
  if (!route)
    return { title: "Page not found", robots: { index: false, follow: true } };
  const title =
    route.id === "home"
      ? "VolumeRail — Move value. Open markets."
      : route.meta.title;
  return {
    title: { absolute: title },
    description: route.meta.description,
    alternates: { canonical: route.meta.canonicalPath },
    robots: {
      index:
        isPublicRelease &&
        route.indexing === "index" &&
        route.publicationState === "published",
      follow: true,
    },
    openGraph: {
      siteName: "VolumeRail",
      type: "website",
      locale: "en_US",
      title,
      description: route.meta.description,
      url: route.path,
      images: [
        {
          url: "/opengraph-image.png",
          width: 1200,
          height: 630,
          alt: "VolumeRail. Move value. Open markets. Manta flies along a lime rail that carries a payment out of a phone.",
        },
      ],
    },
    twitter: { card: "summary_large_image" },
  };
}
