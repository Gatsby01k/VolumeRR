import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoutePage } from "@/components/pages";
import { pageForPath, routes } from "@/lib/content";
import { metadataFor } from "@/lib/page-metadata";
import { structuredData } from "@/lib/structured-data";

type Props = { params: Promise<{ slug?: string[] }> };

// These routes read the request and have files of their own.
const requestBound = ["contact", "confirmation", "not_found"];

// Everything else is printed at build time; the footer year is renewed daily.
export const dynamicParams = false;
export const revalidate = 86400;
export function generateStaticParams() {
  return routes
    .filter(
      (route) =>
        route.readiness !== "reserved" && !requestBound.includes(route.id),
    )
    .map((route) => ({ slug: route.path.split("/").filter(Boolean) }));
}
const pathOf = async (params: Props["params"]) =>
  "/" + ((await params).slug || []).join("/");

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return metadataFor(await pathOf(params));
}
export default async function Page({ params }: Props) {
  const route = pageForPath(await pathOf(params));
  if (!route || requestBound.includes(route.id)) notFound();
  return (
    <>
      <RoutePage id={route.id} />
      {/* For search engines. It stands last, because the header takes its
          colours from the first element of the page. "<" is escaped so that no
          text can end the tag. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData(route.path)).replace(
            /</g,
            "\\u003c",
          ),
        }}
      />
    </>
  );
}
