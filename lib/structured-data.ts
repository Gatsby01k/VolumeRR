import { channels, linkTo } from "@/lib/channels";
import { pageForPath, pages } from "@/lib/content";
import { localeOf, words } from "@/lib/language";
import { siteUrl } from "@/lib/site-url";

/**
 * What a page is, in the vocabulary of schema.org, for search engines and
 * assistants. Only what the page itself says: no licence, office, rating or
 * price, because there is none to name yet.
 */
const organisation = {
  "@type": "Organization",
  "@id": `${siteUrl}/#organization`,
  name: "VolumeRail",
  url: siteUrl,
  logo: `${siteUrl}/apple-icon.png`,
  sameAs: [
    "https://www.youtube.com/@VolumeRail",
    // A channel is the company's own; a person who answers for it is not.
    ...channels
      .filter(({ direct }) => direct)
      .map((channel) => linkTo(channel).replace("?direct", "")),
  ],
};
const maker = { "@id": organisation["@id"] };
const address = (path: string) => siteUrl + (path === "/" ? "" : path);

/** Home, the section and the page, as far as each of them exists. */
function trail(path: string) {
  const parts = path.split("/").filter(Boolean);
  return ["/", ...parts.map((_, i) => `/${parts.slice(0, i + 1).join("/")}`)]
    .map((step) => pageForPath(step))
    .filter((route) => route !== undefined);
}

export function structuredData(path: string) {
  const route = pageForPath(path);
  if (!route) return null;
  const page = pages[route.id];
  const { tag, home, guides } = words[localeOf(path)];
  const names: Record<string, string> = { home, resources: guides };
  const graph: object[] = [];
  if (route.id === "home")
    graph.push(
      { ...organisation, description: route.meta.description },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        name: "VolumeRail",
        alternateName: "Volume Rail",
        url: siteUrl,
        inLanguage: tag,
        publisher: maker,
      },
    );
  else
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: trail(path).map((step, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: names[step.id] ?? step.title,
        item: address(step.path),
      })),
    });
  if (page.updatedOn)
    graph.push({
      "@type": "Article",
      headline: page.h1,
      description: route.meta.description,
      dateModified: page.updatedOn,
      inLanguage: tag,
      mainEntityOfPage: address(path),
      image: `${siteUrl}/opengraph-image.png`,
      author: { ...organisation },
      publisher: { ...organisation },
    });
  return { "@context": "https://schema.org", "@graph": graph };
}
