import copy from "@/content/content.en.json";
import spanish from "@/content/content.es.json";
import routeData from "@/content/route-manifest.json";
import type { DesignRouteRecord, CtaContext } from "@/contracts/content-model";
export {
  countries,
  products,
  methods,
  industries,
  regions,
  globalCopy,
  countryMethods,
  availabilityLabel,
  marketStageLabel,
} from "./registry";

export interface PageSection {
  heading: string;
  body: string;
  list?: string[];
  /** A list in which the order matters. */
  steps?: string[];
  /** Name, text and, where a figure stands on its own, its document. */
  rows?: [string, string, string?][];
  table?: { caption: string; heads: string[]; rows: string[][] };
  code?: string;
  /** Documents behind the text, by their names in content/market-facts.json. */
  sources?: string[];
  more?: { label: string; href: string };
}
export interface PageCopy {
  path: string;
  eyebrow: string;
  h1: string;
  summary: string;
  primaryCta: CtaContext;
  sections: PageSection[];
  faq: { question: string; answer: string }[];
  /** The day on which a guide was last read through and corrected. */
  updatedOn?: string;
  publicationMode: string;
  ownerGates: string[];
}
export const pages = {
  ...copy.pages,
  ...spanish.pages,
} as unknown as Record<string, PageCopy>;
export const routes = routeData as DesignRouteRecord[];
export const isPublicRelease =
  process.env.NEXT_PUBLIC_RELEASE_MODE === "published";
export function pageForPath(path: string) {
  return routes.find((r) => r.path === path && r.readiness !== "reserved");
}
